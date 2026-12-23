import { eq } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import * as schema from "@getformkit/db/schema";
import { PLAN_LIMITS, type PlanId } from "@getformkit/shared";

type Db = DrizzleD1Database<typeof schema>;

export type Role = "owner" | "admin" | "editor" | "viewer";

const ROLE_RANK: Record<Role, number> = { viewer: 0, editor: 1, admin: 2, owner: 3 };

export function hasRole(actual: Role, required: Role): boolean {
  return ROLE_RANK[actual] >= ROLE_RANK[required];
}

/** Minimum role for a write to /v1/*. Reads are open to every member. */
export function requiredRoleForWrite(method: string, path: string): Role {
  if (path === "/v1/workspaces/switch") return "viewer";
  if (path.startsWith("/v1/team") || path.startsWith("/v1/api-keys") || path.startsWith("/v1/billing")) {
    return "admin";
  }
  if (method === "DELETE" && /^\/v1\/forms\/[^/]+\/?$/.test(path)) return "admin";
  return "editor";
}

export async function getPlanLimits(db: Db, workspaceId: string) {
  const ws = await db.query.workspaces.findFirst({ where: eq(schema.workspaces.id, workspaceId) });
  const planId = (ws?.plan && ws.plan in PLAN_LIMITS ? ws.plan : "free") as PlanId;
  return PLAN_LIMITS[planId];
}

export async function formLimitError(db: Db, workspaceId: string): Promise<string | null> {
  const limits = await getPlanLimits(db, workspaceId);
  const count = await db.$count(schema.forms, eq(schema.forms.workspaceId, workspaceId));
  return count >= limits.maxForms
    ? `The ${limits.name} plan includes ${limits.maxForms} forms. Upgrade to add more.`
    : null;
}

export async function webhookLimitError(db: Db, workspaceId: string): Promise<string | null> {
  const limits = await getPlanLimits(db, workspaceId);
  const count = await db.$count(
    schema.webhookEndpoints,
    eq(schema.webhookEndpoints.workspaceId, workspaceId)
  );
  return count >= limits.maxWebhooks
    ? `The ${limits.name} plan includes ${limits.maxWebhooks} webhook endpoint${limits.maxWebhooks === 1 ? "" : "s"}. Upgrade to add more.`
    : null;
}
