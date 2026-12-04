/**
 * Server-side environment variable validation and configuration helpers.
 * Never expose secret values to the browser or in logs.
 */

export interface EnvCheckResult {
  name: string;
  required: boolean;
  configured: boolean;
  scope: "server" | "public";
  description: string;
}

const ENV_SPEC: Array<Omit<EnvCheckResult, "configured"> & { altNames?: string[] }> = [
  {
    name: "DATABASE_URL",
    required: true,
    scope: "server",
    description: "PostgreSQL connection string for Prisma",
  },
  {
    name: "NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY",
    required: true,
    scope: "public",
    description: "Clerk publishable key for browser auth",
  },
  {
    name: "CLERK_SECRET_KEY",
    required: true,
    scope: "server",
    description: "Clerk secret key for server-side auth verification",
  },
  {
    name: "LIVEBLOCKS_SECRET_KEY",
    required: true,
    scope: "server",
    description: "Liveblocks secret key for realtime room auth and mutations",
  },
  {
    name: "TRIGGER_SECRET_KEY",
    required: true,
    scope: "server",
    description: "Trigger.dev secret key for background AI tasks",
  },
  {
    name: "GOOGLE_AI_API_KEY",
    altNames: ["GOOGLE_GENERATIVE_AI_API_KEY"],
    required: true,
    scope: "server",
    description: "Google Gemini API key for AI agents",
  },
  {
    name: "BLOB_READ_WRITE_TOKEN",
    required: true,
    scope: "server",
    description: "Vercel Blob token for private canvas, spec, and version snapshots",
  },
  {
    name: "NEXT_PUBLIC_APP_URL",
    required: false,
    scope: "public",
    description: "Public base URL of the application",
  },
  {
    name: "SENTRY_DSN",
    required: false,
    scope: "server",
    description: "Optional Sentry DSN for server-side error monitoring",
  },
];

function hasNonEmptyEnv(name: string, altNames?: string[]): boolean {
  const candidates = [name, ...(altNames ?? [])];
  return candidates.some((key) => {
    const value = process.env[key];
    return typeof value === "string" && value.trim().length > 0;
  });
}

export function checkEnvironment(): {
  ok: boolean;
  missingRequired: string[];
  checks: EnvCheckResult[];
} {
  const checks: EnvCheckResult[] = ENV_SPEC.map((spec) => ({
    name: spec.name,
    required: spec.required,
    configured: hasNonEmptyEnv(spec.name, spec.altNames),
    scope: spec.scope,
    description: spec.description,
  }));

  const missingRequired = checks
    .filter((c) => c.required && !c.configured)
    .map((c) => c.name);

  return {
    ok: missingRequired.length === 0,
    missingRequired,
    checks,
  };
}

export function requireEnv(name: string, altNames?: string[]): string {
  const candidates = [name, ...(altNames ?? [])];
  for (const key of candidates) {
    const val = process.env[key]?.trim();
    if (val) return val;
  }
  throw new Error(
    `Missing required server environment variable: ${name}. Check .env.local and .env.example.`
  );
}

export function getGoogleAiApiKey(): string | null {
  return (
    process.env.GOOGLE_AI_API_KEY?.trim() ||
    process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim() ||
    null
  );
}

export function getPositiveIntEnv(name: string, fallback: number): number {
  const raw = process.env[name]?.trim();
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}
