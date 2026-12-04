import { NextResponse } from "next/server";
import { checkEnvironment } from "@/lib/env";
import { logEvent } from "@/lib/logger";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const startedAt = Date.now();
  const envStatus = checkEnvironment();

  let dbHealthy = false;
  let dbLatencyMs = 0;

  try {
    const dbStart = Date.now();
    await prisma.$queryRaw`SELECT 1`;
    dbLatencyMs = Date.now() - dbStart;
    dbHealthy = true;
  } catch (error) {
    logEvent("error", "health.db_check_failed", {
      route: "/api/health",
      error,
    });
  }

  const isReady = dbHealthy && envStatus.ok;
  const status = isReady ? 200 : 503;

  return NextResponse.json(
    {
      status: isReady ? "ok" : "degraded",
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.round(process.uptime()),
      latencyMs: Date.now() - startedAt,
      checks: {
        database: {
          status: dbHealthy ? "up" : "down",
          latencyMs: dbLatencyMs,
        },
        environment: {
          status: envStatus.ok ? "ok" : "missing_required",
          missingRequiredCount: envStatus.missingRequired.length,
          missingRequired: envStatus.missingRequired,
        },
      },
    },
    { status }
  );
}
