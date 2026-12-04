import { NextResponse } from "next/server";
import { get } from "@vercel/blob";
import { prisma } from "@/lib/prisma";
import { checkProjectAccess, getCurrentIdentity } from "@/lib/project-access";

interface RouteParams {
  params: Promise<{ projectId: string; versionId: string }>;
}

export async function GET(_req: Request, { params }: RouteParams) {
  try {
    const { userId, emails } = await getCurrentIdentity();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { projectId, versionId } = await params;
    const access = await checkProjectAccess(projectId, userId, emails);
    if (!access.hasAccess) {
      return NextResponse.json(
        { error: "Forbidden: you do not have access to this project" },
        { status: 403 }
      );
    }

    const version = await prisma.canvasVersion.findFirst({
      where: { id: versionId, projectId },
    });
    if (!version) {
      return NextResponse.json(
        { error: "Canvas version not found" },
        { status: 404 }
      );
    }

    const blobResult = await get(version.blobPath, {
      access: "private",
      useCache: false,
    });
    if (!blobResult || blobResult.statusCode !== 200) {
      return NextResponse.json(
        { error: "Failed to fetch version snapshot from storage" },
        { status: 502 }
      );
    }

    const snapshot = (await new Response(blobResult.stream)
      .json()
      .catch(() => null)) as { nodes?: unknown[]; edges?: unknown[] } | null;

    if (!snapshot || !Array.isArray(snapshot.nodes) || !Array.isArray(snapshot.edges)) {
      return NextResponse.json(
        { error: "Version snapshot data is malformed" },
        { status: 502 }
      );
    }

    return NextResponse.json({
      version: {
        id: version.id,
        versionNumber: version.versionNumber,
        description: version.description,
        createdByName: version.createdByName,
        createdAt: version.createdAt.toISOString(),
      },
      nodes: snapshot.nodes,
      edges: snapshot.edges,
    });
  } catch (error) {
    console.error("GET /api/projects/[projectId]/versions/[versionId] error:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
