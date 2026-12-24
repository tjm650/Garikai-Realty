"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, Menu, ShieldCheck } from "lucide-react";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { resolveNavLocation } from "@/lib/navigation";

const ROLE_LABELS = {
  super_administrator: "Super Administrator",
  executive: "Executive Admin",
  customer_service: "Customer Service",
  operational: "Operational",
  finance: "Finance",
  marketing: "Marketing",
};

export default function Topbar({ onOpenMobileNav, role }) {
  const pathname = usePathname();
  const location = resolveNavLocation(pathname);
  const title = location?.label || "Garikai Realty Admin";
  const roleLabel = ROLE_LABELS[role] || role?.replaceAll("_", " ") || "Administrator";

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-border bg-background/95 px-4 backdrop-blur md:px-6 lg:px-8 print-hidden">
      <button
        type="button"
        onClick={onOpenMobileNav}
        className="rounded-md p-2 text-foreground hover:bg-accent lg:hidden"
        aria-label="Open navigation"
      >
        <Menu className="h-5 w-5" />
      </button>

      <div className="min-w-0 flex-1">
        <Breadcrumb className="hidden sm:block">
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link href="/dashboard">Admin</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            {location?.group && location.group !== location.label && (
              <>
                <BreadcrumbSeparator>
                  <ChevronRight className="h-3.5 w-3.5" />
                </BreadcrumbSeparator>
                <BreadcrumbItem>
                  <span className="text-muted-foreground">{location.group}</span>
                </BreadcrumbItem>
              </>
            )}
            <BreadcrumbSeparator>
              <ChevronRight className="h-3.5 w-3.5" />
            </BreadcrumbSeparator>
            <BreadcrumbItem>
              <BreadcrumbPage>{title}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        <h1 className="truncate font-heading text-[15px] font-semibold text-foreground sm:hidden">{title}</h1>
      </div>

      <div
        className="ml-auto inline-flex shrink-0 items-center gap-2 rounded-full border border-border bg-muted/50 px-3 py-1.5 text-xs font-medium text-foreground"
        aria-label={`Administrator role: ${roleLabel}`}
        title={`Administrator role: ${roleLabel}`}
      >
        <ShieldCheck className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
        <span>{roleLabel}</span>
      </div>
    </header>
  );
}
