import {
  LayoutDashboard,
  Users,
  Building2,
  CreditCard,
  Megaphone,
  Receipt,
  Handshake,
  ShieldCheck,
} from "lucide-react";

/**
 * Administration navigation is visible only to `executive` and `super_administrator` profile roles.
 */
export const NAV_GROUPS = [
  {
    key: "dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    to: "/dashboard",
    items: [],
  },
  {
    key: "providers",
    label: "Provider Management",
    icon: Users,
    to: "/providers",
    items: [
      { label: "All Providers", to: "/providers" },
      { label: "Add Provider", to: "/providers/new" },
    ],
  },
  {
    key: "properties",
    label: "Property Management",
    icon: Building2,
    to: "/properties",
    items: [
      { label: "All Properties", to: "/properties" },
      { label: "Add Property", to: "/properties/new" },
    ],
  },
  {
    key: "membership",
    label: "Membership",
    icon: CreditCard,
    to: "/membership/packages",
    items: [
      { label: "Membership Packages", to: "/membership/packages" },
      { label: "Membership Records", to: "/membership/records" },
    ],
  },
  {
    key: "marketing",
    label: "Marketing",
    icon: Megaphone,
    to: "/marketing/requests",
    items: [
      { label: "Marketing Requests", to: "/marketing/requests" },
      { label: "Premium Marketing Membership Packages", to: "/marketing/packages" },
      { label: "Active Campaigns", to: "/marketing/campaigns" },
      { label: "Campaign History", to: "/marketing/history" },
      { label: "Property Performance Reports", to: "/marketing/reports" },
    ],
  },
  {
    key: "transactions",
    label: "Transactions",
    icon: Receipt,
    to: "/transactions",
    items: [{ label: "All Transactions", to: "/transactions" }],
  },
  {
    key: "partnerships",
    allowedRoles: ["executive", "customer_service", "operational"],
    label: "Business Partnerships",
    icon: Handshake,
    to: "/partnerships",
    items: [
      { label: "Partnership Requests", to: "/partnerships/requests" },
      { label: "Partnership Records", to: "/partnerships" },
      { label: "Partnership Participants", to: "/partnerships/participants" },
    ],
  },
  {
    key: "administration",
    label: "Administration",
    icon: ShieldCheck,
    to: "/administration/accounts",
    allowedRoles: ["executive", "super_administrator"],
    items: [
      { label: "Admin Accounts", to: "/administration/accounts" },
      { label: "Admin Activity / Audit Records", to: "/administration/activity" },
    ],
  },
];

/** Visible navigation for the signed-in administrator's role. */
export function navGroupsForRole(role) {
  return NAV_GROUPS.filter((group) => !group.allowedRoles || group.allowedRoles.includes(role));
}

/** Longest matching navigation entry, used by the top bar for title and breadcrumbs. */
export function resolveNavLocation(pathname) {
  let best = null;
  for (const group of NAV_GROUPS) {
    const candidates = [{ label: group.label, to: group.to, group: group.label }];
    for (const item of group.items) candidates.push({ label: item.label, to: item.to, group: group.label });
    for (const candidate of candidates) {
      const exact = pathname === candidate.to;
      const nested = candidate.to !== "/" && pathname.startsWith(candidate.to + "/");
      if (!exact && !nested) continue;
      if (!best || candidate.to.length > best.to.length) best = candidate;
    }
  }
  return best;
}