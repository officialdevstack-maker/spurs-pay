import "server-only";

const BASE = (process.env.NODE_ACCOUNTS_API_URL ?? "http://127.0.0.1:8080").replace(/\/$/, "");
const SECRET = process.env.NODE_ACCOUNTS_INTERNAL_SECRET?.trim() ?? "";

/**
 * Fetch a user's admin-verified identity details over the internal secret channel.
 */
export async function getUserKyc(userId: string): Promise<{
  bvn: string;
  fullName: string;
  phone: string;
} | null> {
  if (!SECRET) throw new Error("NODE_ACCOUNTS_INTERNAL_SECRET is not configured.");

  const res = await fetch(
    `${BASE}/api/internal/users/${encodeURIComponent(userId)}/bvn`,
    {
      headers: { Accept: "application/json", "x-internal-secret": SECRET },
      signal: AbortSignal.timeout(4000),
      cache: "no-store",
    },
  );
  if (!res.ok) {
    throw new Error(`Could not check BVN verification with Accounts (HTTP ${res.status}).`);
  }

  const body = await res.json().catch(() => null);
  const data = body?.data;
  if (data?.bvn == null) return null;
  if (
    typeof data.bvn !== "string" ||
    typeof data.fullName !== "string" ||
    typeof data.phone !== "string"
  ) {
    throw new Error("Accounts returned incomplete verified identity details.");
  }
  return { bvn: data.bvn, fullName: data.fullName, phone: data.phone };
}
