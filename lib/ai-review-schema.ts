import { z } from "zod";
import { specEdgeSchema, specNodeSchema } from "@/lib/ai-spec-schema";

export const reviewSeveritySchema = z.enum([
  "CRITICAL",
  "HIGH",
  "MEDIUM",
  "LOW",
]);

export type ReviewSeverity = z.infer<typeof reviewSeveritySchema>;

export const reviewCategorySchema = z.enum([
  "SINGLE_POINT_OF_FAILURE",
  "SCALABILITY",
  "DATABASE_BOTTLENECK",
  "CACHING",
  "ASYNC_QUEUES",
  "SECURITY",
  "AUTH_ACCESS_CONTROL",
  "NETWORK_COMMUNICATION",
  "DATA_CONSISTENCY",
  "OBSERVABILITY",
  "BACKUP_RECOVERY",
  "COST_OPTIMIZATION",
]);

export type ReviewCategory = z.infer<typeof reviewCategorySchema>;

export const reviewFindingSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  description: z.string().min(1),
  severity: reviewSeveritySchema,
  category: reviewCategorySchema,
  affectedNodeIds: z.array(z.string()).default([]),
  suggestedRemediation: z.string().min(1),
  expectedImprovement: z.string().min(1),
  confidence: z.number().min(0).max(1).optional(),
});

export type ReviewFinding = z.infer<typeof reviewFindingSchema>;

export const architectureReviewOutputSchema = z.object({
  score: z.number().int().min(0).max(100),
  summary: z.string().min(1),
  findings: z.array(reviewFindingSchema),
});

export type ArchitectureReviewOutput = z.infer<
  typeof architectureReviewOutputSchema
>;

export const reviewTriggerRequestSchema = z.object({
  roomId: z.string().trim().min(1),
  nodes: z.array(specNodeSchema),
  edges: z.array(specEdgeSchema),
  contextPrompt: z.string().trim().optional(),
});

export const reviewTokenRequestSchema = z.object({
  runId: z.string().trim().min(1),
});

export const generateReviewPayloadSchema = z.object({
  projectId: z.string().trim().min(1),
  roomId: z.string().trim().min(1),
  userId: z.string().trim().min(1),
  nodes: z.array(specNodeSchema),
  edges: z.array(specEdgeSchema),
  contextPrompt: z.string().trim().optional(),
});

export type GenerateReviewPayload = z.infer<
  typeof generateReviewPayloadSchema
>;

export const REVIEW_SYSTEM_PROMPT = `You are Ghost AI's Principal Distributed Systems & Security Architect.
Your job is to perform a rigorous, graph-grounded architecture review of the provided system-design canvas.

Rules:
1. Reference ONLY the actual nodes, IDs, labels, shapes, and edges present in the input graph (plus clearly missing components implied by those connections). Never invent unrelated generic warnings.
2. Anchor node-specific findings to the exact \`affectedNodeIds\` from the input graph. Use an empty array \`[]\` only for truly graph-wide architectural gaps (e.g., missing observability or disaster recovery).
3. Evaluate across:
   - Single Points of Failure (SPOF)
   - Scalability limitations
   - Database bottlenecks
   - Missing caching layers
   - Queue and asynchronous processing opportunities
   - Security vulnerabilities and missing security components (WAF, TLS, secrets, rate limiting)
   - Authentication and authorization weaknesses
   - Network and communication risks
   - Data consistency issues
   - Observability and monitoring gaps
   - Backup and disaster recovery weaknesses
   - Potential cost bottlenecks
4. Assign realistic severity (\`CRITICAL\`, \`HIGH\`, \`MEDIUM\`, \`LOW\`) and an overall architecture score (0-100).
5. Every finding must include a concrete \`suggestedRemediation\` (actionable enough to be executed by an AI design agent) and \`expectedImprovement\`.`;
