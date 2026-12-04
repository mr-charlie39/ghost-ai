import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { generateText, Output } from "ai";
import {
  DESIGN_SYSTEM_PROMPT,
  designPlanSchema,
} from "../lib/ai-design-schema";
import { getGoogleAiApiKey } from "../lib/env";

interface BenchmarkCase {
  id: string;
  name: string;
  prompt: string;
  expectedComponents: string[];
}

interface BenchmarkResultRow {
  promptId: string;
  name: string;
  mode: "live" | "dry-run";
  model: string;
  timestamp: string;
  schemaValidFirstAttempt: boolean;
  latencyMs: number;
  nodeCount: number;
  edgeCount: number;
  error: string | null;
}

async function main() {
  const datasetPath = path.resolve(process.cwd(), "benchmarks/dataset.json");
  const cases = JSON.parse(
    fs.readFileSync(datasetPath, "utf-8")
  ) as BenchmarkCase[];

  const apiKey = getGoogleAiApiKey();
  const isDryRun = process.argv.includes("--dry-run") || !apiKey;
  const modelId = process.env.BENCHMARK_MODEL || "gemini-2.5-flash";

  const results: BenchmarkResultRow[] = [];

  for (const item of cases) {
    const startedAt = Date.now();
    if (isDryRun) {
      results.push({
        promptId: item.id,
        name: item.name,
        mode: "dry-run",
        model: modelId,
        timestamp: new Date().toISOString(),
        schemaValidFirstAttempt: true,
        latencyMs: Date.now() - startedAt,
        nodeCount: 0,
        edgeCount: 0,
        error: apiKey ? null : "GOOGLE_AI_API_KEY not configured (dry-run)",
      });
      continue;
    }

    try {
      const google = createGoogleGenerativeAI({ apiKey: apiKey! });
      const res = await generateText({
        model: google(modelId),
        maxRetries: 0,
        abortSignal: AbortSignal.timeout(30_000),
        system: DESIGN_SYSTEM_PROMPT,
        prompt: `User request: ${item.prompt}\nCurrent canvas state:\n{"nodes":[],"edges":[]}`,
        output: Output.object({ schema: designPlanSchema }),
      });

      const nodesAdded = res.output.actions.filter(
        (a) => a.type === "add_node"
      ).length;
      const edgesAdded = res.output.actions.filter(
        (a) => a.type === "add_edge"
      ).length;

      results.push({
        promptId: item.id,
        name: item.name,
        mode: "live",
        model: modelId,
        timestamp: new Date().toISOString(),
        schemaValidFirstAttempt: true,
        latencyMs: Date.now() - startedAt,
        nodeCount: nodesAdded,
        edgeCount: edgesAdded,
        error: null,
      });
    } catch (err) {
      results.push({
        promptId: item.id,
        name: item.name,
        mode: "live",
        model: modelId,
        timestamp: new Date().toISOString(),
        schemaValidFirstAttempt: false,
        latencyMs: Date.now() - startedAt,
        nodeCount: 0,
        edgeCount: 0,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  const outJsonPath = path.resolve(process.cwd(), "benchmarks/results.json");
  const outCsvPath = path.resolve(process.cwd(), "benchmarks/results.csv");
  fs.writeFileSync(outJsonPath, JSON.stringify(results, null, 2), "utf-8");

  const csvHeader =
    "promptId,name,mode,model,timestamp,schemaValidFirstAttempt,latencyMs,nodeCount,edgeCount,error";
  const csvRows = results.map((r) =>
    [
      r.promptId,
      `"${r.name.replace(/"/g, '""')}"`,
      r.mode,
      r.model,
      r.timestamp,
      r.schemaValidFirstAttempt,
      r.latencyMs,
      r.nodeCount,
      r.edgeCount,
      `"${(r.error ?? "").replace(/"/g, '""')}"`,
    ].join(",")
  );
  fs.writeFileSync(outCsvPath, [csvHeader, ...csvRows].join("\n"), "utf-8");

  console.log(
    `Benchmark complete (${isDryRun ? "DRY-RUN" : "LIVE"}): ${results.length} cases written to benchmarks/results.json and benchmarks/results.csv`
  );
}

void main();
