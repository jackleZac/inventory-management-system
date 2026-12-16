export type SubscriptionInfo = {
  planId: string;
  plan: string;
  status: string;
  trialEndsAt: string | null;
  currentPeriodEnd: string | null;
};

export type TenantListItem = {
  id: string;
  name: string;
  slug: string;
  status: string;
  createdAt: string;
  userCount: number;
  itemCount: number;
  subscription: SubscriptionInfo | null;
};

export type TenantDetail = {
  tenant: { id: string; name: string; slug: string; status: string; createdAt: string };
  subscription: SubscriptionInfo | null;
  users: { id: string; username: string; email: string; role: string; isActive: boolean; createdAt: string }[];
  itemCount: number;
};

export type Plan = {
  id: string;
  code: string;
  name: string;
  monthlyPrice: number;
  maxUsers: number;
  maxItems: number;
  isActive: boolean;
  subscriptionCount: number;
  stripePriceId: string | null;
};

export type SubscriptionRow = {
  tenantId: string;
  tenantName: string;
  tenantStatus: string;
  plan: string;
  monthlyPrice: number;
  status: string;
  trialEndsAt: string | null;
  currentPeriodEnd: string | null;
};