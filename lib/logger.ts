import { randomUUID } from "node:crypto";

export type LogLevel = "info" | "warn" | "error";

export interface LogContext {
  correlationId?: string;
  userId?: string;
  projectId?: string;
  roomId?: string;
  runId?: string;
  route?: string;
  [key: string]: unknown;
}

const REDACTED_KEYS = new Set([
  "password",
  "token",
  "secret",
  "apiKey",
  "authorization",
  "cookie",
  "blobUrl",
  "filePath",
  "canvasJsonPath",
]);

function sanitizeContext(ctx?: LogContext): Record<string, unknown> {
  if (!ctx) return {};
  const sanitized: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(ctx)) {
    if (REDACTED_KEYS.has(key)) {
      sanitized[key] = "[REDACTED]";
    } else if (value instanceof Error) {
      sanitized[key] = {
        name: value.name,
        message: value.message,
      };
    } else {
      sanitized[key] = value;
    }
  }
  return sanitized;
}

export function createCorrelationId(): string {
  return randomUUID();
}

export function logEvent(
  level: LogLevel,
  event: string,
  context?: LogContext
): void {
  const payload = {
    timestamp: new Date().toISOString(),
    level,
    event,
    ...sanitizeContext(context),
  };

  const serialized = JSON.stringify(payload);
  if (level === "error") {
    console.error(serialized);
  } else if (level === "warn") {
    console.warn(serialized);
  } else {
    console.info(serialized);
  }
}

/**
 * Optional lightweight Sentry envelope reporter using SENTRY_DSN when configured.
 * Avoids hard dependency on @sentry/nextjs build plugins while still forwarding
 * server exceptions when SENTRY_DSN is set.
 */
export async function reportException(
  event: string,
  error: unknown,
  context?: LogContext
): Promise<void> {
  const message = error instanceof Error ? error.message : String(error);
  logEvent("error", event, {
    ...context,
    errorMessage: message,
  });

  const dsn = process.env.SENTRY_DSN?.trim();
  if (!dsn) return;

  try {
    const parsed = new URL(dsn);
    const projectId = parsed.pathname.replace(/^\//, "");
    const publicKey = parsed.username;
    if (!projectId || !publicKey) return;

    const endpoint = `${parsed.protocol}//${parsed.host}/api/${projectId}/envelope/`;
    const eventId = randomUUID().replace(/-/g, "");
    const header = JSON.stringify({
      event_id: eventId,
      sent_at: new Date().toISOString(),
    });
    const itemHeader = JSON.stringify({ type: "event" });
    const body = JSON.stringify({
      event_id: eventId,
      timestamp: Date.now() / 1000,
      platform: "node",
      level: "error",
      environment: process.env.SENTRY_ENVIRONMENT || process.env.NODE_ENV || "development",
      message: `${event}: ${message}`,
      tags: {
        event,
        route: context?.route ?? "server",
      },
      extra: sanitizeContext(context),
    });

    await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-sentry-envelope",
        "X-Sentry-Auth": `Sentry sentry_version=7, sentry_key=${publicKey}, sentry_client=ghost-ai/1.0`,
      },
      body: `${header}\n${itemHeader}\n${body}\n`,
      signal: AbortSignal.timeout(3_000),
    });
  } catch {
    // Monitoring failures must never break application requests.
  }
}
