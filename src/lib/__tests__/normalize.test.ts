import { describe, it, expect } from "vitest";
import { normalizeAppData, normalizeWorkspace } from "@/lib/storage";
import { DEFAULT_ROLES, STAFF_ROLE_ID } from "@/lib/auth/permissions";

describe("normalizeAppData", () => {
  it("applies defaults, coerces types and removes duplicate ids", () => {
    const data = normalizeAppData({
      customers: [
        { id: "c1", name: "Ada" },
        { id: "c1", name: "Dup" },
      ],
      products: [{ id: "p1" }],
    });
    expect(data.customers.length).toBe(1);
    expect(data.customers[0].name).toBe("Ada");
    expect(data.products[0].name).toBe("Unnamed product");
    expect(data.products[0].stock).toBe(0);
    expect(data.settings.currency).toBe("LKR");
  });

  it("never throws on malformed input", () => {
    expect(() => normalizeAppData(null)).not.toThrow();
    expect(() => normalizeAppData("nope")).not.toThrow();
  });
});

describe("normalizeWorkspace", () => {
  const ws = (users: unknown[]) =>
    normalizeWorkspace({
      businesses: [{ id: "b1", name: "B" }],
      users,
      roles: DEFAULT_ROLES.map((r) => ({ ...r, permissions: [...r.permissions] })),
      workspaces: {},
    });

  it("resolves an unknown role reference to the safe Staff role", () => {
    const result = ws([{ id: "u1", username: "x", roleId: "role-ghost" }]);
    expect(result.users[0].roleId).toBe(STAFF_ROLE_ID);
  });

  it("preserves a legitimate owner role id", () => {
    const result = ws([{ id: "u1", username: "x", roleId: "role-owner" }]);
    expect(result.users[0].roleId).toBe("role-owner");
  });

  it("never defaults a user to owner on a missing roleId", () => {
    const result = ws([{ id: "u1", username: "x" }]);
    expect(result.users[0].roleId).toBe(STAFF_ROLE_ID);
  });
});
