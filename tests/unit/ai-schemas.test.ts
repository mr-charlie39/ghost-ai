import { describe, expect, it } from "vitest";
import {
  clampDimension,
  designPlanSchema,
  resolveColorPair,
} from "@/lib/ai-design-schema";
import {
  architectureReviewOutputSchema,
  reviewTriggerRequestSchema,
} from "@/lib/ai-review-schema";
import {
  generateSpecPayloadSchema,
  specTriggerRequestSchema,
} from "@/lib/ai-spec-schema";

describe("AI Design Schema", () => {
  it("validates a well-formed design plan", () => {
    const parsed = designPlanSchema.safeParse({
      summary: "Created 2-tier web architecture",
      actions: [
        {
          type: "add_node",
          id: "api-1",
          label: "API Gateway",
          shape: "hexagon",
          color: "blue",
          x: 100,
          y: 200,
          width: 180,
          height: 80,
        },
        {
          type: "add_edge",
          id: "e-1",
          source: "api-1",
          target: "db-1",
          label: "SQL",
        },
      ],
    });
    expect(parsed.success).toBe(true);
  });

  it("rejects empty actions or invalid action types", () => {
    const empty = designPlanSchema.safeParse({ summary: "x", actions: [] });
    expect(empty.success).toBe(false);

    const invalidType = designPlanSchema.safeParse({
      summary: "x",
      actions: [{ type: "hack_canvas", id: "1" }],
    });
    expect(invalidType.success).toBe(false);
  });

  it("clamps dimensions and resolves dark-mode color pairs safely", () => {
    expect(clampDimension(10, 80)).toBe(80);
    expect(clampDimension(250, 80)).toBe(250);
    expect(clampDimension(0, 80)).toBe(80);

    const fallback = resolveColorPair(undefined);
    expect(fallback.fill).toBe("#1F1F1F");
    expect(fallback.text).toBe("#EDEDED");
  });
});

describe("AI Spec Schema", () => {
  it("validates spec trigger request and rejects missing roomId", () => {
    const valid = specTriggerRequestSchema.safeParse({
      roomId: "proj-123",
      chatHistory: [],
      nodes: [{ id: "n1", position: { x: 0, y: 0 }, data: { label: "API" } }],
      edges: [],
    });
    expect(valid.success).toBe(true);

    const invalid = specTriggerRequestSchema.safeParse({
      roomId: "",
      chatHistory: [],
      nodes: [],
      edges: [],
    });
    expect(invalid.success).toBe(false);
  });

  it("validates generateSpecPayloadSchema", () => {
    const res = generateSpecPayloadSchema.safeParse({
      projectId: "proj-1",
      roomId: "proj-1",
      chatHistory: [
        {
          role: "user",
          sender: "Alice",
          content: "Design a URL shortener",
          timestamp: "2026-11-30T10:00:00Z",
        },
      ],
      nodes: [],
      edges: [],
    });
    expect(res.success).toBe(true);
  });
});

describe("AI Architecture Review Schema", () => {
  it("validates structured review output", () => {
    const valid = architectureReviewOutputSchema.safeParse({
      score: 78,
      summary: "Good separation of concerns, but database is a SPOF.",
      findings: [
        {
          id: "f-1",
          title: "Single Database Instance",
          description: "PostgreSQL node has no read replica or failover.",
          severity: "HIGH",
          category: "SINGLE_POINT_OF_FAILURE",
          affectedNodeIds: ["db-1"],
          suggestedRemediation: "Add a PostgreSQL read replica and failover.",
          expectedImprovement: "Eliminates single point of failure for reads.",
          confidence: 0.9,
        },
      ],
    });
    expect(valid.success).toBe(true);
  });

  it("rejects out-of-range score or invalid severity", () => {
    const invalid = architectureReviewOutputSchema.safeParse({
      score: 150,
      summary: "bad",
      findings: [
        {
          id: "f-1",
          title: "Test",
          description: "Desc",
          severity: "EXTREME",
          category: "SECURITY",
          affectedNodeIds: [],
          suggestedRemediation: "Fix",
          expectedImprovement: "Better",
        },
      ],
    });
    expect(invalid.success).toBe(false);
  });

  it("validates review trigger request", () => {
    const parsed = reviewTriggerRequestSchema.safeParse({
      roomId: "room-1",
      nodes: [{ id: "n1", position: { x: 10, y: 20 } }],
      edges: [],
    });
    expect(parsed.success).toBe(true);
  });
});
