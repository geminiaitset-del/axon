"use client";

export type UserRole = "admin" | "worker" | "qc";

export type RoleSession = {
  role: UserRole;
  name: string;
  signedInAt: number;
};

const SESSION_KEY = "axon369:role-session";

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: "Factory Owner / Admin",
  worker: "Worker",
  qc: "Quality Control Officer",
};

export function loadRoleSession(): RoleSession | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as Partial<RoleSession>;
    if (parsed.role !== "admin" && parsed.role !== "worker" && parsed.role !== "qc") return null;

    return {
      role: parsed.role,
      name: String(parsed.name || ROLE_LABELS[parsed.role]),
      signedInAt: Number(parsed.signedInAt || Date.now()),
    };
  } catch {
    return null;
  }
}

export function saveRoleSession(session: RoleSession): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function clearRoleSession(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(SESSION_KEY);
}
