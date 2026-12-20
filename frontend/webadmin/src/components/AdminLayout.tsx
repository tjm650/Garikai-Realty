import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { visibleNavigation, type AdminRole } from "@/config/navigation";

type Admin = {
  id: string;
  first_name: string;
  surname: string;
  email: string;
  role: AdminRole;
  is_active: boolean;
};

type LoadState = "loading" | "denied" | "ready" | "error";

function withTimeout<T>(promise: Promise<T>, milliseconds: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timeout = window.setTimeout(
      () => reject(new Error("The Base44 request timed out.")),
      milliseconds,
    );
    promise.then(
      (value) => {
        window.clearTimeout(timeout);
        resolve(value);
      },
      (error) => {
        window.clearTimeout(timeout);
        reject(error);
      },
    );
  });
}

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const [admin, setAdmin] = useState<Admin | null>(null);
  const [state, setState] = useState<LoadState>("loading");
  const [drawer, setDrawer] = useState(false);

  useEffect(() => {
    let alive = true;

    const loadAdmin = async () => {
      try {
        const authenticated = await withTimeout(
          base44.auth.isAuthenticated(),
          10000,
        );

        if (!authenticated) {
          base44.auth.redirectToLogin(window.location.href);
          return;
        }

        const user = await withTimeout(base44.auth.me(), 10000);
        if (!user?.email) {
          throw new Error("Base44 did not return an authenticated user email.");
        }

        const result = await withTimeout(
          base44.entities.AdminAccount.filter(
            { email: user.email },
            { limit: 1 },
          ),
          10000,
        );

        const records = Array.isArray(result)
          ? result
          : (result as { items?: Admin[]; data?: Admin[] })?.items ??
            (result as { data?: Admin[] })?.data ??
            [];
        const match = records[0];

        if (!alive) return;

        if (!match || !match.is_active) {
          setState("denied");
          return;
        }

        setAdmin(match);
        setState("ready");
      } catch (error) {
        console.error("Garikai admin authentication failed:", error);
        if (alive) setState("error");
      }
    };

    void loadAdmin();
    return () => {
      alive = false;
    };
  }, []);

  if (state === "loading") {
    return (
      <main className="center-state">
        <div className="loading-mark">G</div>
        <p>Checking your Garikai admin access…</p>
      </main>
    );
  }

  if (state === "denied") {
    return (
      <main className="center-state">
        <section className="notice">
          <div className="brand-mark">G</div>
          <h1>Access denied</h1>
          <p>
            This signed-in account does not have an active Garikai Realty
            AdminAccount. Contact an executive administrator if you need access.
          </p>
          <button onClick={() => base44.auth.logout()}>Sign out</button>
        </section>
      </main>
    );
  }

  if (state === "error") {
    return (
      <main className="center-state">
        <section className="notice">
          <h1>We couldn’t verify your admin access</h1>
          <p>
            The connection to Base44 did not complete. Check your connection,
            then try again. If you are not signed in, continue to Base44 login.
          </p>
          <button onClick={() => window.location.reload()}>Try again</button>{" "}
          <button onClick={() => base44.auth.redirectToLogin(window.location.href)}>
            Sign in with Base44
          </button>
        </section>
      </main>
    );
  }

  return (
    <div className="admin-frame">
      <aside className={`sidebar ${drawer ? "sidebar-open" : ""}`}>
        <a className="sidebar-brand" href="/">
          <span className="brand-mark">G</span>
          <span>
            <strong>Garikai Realty</strong>
            <small>ADMIN CONSOLE</small>
          </span>
        </a>
        <nav aria-label="Main navigation">
          {visibleNavigation(admin!.role).map((group) => (
            <section className="nav-group" key={group.label}>
              <p>{group.label}</p>
              {group.items.map((item) => (
                <a href={item.href} key={item.href} onClick={() => setDrawer(false)}>
                  {item.label}
                </a>
              ))}
            </section>
          ))}
        </nav>
        <div className="sidebar-footer">
          <span className="avatar">
            {admin!.first_name[0]}
            {admin!.surname[0]}
          </span>
          <div>
            <strong>
              {admin!.first_name} {admin!.surname}
            </strong>
            <small>{admin!.role.replaceAll("_", " ")}</small>
          </div>
          <button
            className="icon-button"
            title="Sign out"
            onClick={() => base44.auth.logout()}
          >
            ↗
          </button>
        </div>
      </aside>
      {drawer && (
        <button
          className="drawer-scrim"
          aria-label="Close navigation"
          onClick={() => setDrawer(false)}
        />
      )}
      <div className="main-column">
        <header className="mobile-topbar">
          <button
            className="icon-button"
            onClick={() => setDrawer(true)}
            aria-label="Open navigation"
          >
            ☰
          </button>
          <strong>Garikai Realty</strong>
          <span>ADMIN</span>
        </header>
        <main className="page-content">{children}</main>
      </div>
    </div>
  );
}
