# Ghost AI — Quantitative Evaluation Methodology

## 1. Benchmark Dataset

The evaluation dataset (`benchmarks/dataset.json`) consists of **15 standard distributed-system design prompts** spanning high-read web services, real-time messaging, geospatial matching, financial ledgers, media pipelines, and event-driven systems.

## 2. Measured Metrics

1. **Structured Output Reliability (`schemaValidFirstAttempt`)**:
   - Percentage of runs where Gemini output passes `designPlanSchema` validation on the first attempt (`maxRetries: 0`) without fallback.
2. **End-to-End Latency (`latencyMs`)**:
   - Server-measured wall-clock duration from request dispatch to validated structured output.
3. **Graph Density (`nodeCount`, `edgeCount`)**:
   - Number of architecture nodes and directed edges generated per prompt.
4. **Specification Quality Rubric (0–24 points, 0–2 per criterion)**:
   - System Overview, Functional Requirements, Non-Functional Requirements, Architecture Components, Data Flow, API Design, Database Design, Security, Failure Modes, Scalability, Monitoring, Deployment Considerations.
5. **Architecture Review Quality**:
   - Precision (relevant findings / total findings), Graph Grounding (% of findings anchored to valid `affectedNodeIds` or justified graph-wide gaps), and Actionability.

## 3. Running the Benchmark

```bash
# Dry-run verification (no API key required)
npx tsx benchmarks/run-benchmark.ts --dry-run

# Live evaluation (requires GOOGLE_AI_API_KEY in .env.local)
npx tsx benchmarks/run-benchmark.ts
```

Results are exported to `benchmarks/results.json` and `benchmarks/results.csv`.

## 4. Threats to Validity & Limitations

- LLM outputs are stochastic; single-run latency and node counts vary across model versions and API load.
- Automated schema validation verifies structural correctness, whereas semantic architecture quality requires human rubric scoring.
