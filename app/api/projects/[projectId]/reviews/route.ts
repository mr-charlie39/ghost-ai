import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkProjectAccess, getCurrentIdentity } from "@/lib/project-access";

interface RouteParams {
  params: Promise<{ projectId: string }>;
}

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

    const reviews = await prisma.architectureReview.findMany({
      where: { projectId },
      orderBy: { createdAt: "desc" },
      take: 10,
    });

    return NextResponse.json({
      reviews: reviews.map((r) => ({
        id: r.id,
        score: r.score,
        summary: r.summary,
        findings: r.findings,
        createdAt: r.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error("GET /api/projects/[projectId]/reviews error:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
