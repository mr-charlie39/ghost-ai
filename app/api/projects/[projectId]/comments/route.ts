import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { checkProjectAccess, getCurrentIdentity } from "@/lib/project-access";

interface RouteParams {
  params: Promise<{ projectId: string }>;
}

const createCommentSchema = z.object({
  nodeId: z.string().trim().min(1).max(128),
  parentId: z.string().trim().min(1).optional(),
  content: z.string().trim().min(1).max(2000),
});

export async function GET(req: Request, { params }: RouteParams) {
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

    const url = new URL(req.url);
    const nodeId = url.searchParams.get("nodeId")?.trim() || undefined;

    const comments = await prisma.nodeComment.findMany({
      where: {
        projectId,
        parentId: null,
        ...(nodeId ? { nodeId } : {}),
      },
      include: {
        replies: {
          orderBy: { createdAt: "asc" },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ comments });
  } catch (error) {
    console.error("GET /api/projects/[projectId]/comments error:", error);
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
        { error: "Forbidden: viewers cannot create comments" },
        { status: 403 }
      );
    }

    const rawBody: unknown = await req.json().catch(() => null);
    const parsed = createCommentSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid comment payload" },
        { status: 400 }
      );
    }

    if (parsed.data.parentId) {
      const parent = await prisma.nodeComment.findFirst({
        where: { id: parsed.data.parentId, projectId },
      });
      if (!parent) {
        return NextResponse.json(
          { error: "Parent comment not found" },
          { status: 404 }
        );
      }
    }

    const comment = await prisma.nodeComment.create({
      data: {
        projectId,
        nodeId: parsed.data.nodeId,
        parentId: parsed.data.parentId ?? null,
        authorId: identity.userId,
        authorName: identity.name || identity.email || "Collaborator",
        authorAvatar: identity.avatarUrl ?? null,
        content: parsed.data.content,
      },
      include: {
        replies: true,
      },
    });

    return NextResponse.json({ comment }, { status: 201 });
  } catch (error) {
    console.error("POST /api/projects/[projectId]/comments error:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
