import { Link, useRouterState } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { BookOpen, Gauge, ListChecks, LogOut, Share2, Users } from "lucide-react";
import ThemeSwitcher from "@/components/theme/ThemeSwitcher";
import { useTheme } from "@/components/theme/ThemeProvider";
import { useAuth } from "@/lib/AuthContext";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/", label: "Overview", icon: Gauge },
  { to: "/games", label: "Games", icon: ListChecks },
  { to: "/players", label: "Players", icon: Users },
  { to: "/network", label: "Network", icon: Share2 },
  { to: "/methodology", label: "Method", icon: BookOpen },
];

function BackgroundTexture({ kind }) {
  if (!kind || kind === "flat") return null;
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none fixed inset-0 z-0",
        kind === "grid" ? "bg-grid-field" : "bg-vignette"
      )}
    />
  );
}

export default function AppShell({ children }) {
  const { user, logout } = useAuth();
  const { theme } = useTheme();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const active = (to) => (to === "/" ? pathname === "/" : pathname.startsWith(to));

  return (
    <div className="relative min-h-screen bg-signal-base text-signal-ink">
      <BackgroundTexture kind={theme.background} />

      <header className="fixed inset-x-0 top-0 z-40 border-b border-signal-line bg-signal-base/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[120rem] items-center gap-4 px-4 sm:px-6 lg:gap-8 lg:px-12">
          <Link to="/" className="flex shrink-0 items-baseline gap-1">
            <span className="font-display text-[0.82rem] font-semibold uppercase tracking-[0.12em] text-signal-ink">
              Anti-Cheat
            </span>
            <span className="font-mono text-[0.82rem] font-semibold text-signal-engine">.</span>
            <span className="font-mono text-[0.72rem] font-medium uppercase tracking-[0.16em] text-signal-ink">
              Detection
            </span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {NAV.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "relative px-3 py-2 font-mono text-[0.66rem] uppercase tracking-[0.14em] transition-colors",
                  active(item.to) ? "text-signal-ink" : "text-signal-label hover:text-signal-ink"
                )}
              >
                {item.label}
                {active(item.to) ? (
                  <motion.span
                    layoutId="nav-underline"
                    className="absolute inset-x-2 -bottom-[17px] h-[2px] bg-signal-engine"
                  />
                ) : null}
              </Link>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <span className="hidden items-center gap-2 border border-signal-line px-2.5 py-1.5 font-mono text-[0.56rem] uppercase tracking-[0.14em] text-signal-label md:inline-flex">
              <span className="h-1.5 w-1.5 animate-dot rounded-full bg-signal-engine" />
              Local only
            </span>
            <ThemeSwitcher />
            <span className="hidden max-w-[150px] truncate font-mono text-[0.62rem] text-signal-label xl:inline">
              {user?.full_name || user?.email || ""}
            </span>
            <button
              type="button"
              onClick={() => logout()}
              className="flex h-9 w-9 items-center justify-center border border-signal-line text-signal-label transition-colors hover:border-signal-engine hover:text-signal-engine"
              aria-label="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-[120rem] px-4 pb-24 pt-24 sm:px-6 md:pb-10 lg:px-12 lg:pb-16">
        {children}
      </main>

      <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-signal-line bg-signal-base/95 backdrop-blur md:hidden">
        <div className="grid grid-cols-5">
          {NAV.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "flex min-h-[56px] flex-col items-center justify-center gap-1 font-mono text-[0.55rem] uppercase tracking-[0.1em] transition-colors",
                  active(item.to) ? "text-signal-engine" : "text-signal-label"
                )}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}