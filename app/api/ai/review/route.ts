import { NextResponse } from "next/server";
import { tasks } from "@trigger.dev/sdk";
import { reviewTriggerRequestSchema } from "@/lib/ai-review-schema";
import { logEvent, reportException } from "@/lib/logger";
import { prisma } from "@/lib/prisma";
import { checkProjectAccess, getCurrentIdentity } from "@/lib/project-access";
import { checkAiExecutionGuard } from "@/lib/rate-limit";
import type { reviewArchitectureTask } from "@/src/trigger/review-architecture";

export async function POST(req: Request) {
  try {
    const { userId, emails } = await getCurrentIdentity();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const rawBody: unknown = await req.json().catch(() => null);
    const parsed = reviewTriggerRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid request: roomId, nodes, and edges are required" },
        { status: 400 }
      );
    }

    const { roomId, nodes, edges, contextPrompt } = parsed.data;
    const access = await checkProjectAccess(roomId, userId, emails);
    if (!access.hasAccess || !access.project) {
      return NextResponse.json(
        { error: "Forbidden: you do not have access to this project" },
        { status: 403 }
      );
    }
    if (!access.canEdit) {
      return NextResponse.json(
        { error: "Forbidden: viewers cannot trigger architecture reviews" },
        { status: 403 }
      );
    }

    const projectId = access.project.id;

    const guard = await checkAiExecutionGuard({
      userId,
      projectId,
      taskType: "REVIEW",
    });
    if (!guard.allowed) {
      return NextResponse.json(
        {
          error: guard.error,
          retryAfterSeconds: guard.retryAfterSeconds,
        },
        {
          status: guard.statusCode ?? 429,
          headers: guard.retryAfterSeconds
            ? { "Retry-After": String(guard.retryAfterSeconds) }
            : undefined,
        }
      );
    }

    const handle = await tasks.trigger<typeof reviewArchitectureTask>(
      "review-architecture",
      {
        projectId,
        roomId,
        userId,
        nodes,
        edges,
        contextPrompt,
      }
    );

    await prisma.taskRun.create({
      data: {
        runId: handle.id,
        projectId,
        userId,
        taskType: "REVIEW",
        status: "ACTIVE",
      },
    });

    logEvent("info", "ai.review_triggered", {
      userId,
      projectId,
      runId: handle.id,
    });

    return NextResponse.json({ runId: handle.id }, { status: 201 });
  } catch (error) {
    await reportException("ai.review_trigger_failed", error, {
      route: "/api/ai/review",
    });
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
