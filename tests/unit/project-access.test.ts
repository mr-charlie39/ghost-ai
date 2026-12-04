import { describe, expect, it, vi } from "vitest";

vi.mock("@clerk/nextjs/server", () => ({
  auth: vi.fn(),
  currentUser: vi.fn(),
  clerkClient: vi.fn(),
}));

const findUniqueMock = vi.fn();

vi.mock("@/lib/prisma", () => ({
  prisma: {
    project: {
      findUnique: (...args: unknown[]) => findUniqueMock(...args),
    },
  },
}));

import {
  canEditRole,
  canManageRole,
  checkProjectAccess,
  resolveProjectRole,
} from "@/lib/project-access";

describe("Project Access & RBAC", () => {
  it("resolves OWNER, EDITOR, VIEWER, and null roles accurately", () => {
    const collaborators = [
      { email: "editor@example.com", role: "EDITOR" as const },
      { email: "viewer@example.com", role: "VIEWER" as const },
    ];

    expect(resolveProjectRole("owner-1", collaborators, "owner-1", [])).toBe(
      "OWNER"
    );
    expect(
      resolveProjectRole("owner-1", collaborators, "user-2", [
        "EDITOR@example.com",
      ])
    ).toBe("EDITOR");
    expect(
      resolveProjectRole("owner-1", collaborators, "user-3", [
        "viewer@example.com",
      ])
    ).toBe("VIEWER");
    expect(
      resolveProjectRole("owner-1", collaborators, "stranger", [
        "stranger@example.com",
      ])
    ).toBeNull();
  });

  it("enforces edit and manage permissions per role", () => {
    expect(canEditRole("OWNER")).toBe(true);
    expect(canEditRole("EDITOR")).toBe(true);
    expect(canEditRole("VIEWER")).toBe(false);
    expect(canEditRole(null)).toBe(false);

    expect(canManageRole("OWNER")).toBe(true);
    expect(canManageRole("EDITOR")).toBe(false);
    expect(canManageRole("VIEWER")).toBe(false);
  });

  it("checkProjectAccess returns full RBAC metadata for viewer vs owner", async () => {
    findUniqueMock.mockResolvedValueOnce({
      id: "proj-1",
      ownerId: "owner-1",
      name: "Test",
      collaborators: [{ email: "v@test.com", role: "VIEWER" }],
    });

    const viewerAccess = await checkProjectAccess("proj-1", "u-2", [
      "v@test.com",
    ]);
    expect(viewerAccess.hasAccess).toBe(true);
    expect(viewerAccess.isOwner).toBe(false);
    expect(viewerAccess.role).toBe("VIEWER");
    expect(viewerAccess.canEdit).toBe(false);
    expect(viewerAccess.canManageCollaborators).toBe(false);

    findUniqueMock.mockResolvedValueOnce(null);
    const missing = await checkProjectAccess("missing", "owner-1", []);
    expect(missing.hasAccess).toBe(false);
    expect(missing.project).toBeNull();
  });
});
