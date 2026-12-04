import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  getCurrentIdentityMock,
  checkProjectAccessMock,
  queryRawMock,
  prismaMock,
  sessionAllowMock,
  sessionAuthorizeMock,
} = vi.hoisted(() => {
  const queryRaw = vi.fn();
  return {
    getCurrentIdentityMock: vi.fn(),
    checkProjectAccessMock: vi.fn(),
    queryRawMock: queryRaw,
    prismaMock: {
      $queryRaw: (...args: unknown[]) => queryRaw(...args),
      project: {
        findUnique: vi.fn(),
        delete: vi.fn(),
      },
      taskRun: {
        updateMany: vi.fn().mockResolvedValue({ count: 0 }),
        findFirst: vi.fn().mockResolvedValue(null),
        count: vi.fn().mockResolvedValue(0),
        findMany: vi.fn().mockResolvedValue([]),
        create: vi.fn(),
      },
      nodeComment: {
        findMany: vi.fn().mockResolvedValue([]),
        create: vi.fn(),
      },
      pendingResourceCleanup: {
        createMany: vi.fn(),
      },
    },
    sessionAllowMock: vi.fn(),
    sessionAuthorizeMock: vi.fn().mockResolvedValue({
      status: 200,
      body: JSON.stringify({ token: "lb-tok" }),
    }),
  };
});

vi.mock("@/lib/project-access", () => ({
  getCurrentIdentity: () => getCurrentIdentityMock(),
  checkProjectAccess: (...args: unknown[]) => checkProjectAccessMock(...args),
}));

vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));

vi.mock("@/lib/liveblocks", () => ({
  isLiveblocksConfigured: () => true,
  isRoomVerified: () => true,
  markRoomVerified: vi.fn(),
  getUserColor: () => "#00C8D4",
  liveblocks: {
    getOrCreateRoom: vi.fn(),
    deleteRoom: vi.fn().mockResolvedValue(undefined),
    prepareSession: () => ({
      FULL_ACCESS: ["room:write"],
      READ_ACCESS: ["room:read", "room:presence:write"],
      allow: sessionAllowMock,
      authorize: sessionAuthorizeMock,
    }),
  },
}));

vi.mock("@trigger.dev/sdk", () => ({
  tasks: {
    trigger: vi.fn().mockResolvedValue({ id: "run_test_1" }),
  },
}));

import { GET as getHealth } from "@/app/api/health/route";
import { POST as postLiveblocksAuth } from "@/app/api/liveblocks-auth/route";
import { POST as postAiDesign } from "@/app/api/ai/design/route";
import { POST as postComment } from "@/app/api/projects/[projectId]/comments/route";

describe("API Route Integration Tests", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("GET /api/health returns 200 when DB is reachable and env vars exist", async () => {
    process.env.DATABASE_URL = "postgresql://test";
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY = "pk_test";
    process.env.CLERK_SECRET_KEY = "sk_test";
    process.env.LIVEBLOCKS_SECRET_KEY = "sk_dev_test";
    process.env.TRIGGER_SECRET_KEY = "tr_dev_test";
    process.env.GOOGLE_AI_API_KEY = "ai_test";
    process.env.BLOB_READ_WRITE_TOKEN = "blob_test";
    queryRawMock.mockResolvedValueOnce([{ "?column?": 1 }]);

    const res = await getHealth();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.status).toBe("ok");
    expect(body.checks.database.status).toBe("up");
  });

  it("POST /api/liveblocks-auth issues READ_ACCESS for VIEWER and FULL_ACCESS for EDITOR", async () => {
    getCurrentIdentityMock.mockResolvedValue({
      userId: "user-1",
      emails: ["viewer@test.com"],
      name: "Viewer",
      avatarUrl: "",
    });

    checkProjectAccessMock.mockResolvedValueOnce({
      hasAccess: true,
      canEdit: false,
      role: "VIEWER",
    });

    const viewerRes = await postLiveblocksAuth(
      new Request("http://localhost/api/liveblocks-auth", {
        method: "POST",
        body: JSON.stringify({ room: "proj-1" }),
      })
    );
    expect(viewerRes.status).toBe(200);
    expect(sessionAllowMock).toHaveBeenCalledWith("proj-1", [
      "room:read",
      "room:presence:write",
    ]);

    checkProjectAccessMock.mockResolvedValueOnce({
      hasAccess: true,
      canEdit: true,
      role: "EDITOR",
    });

    const editorRes = await postLiveblocksAuth(
      new Request("http://localhost/api/liveblocks-auth", {
        method: "POST",
        body: JSON.stringify({ room: "proj-1" }),
      })
    );
    expect(editorRes.status).toBe(200);
    expect(sessionAllowMock).toHaveBeenLastCalledWith("proj-1", ["room:write"]);
  });

  it("POST /api/ai/design rejects VIEWER with 403", async () => {
    getCurrentIdentityMock.mockResolvedValue({
      userId: "user-1",
      emails: ["viewer@test.com"],
    });
    checkProjectAccessMock.mockResolvedValueOnce({
      hasAccess: true,
      canEdit: false,
      role: "VIEWER",
      project: { id: "proj-1" },
    });

    const res = await postAiDesign(
      new Request("http://localhost/api/ai/design", {
        method: "POST",
        body: JSON.stringify({
          prompt: "Add Redis",
          roomId: "proj-1",
          projectId: "proj-1",
        }),
      })
    );
    expect(res.status).toBe(403);
  });

  it("POST /api/projects/[projectId]/comments rejects VIEWER with 403", async () => {
    getCurrentIdentityMock.mockResolvedValue({
      userId: "user-1",
      emails: ["viewer@test.com"],
    });
    checkProjectAccessMock.mockResolvedValueOnce({
      hasAccess: true,
      canEdit: false,
      role: "VIEWER",
    });

    const res = await postComment(
      new Request("http://localhost/api/projects/proj-1/comments", {
        method: "POST",
        body: JSON.stringify({ nodeId: "n1", content: "Hello" }),
      }),
      { params: Promise.resolve({ projectId: "proj-1" }) }
    );
    expect(res.status).toBe(403);
  });
});
