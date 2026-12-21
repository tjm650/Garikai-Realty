"use client";

import { useState } from "react";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import Sidebar from "@/components/layout/Sidebar";
import Topbar from "@/components/layout/Topbar";
import { cn } from "@/lib/utils";

export default function AdminShell({ children, role, adminName }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      <aside
        className={cn(
          "print-hidden fixed inset-y-0 left-0 z-30 hidden border-r border-sidebar-border lg:block",
          collapsed ? "w-[76px]" : "w-64"
        )}
      >
        <Sidebar
          collapsed={collapsed}
          onToggle={() => setCollapsed((v) => !v)}
          role={role}
          adminName={adminName}
        />
      </aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-[280px] p-0">
          <Sidebar
            collapsed={false}
            onToggle={() => setMobileOpen(false)}
            role={role}
            adminName={adminName}
          />
        </SheetContent>
      </Sheet>

      <div className={cn("flex min-h-screen flex-col transition-[padding]", collapsed ? "lg:pl-[76px]" : "lg:pl-64")}>
        <Topbar
          onOpenMobileNav={() => setMobileOpen(true)}
          role={role}
          adminName={adminName}
        />
        <div className="border-b border-warning/20 bg-warning/5 px-4 py-2 text-center text-xs text-warning md:px-6 lg:px-8 print-hidden">
          Preview mode: changes are stored only in this browser.
        </div>
        <main className="flex-1 px-4 py-6 md:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}