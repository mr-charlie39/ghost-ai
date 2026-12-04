import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { checkProjectAccess, getCurrentIdentity } from "@/lib/project-access";

interface RouteParams {
  params: Promise<{ projectId: string; commentId: string }>;
}

const patchCommentSchema = z.object({
  content: z.string().trim().min(1).max(2000).optional(),
  resolved: z.boolean().optional(),
});

export async function PATCH(req: Request, { params }: RouteParams) {
  try {
    const { userId, emails } = await getCurrentIdentity();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { projectId, commentId } = await params;
    const access = await checkProjectAccess(projectId, userId, emails);
    if (!access.hasAccess || !access.canEdit) {
      return NextResponse.json(
        { error: "Forbidden: insufficient permissions" },
        { status: 403 }
      );
    }

    const existing = await prisma.nodeComment.findFirst({
      where: { id: commentId, projectId },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Comment not found" },
        { status: 404 }
      );
    }

    const rawBody: unknown = await req.json().catch(() => null);
    const parsed = patchCommentSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid update payload" }, { status: 400 });
    }

    if (
      parsed.data.content !== undefined &&
      existing.authorId !== userId &&
      !access.isOwner
    ) {
      return NextResponse.json(
        { error: "Forbidden: only the comment author can edit content" },
        { status: 403 }
      );
    }

    const updated = await prisma.nodeComment.update({
      where: { id: commentId },
      data: {
        ...(parsed.data.content !== undefined
          ? { content: parsed.data.content }
          : {}),
        ...(parsed.data.resolved !== undefined
          ? { resolved: parsed.data.resolved }
          : {}),
      },
      include: { replies: { orderBy: { createdAt: "asc" } } },
    });

    return NextResponse.json({ comment: updated });
  } catch (error) {
    console.error("PATCH /api/projects/[projectId]/comments/[commentId] error:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

export async function DELETE(_req: Request, { params }: RouteParams) {
  try {
    const { userId, emails } = await getCurrentIdentity();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { projectId, commentId } = await params;
    const access = await checkProjectAccess(projectId, userId, emails);
    if (!access.hasAccess || !access.canEdit) {
      return NextResponse.json(
        { error: "Forbidden: insufficient permissions" },
        { status: 403 }
      );
    }

    const existing = await prisma.nodeComment.findFirst({
      where: { id: commentId, projectId },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Comment not found" },
        { status: 404 }
      );
    }

    if (existing.authorId !== userId && !access.isOwner) {
      return NextResponse.json(
        { error: "Forbidden: only the author or project owner can delete this comment" },
        { status: 403 }
      );
    }

    await prisma.nodeComment.delete({ where: { id: commentId } });
    return NextResponse.json({ success: true, id: commentId });
  } catch (error) {
    console.error("DELETE /api/projects/[projectId]/comments/[commentId] error:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
