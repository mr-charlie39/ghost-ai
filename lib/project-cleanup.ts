import { del } from "@vercel/blob";
import { isLiveblocksConfigured, liveblocks } from "@/lib/liveblocks";
import { logEvent } from "@/lib/logger";
import { prisma } from "@/lib/prisma";

export interface ProjectResourceManifest {
  projectId: string;
  blobUrls: string[];
  roomId: string;
}

export interface CleanupFailure {
  resourceType: "BLOB" | "LIVEBLOCKS_ROOM";
  resourceRef: string;
  error: string;
}

export interface CleanupReport {
  complete: boolean;
  deletedBlobs: number;
  deletedRoom: boolean;
  failures: CleanupFailure[];
}

function isNotFoundError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const candidate = error as { status?: number; statusCode?: number; message?: string; name?: string };
  if (candidate.status === 404 || candidate.statusCode === 404) return true;
  const msg = (candidate.message ?? "").toLowerCase();
  return (
    msg.includes("not found") ||
    msg.includes("404") ||
    msg.includes("blobnotfounderror") ||
    (candidate.name ?? "").toLowerCase().includes("notfound")
  );
}

export async function collectProjectResources(
  projectId: string
): Promise<ProjectResourceManifest | null> {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: {
      id: true,
      canvasJsonPath: true,
      specs: { select: { filePath: true } },
      canvasVersions: { select: { blobPath: true } },
    },
  });

  if (!project) return null;

  const urlSet = new Set<string>();
  if (project.canvasJsonPath) urlSet.add(project.canvasJsonPath);
  for (const spec of project.specs) {
    if (spec.filePath) urlSet.add(spec.filePath);
  }
  for (const version of project.canvasVersions) {
    if (version.blobPath) urlSet.add(version.blobPath);
  }

  return {
    projectId: project.id,
    blobUrls: Array.from(urlSet),
    roomId: project.id,
  };
}

export async function cleanupProjectResources(
  manifest: ProjectResourceManifest
): Promise<CleanupReport> {
  const failures: CleanupFailure[] = [];
  let deletedBlobs = 0;
  let deletedRoom = false;

  const blobTasks = manifest.blobUrls.map(async (url) => {
    try {
      await del(url);
      deletedBlobs += 1;
    } catch (error) {
      if (isNotFoundError(error)) {
        deletedBlobs += 1;
        return;
      }
      const message = error instanceof Error ? error.message : String(error);
      failures.push({
        resourceType: "BLOB",
        resourceRef: url,
        error: message,
      });
    }
  });

  const roomTask = (async () => {
    if (!isLiveblocksConfigured()) {
      deletedRoom = true;
      return;
    }
    try {
      await liveblocks.deleteRoom(manifest.roomId);
      deletedRoom = true;
    } catch (error) {
      if (isNotFoundError(error)) {
        deletedRoom = true;
        return;
      }
      const message = error instanceof Error ? error.message : String(error);
      failures.push({
        resourceType: "LIVEBLOCKS_ROOM",
        resourceRef: manifest.roomId,
        error: message,
      });
    }
  })();

  await Promise.allSettled([...blobTasks, roomTask]);

  if (failures.length > 0) {
    await prisma.pendingResourceCleanup
      .createMany({
        data: failures.map((f) => ({
          projectId: manifest.projectId,
          resourceType: f.resourceType,
          resourceRef: f.resourceRef,
          attempts: 1,
          lastError: f.error,
        })),
      })
      .catch((dbError) => {
        logEvent("error", "project.cleanup_outbox_write_failed", {
          projectId: manifest.projectId,
          error: dbError,
        });
      });

    logEvent("warn", "project.cleanup_partial_failure", {
      projectId: manifest.projectId,
      failureCount: failures.length,
    });
  } else {
    logEvent("info", "project.cleanup_complete", {
      projectId: manifest.projectId,
      deletedBlobs,
      deletedRoom,
    });
  }

  return {
    complete: failures.length === 0,
    deletedBlobs,
    deletedRoom,
    failures,
  };
}
