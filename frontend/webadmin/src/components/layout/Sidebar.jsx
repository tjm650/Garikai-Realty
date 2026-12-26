import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, LogOut, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { navGroupsForRole } from "@/lib/navigation";
import { cn } from "@/lib/utils";

function isItemActive(pathname, to) {
  if (to === "/") return pathname === "/";
  return pathname === to || pathname.startsWith(to + "/");
}

function groupIsActive(pathname, group) {
  if (group.to === "/") return pathname === "/";
  return pathname === group.to || pathname.startsWith(group.to + "/");
}

export function Brand({ collapsed }) {
  return (
    <Link href="/dashboard" className="flex items-center gap-3 px-4 py-5">
      <Image
        src="/garikai_thumbnail4.png"
        alt="Garikai Realty"
        width={44}
        height={44}
        priority
        className="h-9 w-9 shrink-0 rounded-full border-2 border-primary/40 object-cover shadow-sm"
      />
      {!collapsed && (
        <span className="leading-tight">
          <span className="block font-heading text-[15px] font-bold tracking-tight text-foreground">
            Garikai Realty
          </span>
          <span className="block text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            Admin Console
          </span>
        </span>
      )}
    </Link>
  );
}

export default function Sidebar({ collapsed, onToggle, role, adminName, onSignOut }) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);
  const groups = navGroupsForRole(role);
  const [expanded, setExpanded] = useState(() => {
    const active = groups.find((g) => groupIsActive(pathname, g));
    return active ? { [active.key]: true } : {};
  });

  const toggleGroup = (key) =>
    setExpanded((prev) => ({ ...prev, [key]: !prev[key] }));

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await onSignOut?.();
    } finally {
      router.replace("/signin");
      router.refresh();
    }
  };

  return (
    <div className="flex h-full flex-col bg-sidebar">
      <div className="flex items-center justify-between border-b border-sidebar-border pr-2">
        <Brand collapsed={collapsed} />
        <button
          type="button"
          onClick={onToggle}
          className="hidden rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground lg:block"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-2 py-4">
        <ul className="space-y-1">
          {groups.map((group) => {
            const active = groupIsActive(pathname, group);
            const hasItems = group.items.length > 0;
            const isOpen = collapsed ? false : expanded[group.key] || (hasItems && active);
            const Icon = group.icon;

            if (!hasItems) {
              return (
                <li key={group.key}>
                  <Link
                    href={group.to}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                      active
                        ? "bg-primary/10 text-primary"
                        : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-foreground",
                      collapsed && "justify-center px-0"
                    )}
                    title={collapsed ? group.label : undefined}
                  >
                    <Icon className="h-[18px] w-[18px] shrink-0" />
                    {!collapsed && <span className="truncate">{group.label}</span>}
                  </Link>
                </li>
              );
            }

            return (
              <li key={group.key}>
                <button
                  type="button"
                  onClick={() => (collapsed ? undefined : toggleGroup(group.key))}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    active
                      ? "text-primary"
                      : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-foreground",
                    collapsed && "justify-center px-0"
                  )}
                  title={collapsed ? group.label : undefined}
                >
                  <Icon className="h-[18px] w-[18px] shrink-0" />
                  {!collapsed && (
                    <>
                      <span className="flex-1 truncate text-left">{group.label}</span>
                      <ChevronDown
                        className={cn("h-3.5 w-3.5 transition-transform", isOpen && "rotate-180")}
                      />
                    </>
                  )}
                </button>
                {!collapsed && isOpen && (
                  <ul className="mb-1 mt-1 space-y-0.5 border-l border-sidebar-border pl-3 ml-[22px]">
                    {group.items.map((item) => (
                      <li key={item.to}>
                        <Link
                          href={item.to}
                          className={cn(
                            "block rounded-md px-3 py-1.5 text-[13px] transition-colors",
                            isItemActive(pathname, item.to)
                              ? "bg-primary/10 font-medium text-primary"
                              : "text-muted-foreground hover:bg-sidebar-accent hover:text-foreground"
                          )}
                        >
                          {item.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-t border-sidebar-border p-3">
        <div className={cn("flex items-center gap-2", collapsed && "justify-center")}>
          <span
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-navy text-[11px] font-semibold uppercase text-white"
            aria-hidden="true"
          >
            {(adminName || "LP").slice(0, 2)}
          </span>
          {!collapsed && (
            <p className="min-w-0 flex-1 truncate text-[13px] font-medium leading-tight text-foreground">
              {adminName || "Administrator"}
            </p>
          )}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={handleSignOut}
            disabled={signingOut}
            className="shrink-0 text-muted-foreground hover:text-foreground"
            title={signingOut ? "Signing out..." : "Sign out"}
            aria-label={signingOut ? "Signing out" : "Sign out"}
          >
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
