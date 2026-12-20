import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";

export const Route = createFileRoute("/")({ component: DashboardRoute });
type AdminAccount = { id: string; first_name: string; surname: string; email: string; role: string; is_active: boolean };

function DashboardRoute() {
  const [admin, setAdmin] = useState<AdminAccount | null>(null);
  const [state, setState] = useState<"loading" | "denied" | "ready" | "error">("loading");
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const user = await base44.auth.me();
        const result = await base44.entities.AdminAccount.filter({ email: user.email }, { limit: 1 });
        const match = result.items?.[0] as AdminAccount | undefined;
        if (!alive) return;
        if (!match || !match.is_active) { setState("denied"); return; }
        setAdmin(match); setState("ready");
      } catch {
        if (!alive) return;
        const authenticated = await base44.auth.isAuthenticated().catch(() => false);
        if (!authenticated) base44.auth.redirectToLogin(window.location.href);
        else setState("error");
      }
    })();
    return () => { alive = false; };
  }, []);
  if (state === "loading") return <main className="center-state">Loading your admin workspace…</main>;
  if (state === "denied") return <main className="center-state"><section className="notice"><h1>Access denied</h1><p>This account is not authorised to access the Garikai Realty Admin Console.</p><button onClick={() => base44.auth.logout()}>Sign out</button></section></main>;
  if (state === "error") return <main className="center-state"><section className="notice"><h1>Unable to load your account</h1><p>Please try again. If the problem continues, contact an executive administrator.</p><button onClick={() => location.reload()}>Retry</button></section></main>;
  return <main className="dashboard"><header className="topbar"><div className="brand-mark">G</div><div><strong>Garikai Realty</strong><span>ADMIN CONSOLE</span></div><div className="topbar-user">{admin?.first_name} {admin?.surname}<small>{admin?.role.replaceAll("_", " ")}</small></div></header><section className="welcome"><p className="eyebrow">OVERVIEW</p><h1>Administration dashboard</h1><p>Welcome back, {admin?.first_name}.</p></section><section className="setup-state"><h2>Workspace connection</h2><p>Your Base44 session and AdminAccount access have been checked. Live dashboard figures will load when the authorised server-side data services are connected.</p><span className="status-pill">Base44 session verified</span></section></main>;
}
