import type { TaskRunStatus, TaskType } from "@/app/generated/prisma/client";
import { getPositiveIntEnv } from "@/lib/env";
import { logEvent } from "@/lib/logger";
import { prisma } from "@/lib/prisma";

export interface RateLimitConfig {
  maxRequests: number;
  windowSeconds: number;
  maxActivePerProject: number;
  maxActivePerUser: number;
}

export interface AiGuardResult {
  allowed: boolean;
  statusCode?: 409 | 429;
  error?: string;
  retryAfterSeconds?: number;
  existingRunId?: string;
}

const STALE_RUN_THRESHOLD_MS = 10 * 60 * 1000;

export function getRateLimitConfig(taskType: TaskType): RateLimitConfig {
  const maxActivePerProject = getPositiveIntEnv(
    "AI_MAX_ACTIVE_RUNS_PER_PROJECT",
    2
  );
  const maxActivePerUser = getPositiveIntEnv("AI_MAX_ACTIVE_RUNS_PER_USER", 3);

  switch (taskType) {
    case "DESIGN":
      return {
        maxRequests: getPositiveIntEnv("AI_DESIGN_RATE_LIMIT_MAX", 15),
        windowSeconds: getPositiveIntEnv(
          "AI_DESIGN_RATE_LIMIT_WINDOW_SECONDS",
          3600
        ),
        maxActivePerProject,
        maxActivePerUser,
      };
    case "SPEC":
      return {
        maxRequests: getPositiveIntEnv("AI_SPEC_RATE_LIMIT_MAX", 10),
        windowSeconds: getPositiveIntEnv(
          "AI_SPEC_RATE_LIMIT_WINDOW_SECONDS",
          3600
        ),
        maxActivePerProject,
        maxActivePerUser,
      };
    case "REVIEW":
      return {
        maxRequests: getPositiveIntEnv("AI_REVIEW_RATE_LIMIT_MAX", 10),
        windowSeconds: getPositiveIntEnv(
          "AI_REVIEW_RATE_LIMIT_WINDOW_SECONDS",
          3600
        ),
        maxActivePerProject,
        maxActivePerUser,
      };
  }
}

export async function expireStaleActiveRuns(now = new Date()): Promise<number> {
  const cutoff = new Date(now.getTime() - STALE_RUN_THRESHOLD_MS);
  const result = await prisma.taskRun.updateMany({
    where: {
      status: "ACTIVE",
      createdAt: { lt: cutoff },
    },
    data: {
      status: "FAILED",
      errorMessage: "Marked as failed after exceeding active run timeout.",
      completedAt: now,
    },
  });
  return result.count;
}

export async function checkAiExecutionGuard(params: {
  userId: string;
  projectId: string;
  taskType: TaskType;
  idempotencyKey?: string;
  now?: Date;
}): Promise<AiGuardResult> {
  const { userId, projectId, taskType, idempotencyKey } = params;
  const now = params.now ?? new Date();
  const config = getRateLimitConfig(taskType);

  await expireStaleActiveRuns(now);

  if (idempotencyKey) {
    const duplicate = await prisma.taskRun.findFirst({
      where: {
        projectId,
        userId,
        taskType,
        idempotencyKey,
        status: "ACTIVE",
      },
      select: { runId: true },
    });
    if (duplicate) {
      return {
        allowed: false,
        statusCode: 409,
        error: "An identical AI request is already running.",
        existingRunId: duplicate.runId,
      };
    }
  }

  const [activeProjectRuns, activeUserRuns, recentRequests] = await Promise.all([
    prisma.taskRun.count({
      where: { projectId, status: "ACTIVE" },
    }),
    prisma.taskRun.count({
      where: { userId, status: "ACTIVE" },
    }),
    prisma.taskRun.findMany({
      where: {
        userId,
        taskType,
        createdAt: {
          gte: new Date(now.getTime() - config.windowSeconds * 1000),
        },
      },
      orderBy: { createdAt: "asc" },
      select: { createdAt: true },
    }),
  ]);

  if (activeProjectRuns >= config.maxActivePerProject) {
    return {
      allowed: false,
      statusCode: 409,
      error: `Project already has ${activeProjectRuns} active AI run(s). Please wait for completion.`,
    };
  }

  if (activeUserRuns >= config.maxActivePerUser) {
    return {
      allowed: false,
      statusCode: 409,
      error: `You have ${activeUserRuns} active AI run(s) in progress. Please wait before starting another.`,
    };
  }

  if (recentRequests.length >= config.maxRequests) {
    const oldest = recentRequests[0]?.createdAt ?? now;
    const resetAtMs = oldest.getTime() + config.windowSeconds * 1000;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((resetAtMs - now.getTime()) / 1000)
    );

    logEvent("warn", "ai.rate_limit_exceeded", {
      userId,
      projectId,
      taskType,
      count: recentRequests.length,
      limit: config.maxRequests,
    });

    return {
      allowed: false,
      statusCode: 429,
      error: `Rate limit exceeded for ${taskType.toLowerCase()} requests. Try again in ${retryAfterSeconds}s.`,
      retryAfterSeconds,
    };
  }

  return { allowed: true };
}

export async function markTaskRunStatus(
  runId: string,
  status: TaskRunStatus,
  errorMessage?: string
): Promise<void> {
  try {
    await prisma.taskRun.updateMany({
      where: { runId },
      data: {
        status,
        errorMessage: errorMessage ?? null,
        completedAt: status === "ACTIVE" ? null : new Date(),
      },
    });
  } catch (error) {
    logEvent("warn", "task_run.status_update_failed", {
      runId,
      status,
      error,
    });
  }
}
