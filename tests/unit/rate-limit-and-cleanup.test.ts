import { beforeEach, describe, expect, it, vi } from "vitest";

const { prismaMock, delMock, deleteRoomMock } = vi.hoisted(() => ({
  prismaMock: {
    taskRun: {
      updateMany: vi.fn().mockResolvedValue({ count: 0 }),
      findFirst: vi.fn().mockResolvedValue(null),
      count: vi.fn().mockResolvedValue(0),
      findMany: vi.fn().mockResolvedValue([]),
    },
    project: {
      findUnique: vi.fn(),
    },
    pendingResourceCleanup: {
      createMany: vi.fn().mockResolvedValue({ count: 1 }),
    },
  },
  delMock: vi.fn(),
  deleteRoomMock: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));

vi.mock("@vercel/blob", () => ({
  del: (...args: unknown[]) => delMock(...args),
}));

vi.mock("@/lib/liveblocks", () => ({
  isLiveblocksConfigured: () => true,
  liveblocks: {
    deleteRoom: (...args: unknown[]) => deleteRoomMock(...args),
  },
}));

import { cleanupProjectResources } from "@/lib/project-cleanup";
import { checkAiExecutionGuard } from "@/lib/rate-limit";

describe("AI Rate Limiting & Active-Run Protection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    prismaMock.taskRun.updateMany.mockResolvedValue({ count: 0 });
    prismaMock.taskRun.findFirst.mockResolvedValue(null);
    prismaMock.taskRun.count.mockResolvedValue(0);
    prismaMock.taskRun.findMany.mockResolvedValue([]);
  });

  it("allows request when under limits", async () => {
    const res = await checkAiExecutionGuard({
      userId: "u1",
      projectId: "p1",
      taskType: "DESIGN",
    });
    expect(res.allowed).toBe(true);
  });

  it("rejects duplicate idempotencyKey with 409", async () => {
    prismaMock.taskRun.findFirst.mockResolvedValueOnce({ runId: "run_123" });
    const res = await checkAiExecutionGuard({
      userId: "u1",
      projectId: "p1",
      taskType: "DESIGN",
      idempotencyKey: "idem-1",
    });
    expect(res.allowed).toBe(false);
    expect(res.statusCode).toBe(409);
    expect(res.existingRunId).toBe("run_123");
  });

  it("rejects when project active runs hit limit (409)", async () => {
    prismaMock.taskRun.count.mockResolvedValueOnce(2).mockResolvedValueOnce(2);
    const res = await checkAiExecutionGuard({
      userId: "u1",
      projectId: "p1",
      taskType: "DESIGN",
    });
    expect(res.allowed).toBe(false);
    expect(res.statusCode).toBe(409);
  });

  it("rejects with 429 when sliding-window rate limit is exceeded", async () => {
    const now = new Date();
    prismaMock.taskRun.findMany.mockResolvedValueOnce(
      Array.from({ length: 15 }, () => ({ createdAt: now }))
    );
    const res = await checkAiExecutionGuard({
      userId: "u1",
      projectId: "p1",
      taskType: "DESIGN",
      now,
    });
    expect(res.allowed).toBe(false);
    expect(res.statusCode).toBe(429);
    expect(res.retryAfterSeconds).toBeGreaterThan(0);
  });
});

describe("Project Resource Cleanup", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("deletes blobs and Liveblocks room cleanly", async () => {
    delMock.mockResolvedValue(undefined);
    deleteRoomMock.mockResolvedValue(undefined);

    const report = await cleanupProjectResources({
      projectId: "proj-1",
      blobUrls: ["https://blob.test/c.json", "https://blob.test/s.md"],
      roomId: "proj-1",
    });

    expect(report.complete).toBe(true);
    expect(report.deletedBlobs).toBe(2);
    expect(report.deletedRoom).toBe(true);
    expect(report.failures).toHaveLength(0);
  });

  it("treats missing 404 resources as idempotent success", async () => {
    delMock.mockRejectedValueOnce({ status: 404, message: "Not found" });
    deleteRoomMock.mockRejectedValueOnce({ status: 404, message: "Room not found" });

    const report = await cleanupProjectResources({
      projectId: "proj-1",
      blobUrls: ["https://blob.test/missing.json"],
      roomId: "proj-1",
    });

    expect(report.complete).toBe(true);
    expect(report.deletedBlobs).toBe(1);
    expect(report.deletedRoom).toBe(true);
  });

  it("persists partial failures into PendingResourceCleanup outbox", async () => {
    delMock.mockRejectedValueOnce(new Error("Blob network timeout"));
    deleteRoomMock.mockResolvedValueOnce(undefined);

    const report = await cleanupProjectResources({
      projectId: "proj-1",
      blobUrls: ["https://blob.test/fail.json"],
      roomId: "proj-1",
    });

    expect(report.complete).toBe(false);
    expect(report.failures).toHaveLength(1);
    expect(prismaMock.pendingResourceCleanup.createMany).toHaveBeenCalledTimes(1);
  });
});
