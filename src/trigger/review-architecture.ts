import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { AbortTaskRunError, logger, metadata, task } from "@trigger.dev/sdk";
import { generateText, Output } from "ai";
import {
  architectureReviewOutputSchema,
  generateReviewPayloadSchema,
  REVIEW_SYSTEM_PROMPT,
  type ArchitectureReviewOutput,
  type GenerateReviewPayload,
} from "@/lib/ai-review-schema";
import { getGoogleAiApiKey } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { markTaskRunStatus } from "@/lib/rate-limit";

const REVIEW_AGENT_MODELS = [
  "gemini-3.8-flash",
  "gemini-3.5-flash-lite",
  "gemini-3-flash-preview",
] as const;

const MODEL_CALL_TIMEOUT_MS = 45_000;

export const reviewArchitectureTask = task({
  id: "review-architecture",
  run: async (
    payload: GenerateReviewPayload,
    { ctx }
  ): Promise<ArchitectureReviewOutput & { reviewId: string }> => {
    const parsed = generateReviewPayloadSchema.safeParse(payload);
    if (!parsed.success) {
      const msg = `Invalid review payload: ${parsed.error.issues
        .map((i) => `${i.path.join(".") || "payload"}: ${i.message}`)
        .join("; ")}`;
      await markTaskRunStatus(ctx.run.id, "FAILED", msg);
      throw new AbortTaskRunError(msg);
    }

    const { projectId, roomId, userId, nodes, edges, contextPrompt } =
      parsed.data;

    const googleApiKey = getGoogleAiApiKey();
    if (!googleApiKey) {
      const msg = "GOOGLE_AI_API_KEY is not configured.";
      await markTaskRunStatus(ctx.run.id, "FAILED", msg);
      throw new AbortTaskRunError(msg);
    }

    metadata
      .set("status", "start")
      .set("message", "Starting architecture review");

    try {
      metadata
        .set("status", "processing")
        .set("message", "Analyzing graph for risks and bottlenecks");

      const google = createGoogleGenerativeAI({ apiKey: googleApiKey });
      const graphContext = JSON.stringify(
        {
          projectId,
          roomId,
          contextPrompt: contextPrompt || null,
          nodes: nodes.map((n) => ({
            id: n.id,
            label: n.data?.label ?? "",
            shape: n.data?.shape ?? "rectangle",
            position: n.position,
          })),
          edges: edges.map((e) => ({
            id: e.id,
            source: e.source,
            target: e.target,
            label: e.data?.label ?? "",
          })),
        },
        null,
        2
      );

      let reviewOutput: ArchitectureReviewOutput | null = null;
      let lastError: unknown;

      for (const modelId of REVIEW_AGENT_MODELS) {
        try {
          const result = await generateText({
            model: google(modelId),
            maxRetries: 0,
            abortSignal: AbortSignal.timeout(MODEL_CALL_TIMEOUT_MS),
            system: REVIEW_SYSTEM_PROMPT,
            prompt: `Review this system architecture graph and return structured findings:\n\n${graphContext}`,
            output: Output.object({
              schema: architectureReviewOutputSchema,
            }),
          });
          reviewOutput = result.output;
          break;
        } catch (err) {
          lastError = err;
          logger.warn("Review model attempt failed, trying fallback", {
            modelId,
            error: err instanceof Error ? err.message : String(err),
          });
        }
      }

      if (!reviewOutput) {
        throw lastError instanceof Error
          ? lastError
          : new Error("All Gemini models failed to complete architecture review.");
      }

      const saved = await prisma.architectureReview.create({
        data: {
          projectId,
          userId,
          runId: ctx.run.id,
          score: reviewOutput.score,
          summary: reviewOutput.summary,
          findings: reviewOutput.findings,
        },
      });

      metadata
        .set("status", "complete")
        .set("message", "Architecture review complete")
        .set("reviewId", saved.id)
        .set("score", saved.score);

      await markTaskRunStatus(ctx.run.id, "COMPLETED");

      return {
        ...reviewOutput,
        reviewId: saved.id,
      };
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unknown architecture review error";
      logger.error("Architecture review failed", {
        projectId,
        roomId,
        error: message,
      });
      metadata.set("status", "error").set("message", message);
      await markTaskRunStatus(ctx.run.id, "FAILED", message);
      throw error;
    }
  },
});
