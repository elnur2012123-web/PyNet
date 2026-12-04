"use client";
import { LanguageSwitcher } from "@/components/i18n/LanguageSwitcher";
import { useT } from "@/components/i18n/LocaleProvider";
import { T } from "@/components/i18n/T";
import { Tp } from "@/components/i18n/Tp";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Activity, AlertTriangle, Lightbulb, Award, BarChart3, CalendarDays, ListOrdered, Swords, ShieldCheck, BookOpen, Bot, Code2, Crown, Flame, LayoutDashboard, ListChecks, Menu, MessageCircle, Play, Settings, Trophy, Users, X, Zap,
} from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { ThemeToggle } from "./ThemeToggle";
import { GlobalSearch } from "./GlobalSearch";
import { UserMenu } from "./UserMenu";
import { UpdatesBell } from "@/components/updates/UpdatesBell";
import { MessagesButton } from "@/components/messages/MessagesButton";
import { useProgress } from "@/components/providers/ProgressProvider";
import { FloatingTutor } from "@/components/tutor/FloatingTutor";
import { SiteBanner } from "@/components/announcements/SiteBanner";
import { formatXp } from "@/lib/xp";
import { getBrowserSupabase } from "@/lib/supabase/client";

const NAV_GROUPS = [
  { label: null, items: [{ href: "/dashboard", label: "Home", icon: LayoutDashboard }] },
  {
    label: "Learn",
    items: [
      { href: "/learn", label: "Course", icon: BookOpen },
      { href: "/practice", label: "Practice", icon: Code2 },
      { href: "/quizzes", label: "Quizzes", icon: ListChecks },
    ],
  },
  {
    label: "Compete",
    items: [
      { href: "/problemset", label: "Problemset", icon: ListOrdered },
      { href: "/contests", label: "Contests", icon: Swords },
      { href: "/rating", label: "Rating", icon: BarChart3 },
      { href: "/submissions", label: "Status", icon: Activity },
      { href: "/calendar", label: "Calendar", icon: CalendarDays },
    ],
  },
  {
    label: "Tools",
    items: [
      { href: "/playground", label: "Playground", icon: Play },
      { href: "/tutor", label: "PyBuddy", icon: Bot },
      { href: "/errors", label: "Error guide", icon: AlertTriangle },
    ],
  },
  {
    label: "Community",
    items: [
      { href: "/leaderboard", label: "Leaderboard", icon: Trophy },
      { href: "/achievements", label: "Achievements", icon: Award },
      { href: "/messages", label: "Messages", icon: MessageCircle },
      { href: "/friends", label: "Friends", icon: Users },
    ],
  },
];

/** True when the signed-in user's role has at least one staff permission. */
function useHasAdmin() {
  const p = useProgress();
  const role = p.profile?.role;
  const [has, setHas] = useState(false);
  useEffect(() => {
    if (!role || role === "user") { setHas(false); return; }
    const sb = getBrowserSupabase();
    sb?.rpc("my_moderation").then(({ data }) => {
      const row = Array.isArray(data) ? data[0] : data;
      setHas(Boolean(row?.permissions?.length) && !row?.banned);
    });
  }, [role]);
  return has;
}

const UPSELL_KEY = "pynest-hide-upsell";
/** The "Try Pro / Try Max" card can be closed. It stays closed until the plan changes. */
function useHiddenUpsell(plan: string): [boolean, () => void] {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    try { setHidden(localStorage.getItem(UPSELL_KEY) === plan); } catch { setHidden(false); }
    const sync = (e: StorageEvent) => { if (e.key === UPSELL_KEY) setHidden(e.newValue === plan); };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [plan]);
  const hide = () => {
    setHidden(true);
    try { localStorage.setItem(UPSELL_KEY, plan); } catch { /* private mode: hidden for this visit only */ }
  };
  return [hidden, hide];
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const tx = useT();
  const path = usePathname();
  const p = useProgress();
  const hasAdmin = useHasAdmin();
  const [upsellHidden, hideUpsell] = useHiddenUpsell(p.plan);
  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center px-5"><Logo href="/" /></div>
      <nav className="thin-scroll flex-1 overflow-y-auto px-3" aria-label={tx("Main")}>
        {NAV_GROUPS.map((g) => (
          <div key={g.label ?? "top"} className={g.label ? "mt-5" : ""}>
            {g.label && <p className="mb-1 px-3 text-xs font-medium text-muted/80"><T k={g.label} /></p>}
            <div className="space-y-0.5">
              {g.items.map((n) => {
                const active = path === n.href || path.startsWith(n.href + "/");
                return (
                  <Link key={n.href} href={n.href} onClick={onNavigate} aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition ${active ? "bg-accent/10 font-medium text-accent" : "text-muted hover:bg-elevated hover:text-fg"}`}>
                    <n.icon className="h-[18px] w-[18px]" /> <T k={n.label} />
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
      <div className="space-y-2 p-3">
        {p.plan !== "MAX" && !upsellHidden && (
          <div className="relative">
            <Link href="/pricing" onClick={onNavigate} className="block rounded-2xl border border-border p-3.5 pr-9 hover:bg-elevated">
              <p className="flex items-center gap-1.5 text-sm font-semibold"><Crown className="h-4 w-4 text-accent2" /> {p.plan === "FREE" ? tx("Try Pro") : tx("Try Max")}</p>
              <p className="mt-0.5 text-xs text-muted">{p.plan === "FREE" ? tx("Hard challenges, more projects — $1/month.") : tx("Code reviews and every project.")}</p>
            </Link>
            <button type="button" onClick={hideUpsell} aria-label={tx("Close")} title={tx("Close")}
              className="absolute right-2 top-2 rounded-lg p-1 text-muted hover:bg-elevated hover:text-fg">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}
        {hasAdmin && (
          <Link href="/admin" onClick={onNavigate} className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm ${path.startsWith("/admin") ? "bg-danger/10 font-medium text-danger" : "text-muted hover:bg-elevated hover:text-fg"}`}>
            <ShieldCheck className="h-[18px] w-[18px]" /> <T k="Admin panel" /></Link>
        )}
        <Link href="/suggest" onClick={onNavigate} className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm ${path.startsWith("/suggest") ? "bg-accent/10 font-medium text-accent" : "text-muted hover:bg-elevated hover:text-fg"}`}>
          <Lightbulb className="h-[18px] w-[18px]" /> <T k="Suggestions" />
        </Link>
        <Link href="/settings" onClick={onNavigate} className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-muted hover:bg-elevated hover:text-fg">
          <Settings className="h-[18px] w-[18px]" /> <T k="Settings" /></Link>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const tx = useT();
  const [open, setOpen] = useState(false);
  const p = useProgress();
  const path = usePathname();
  useEffect(() => { setOpen(false); }, [path]);

  return (
    <div className="min-h-screen lg:pl-64">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-border bg-surface lg:block"><SidebarContent /></aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 animate-fade-up border-r border-border bg-surface">
            <button onClick={() => setOpen(false)} className="btn-ghost btn-sm absolute right-3 top-4" aria-label={tx("Close menu")}><X className="h-4 w-4" /></button>
            <SidebarContent onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}
      <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-bg/80 px-4 backdrop-blur-md sm:px-6">
        <button onClick={() => setOpen(true)} className="btn-ghost btn-sm h-9 w-9 !p-0 lg:hidden" aria-label={tx("Open menu")}><Menu className="h-5 w-5" /></button>
        <div className="flex-1"><GlobalSearch /></div>
        {p.ready && (
          <div className="hidden items-center gap-2 md:flex">
            <span className="chip" title={tx("Learning streak")}><Flame className="h-3.5 w-3.5 text-warn" /> <Tp word="day" n={p.streak} /></span>
            <span className="chip" title={tx("Total XP")}><Zap className="h-3.5 w-3.5 text-accent" /> {formatXp(p.xp)} <T k="XP" /></span>
          </div>
        )}
        <LanguageSwitcher />
        <MessagesButton />
        <UpdatesBell />
        <ThemeToggle />
        <UserMenu />
      </header>
      {p.ready && p.mode === "guest" && (
        <div className="border-b border-border bg-elevated/60 px-4 py-2 text-center text-xs text-muted sm:px-6">
          {p.authConfigured ? (
            <><T k="You're browsing as a guest." />{" "}<Link href="/signup" className="link"><T k="Create a free account" /></Link> <T k="to open lessons, practise and chat with PyBuddy." /></>
          ) : (
            <><T k="Local mode — accounts are not configured on this deployment, so progress is saved only in this browser." /></>
          )}
        </div>
      )}
      <SiteBanner />
      <main id="main" className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:py-8">{children}</main>
      <FloatingTutor />
    </div>
  );
}
