import { NextResponse } from "next/server";
import { put } from "@vercel/blob";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { checkProjectAccess, getCurrentIdentity } from "@/lib/project-access";

interface RouteParams {
  params: Promise<{ projectId: string }>;
}

const createVersionSchema = z.object({
  nodes: z.array(z.unknown()),
  edges: z.array(z.unknown()),
  description: z.string().trim().max(300).optional(),
});

export async function GET(_req: Request, { params }: RouteParams) {
  try {
    const { userId, emails } = await getCurrentIdentity();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { projectId } = await params;
    const access = await checkProjectAccess(projectId, userId, emails);
    if (!access.hasAccess) {
      return NextResponse.json(
        { error: "Forbidden: you do not have access to this project" },
        { status: 403 }
      );
    }

    const versions = await prisma.canvasVersion.findMany({
      where: { projectId },
      orderBy: { versionNumber: "desc" },
      select: {
        id: true,
        versionNumber: true,
        createdById: true,
        createdByName: true,
        description: true,
        metadata: true,
        createdAt: true,
      },
    });

    return NextResponse.json({
      versions: versions.map((v) => ({
        ...v,
        createdAt: v.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error("GET /api/projects/[projectId]/versions error:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request, { params }: RouteParams) {
  try {
    const identity = await getCurrentIdentity();
    if (!identity.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { projectId } = await params;
    const access = await checkProjectAccess(
      projectId,
      identity.userId,
      identity.emails
    );
    if (!access.hasAccess) {
      return NextResponse.json(
        { error: "Forbidden: you do not have access to this project" },
        { status: 403 }
      );
    }
    if (!access.canEdit) {
      return NextResponse.json(
        { error: "Forbidden: viewers cannot create canvas versions" },
        { status: 403 }
      );
    }

    const rawBody: unknown = await req.json().catch(() => null);
    const parsed = createVersionSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid version payload: nodes and edges arrays are required" },
        { status: 400 }
      );
    }

    const latest = await prisma.canvasVersion.findFirst({
      where: { projectId },
      orderBy: { versionNumber: "desc" },
      select: { versionNumber: true },
    });
    const nextVersionNumber = (latest?.versionNumber ?? 0) + 1;

    const blob = await put(
      `canvas/${projectId}/versions/${nextVersionNumber}.json`,
      JSON.stringify({
        nodes: parsed.data.nodes,
        edges: parsed.data.edges,
      }),
      {
        access: "private",
        addRandomSuffix: false,
        allowOverwrite: true,
        contentType: "application/json",
      }
    );

    const version = await prisma.canvasVersion.create({
      data: {
        projectId,
        versionNumber: nextVersionNumber,
        blobPath: blob.url,
        createdById: identity.userId,
        createdByName: identity.name || identity.email || "Collaborator",
        description: parsed.data.description || `Snapshot v${nextVersionNumber}`,
        metadata: {
          nodeCount: parsed.data.nodes.length,
          edgeCount: parsed.data.edges.length,
        },
      },
      select: {
        id: true,
        versionNumber: true,
        createdById: true,
        createdByName: true,
        description: true,
        metadata: true,
        createdAt: true,
      },
    });

    return NextResponse.json(
      {
        version: {
          ...version,
          createdAt: version.createdAt.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/projects/[projectId]/versions error:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
