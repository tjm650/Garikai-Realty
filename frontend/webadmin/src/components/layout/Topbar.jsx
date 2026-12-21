"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronRight, LogOut, Menu } from "lucide-react";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { resolveNavLocation } from "@/lib/navigation";

export default function Topbar({ onOpenMobileNav, role, adminName, onSignOut }) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);
  const location = resolveNavLocation(pathname);
  const title = location?.label || "Garikai Realty Admin";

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

      <div className="flex items-center gap-3">
        <div className="hidden text-right leading-tight md:block">
          <p className="text-[13px] font-medium text-foreground">{adminName || "Administrator"}</p>
          <p className="text-[11px] capitalize text-muted-foreground">
            {role ? role.replace(/_/g, " ") : "Admin team"}
          </p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={handleSignOut} disabled={signingOut}>
          <LogOut className="mr-2 h-4 w-4" />
          {signingOut ? "Signing out..." : "Sign out"}
        </Button>
      </div>
    </header>
  );
}
