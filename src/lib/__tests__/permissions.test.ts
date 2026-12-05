import { describe, it, expect } from "vitest";
import type { User, WorkspaceRoot, Business } from "@/types";
import {
  DEFAULT_ROLES,
  OWNER_ROLE_ID,
  STAFF_ROLE_ID,
  hasPermission,
  accessibleBusinessIds,
  ownerCount,
} from "@/lib/auth/permissions";

const businesses: Business[] = [
  { id: "b1", name: "B1", createdAt: "" },
  { id: "b2", name: "B2", createdAt: "" },
];

const user = (over: Partial<User> = {}): User => ({
  id: "u1",
  username: "u",
  displayName: "U",
  passwordHash: "",
  roleId: STAFF_ROLE_ID,
  businessIds: ["b1"],
  active: true,
  createdAt: "",
  ...over,
});

const root = (users: User[]): WorkspaceRoot => ({
  version: 2,
  businesses,
  users,
  roles: DEFAULT_ROLES.map((r) => ({ ...r, permissions: [...r.permissions] })),
  workspaces: {},
});

describe("hasPermission", () => {
  it("grants an owner every permission", () => {
    const owner = user({ roleId: OWNER_ROLE_ID, businessIds: ["b1", "b2"] });
    expect(hasPermission(root([owner]), owner, "admin")).toBe(true);
    expect(hasPermission(root([owner]), owner, "write")).toBe(true);
  });

  it("limits a staff member to their role permissions", () => {
    const staff = user({ roleId: STAFF_ROLE_ID });
    expect(hasPermission(root([staff]), staff, "dashboard")).toBe(true);
    expect(hasPermission(root([staff]), staff, "admin")).toBe(false);
  });

  it("grants nothing to an inactive user", () => {
    const inactive = user({ active: false });
    expect(hasPermission(root([inactive]), inactive, "dashboard")).toBe(false);
  });
});

describe("accessibleBusinessIds", () => {
  it("returns all businesses for an owner", () => {
    const owner = user({ roleId: OWNER_ROLE_ID, businessIds: ["b1", "b2"] });
    expect(accessibleBusinessIds(root([owner]), owner).sort()).toEqual(["b1", "b2"]);
  });

  it("returns only assigned businesses for staff", () => {
    const staff = user({ roleId: STAFF_ROLE_ID, businessIds: ["b2"] });
    expect(accessibleBusinessIds(root([staff]), staff)).toEqual(["b2"]);
  });
});

describe("ownerCount", () => {
  it("counts only active owners", () => {
    const users = [
      user({ id: "o1", roleId: OWNER_ROLE_ID, active: true }),
      user({ id: "o2", roleId: OWNER_ROLE_ID, active: false }),
      user({ id: "s1", roleId: STAFF_ROLE_ID, active: true }),
    ];
    expect(ownerCount(root(users))).toBe(1);
  });
});
