export type Role = "ADMIN" | "EDITOR" | "CONSULTANT";
export const ROLES: Role[] = ["ADMIN", "EDITOR", "CONSULTANT"];

// What each role may do. Admin can do everything.
export const ACCESS = {
  content: ["ADMIN", "EDITOR"], // packages, blog
  enquiries: ["ADMIN", "CONSULTANT"], // inbox, replies, quotes
  assign: ["ADMIN"],
  activity: ["ADMIN"],
  erase: ["ADMIN"],
} as const satisfies Record<string, readonly Role[]>;

export type Capability = keyof typeof ACCESS;
export const can = (role: string, cap: Capability) => (ACCESS[cap] as readonly string[]).includes(role);
