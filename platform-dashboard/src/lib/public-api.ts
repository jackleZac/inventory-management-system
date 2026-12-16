import "server-only";

export type PublicPlan = {
  id: string;
  code: string;
  name: string;
  monthlyPrice: number;
  maxUsers: number;
  maxItems: number;
  trialDays: number;
};

export type SignupInput = {
  businessName: string;
  planId: string;
  ownerUsername: string;
  ownerEmail: string;
  ownerPassword: string;
};

function extractError(json: unknown): string | undefined {
  if (!json || typeof json !== "object") return undefined;
  const j = json as { message?: string; title?: string; errors?: Record<string, string[]> };
  if (j.message) return j.message;
  const first = j.errors ? Object.values(j.errors).flat()[0] : undefined;
  return first ?? j.title;
}

export async function getPublicPlans(): Promise<PublicPlan[] | null> {
  try {
    const res = await fetch(`${process.env.API_URL}/api/public/plans`, { cache: "no-store" });
    if (!res.ok) return null;
    return (await res.json()) as PublicPlan[];
  } catch {
    return null;
  }
}

export async function postSignup(
  input: SignupInput
): Promise<{ ok: true; checkoutUrl: string | null } | { ok: false; error: string }> {
  let res: Response;
  try {
    res = await fetch(`${process.env.API_URL}/api/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
      cache: "no-store",
    });
  } catch {
    return { ok: false, error: "Cannot reach the server. Please try again." };
  }

  if (res.status === 429) {
    return { ok: false, error: "Too many attempts. Please wait a minute and try again." };
  }

  const text = await res.text();
  let json: unknown = null;
  try { json = text ? JSON.parse(text) : null; } catch { /* non-JSON body */ }

  if (!res.ok) {
    return { ok: false, error: extractError(json) ?? `Signup failed (${res.status}).` };
  }

  const checkoutUrl = (json as { checkoutUrl?: string | null } | null)?.checkoutUrl ?? null;
  return { ok: true, checkoutUrl };
}

// "pending" also covers temporary errors, so the page keeps polling.
export async function fetchActivation(
  sessionId: string
): Promise<"active" | "pending" | "unknown"> {
  try {
    const res = await fetch(
      `${process.env.API_URL}/api/signup/status?session_id=${encodeURIComponent(sessionId)}`,
      { cache: "no-store" }
    );
    if (res.status === 404 || res.status === 400) return "unknown";
    if (!res.ok) return "pending";
    const json = (await res.json()) as { active?: boolean };
    return json.active ? "active" : "pending";
  } catch {
    return "pending";
  }
}