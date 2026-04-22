export type RoleInput = unknown;

function normalizeRoleValue(v: unknown): string | null {
  if (v == null) return null;
  const s = String(v).trim();
  return s ? s : null;
}

/**
 * Normalize all known role shapes into a string[].
 * Supports:
 * - user.role: string
 * - user.role: string[]
 * - user.roles: Array<{ role: string } | string>
 */
export function getUserRoles(user: any): string[] {
  const roles: string[] = [];

  if (!user) return roles;

  // case 1: user.roles is [{ role: "SUPER_ADMIN" }, ...] or ["SUPER_ADMIN", ...]
  if (Array.isArray(user.roles)) {
    for (const r of user.roles) {
      const val =
        typeof r === 'object' && r !== null && 'role' in r
          ? (r as any).role
          : r;
      const norm = normalizeRoleValue(val);
      if (norm) roles.push(norm);
    }
  }

  // case 2: user.role is string[]
  if (Array.isArray(user.role)) {
    for (const r of user.role) {
      const norm = normalizeRoleValue(r);
      if (norm) roles.push(norm);
    }
  }

  // case 3: user.role is string
  if (typeof user.role === 'string') {
    const norm = normalizeRoleValue(user.role);
    if (norm) roles.push(norm);
  }

  // de-dupe
  return Array.from(new Set(roles));
}

export function hasRole(user: any, role: string): boolean {
  return getUserRoles(user).includes(role);
}

export function getRoleLabel(user: any): string {
  const roles = getUserRoles(user);

  return (
    roles.map((r) => r.toLowerCase().replaceAll('_', ' ')).join(', ') || '—'
  );
}
