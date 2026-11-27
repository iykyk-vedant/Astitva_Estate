export const roles = ["issuer", "verifier", "investor", "admin"] as const;
export type Role = (typeof roles)[number];
export function isRole(value: string): value is Role { return roles.includes(value as Role); }
export const roleHome: Record<Role, string> = {
  issuer: "/dashboard/issuer", verifier: "/dashboard/verifier",
  investor: "/dashboard/investor", admin: "/dashboard/admin",
};
