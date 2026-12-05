"use client";
/**
 * Application Shells (PT Wave 1.4): PublicShell (NavBar+Footer),
 * SectionShell (Workspace/Studio/Admin) — responsive mit Mobile-Faltung.
 * Areale-Theming (D-014) + Glassmorphic Motion-Fluid Portfolio Chrome (D-015).
 */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLayoutEffect, useState, type ReactNode } from "react";
import { useI18n } from "@/i18n/I18nProvider";
import { useUi } from "@/ui/UiProvider";
import { useDemoState } from "@/services/store";
import { logout } from "@/services/account";
import { Badge, Button, cx } from "@/ui/primitives";
import { DemoBanner, SearchBox, ThemeControls } from "@/ui/interactive";
import { FluidAurora, ScrollProgressBar } from "@/ui/motion";
import { Avatar } from "@/ui/media";
import { Box, Boxes, LayoutGrid, Menu, Shield, Sparkles, User, X, PackageOpen, Bell, Upload } from "lucide-react";
import type { StringKey } from "@/i18n/de";

const NAV_MAIN: { href: string; key: StringKey }[] = [
  { href: "/mods", key: "nav.mods" },
  { href: "/modpacks", key: "nav.modpacks" },
  { href: "/collections", key: "nav.collections" },
  { href: "/how-it-works", key: "nav.howItWorks" },
];

const NAV_PERSONAL: { href: string; key: StringKey }[] = [
  { href: "/account", key: "nav.account" },
  { href: "/settings", key: "nav.settings" },
];

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(href + "/");
}

export function NavBar() {
  const { t } = useI18n();
  const pathname = usePathname();
  const state = useDemoState();
  const [open, setOpen] = useState(false);
  const unread = state.notifications.filter((n) => !n.read).length;
  const id = state.identity;

  return (
    <header className="glass-edge sticky top-0 z-40 border-b border-border bg-surface-glass backdrop-blur-xl transition-colors">
      <div className="mx-auto flex max-w-7xl items-center gap-2 px-pad-md py-2.5 xl:gap-2.5">
        <Link href="/" className="fluid-press flex shrink-0 items-center gap-2 font-bold text-fluid-base tracking-tight whitespace-nowrap">
          <span aria-hidden className="grid size-8 place-items-center rounded-md bg-gradient-to-br from-accent to-accent/80 text-accent-ink shadow-sm">
            <Box className="size-4" />
          </span>
          <span>{t("nav.bismut")}</span>
        </Link>

        <nav aria-label={t("nav.srMain")} className="hidden items-center gap-0.5 md:flex">
          {/* Mods mit Submenu: Server-Mods bewohnen einen eigenen Bereich und
              tauchen im Hauptkatalog nicht auf. */}
          <div className="group relative">
            <Link
              href="/mods"
              aria-current={isActive(pathname, "/mods") ? "page" : undefined}
              aria-haspopup="true"
              className={cx(
                "fluid-press inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-fluid-xs xl:text-fluid-sm whitespace-nowrap",
                isActive(pathname, "/mods")
                  ? "bg-accent-soft font-semibold text-accent shadow-sm"
                  : "text-ink-secondary hover:bg-surface-raised hover:text-ink",
              )}
            >
              {t("nav.mods")}
              <svg aria-hidden viewBox="0 0 10 6" className="size-2 opacity-60"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
            </Link>
            <div className="invisible absolute left-0 top-full z-50 pt-1 opacity-0 transition-all group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
              <div className="grid min-w-44 gap-0.5 rounded-xl border border-border bg-surface p-1.5 shadow-[var(--shadow-elevated)]">
                <Link href="/mods" className="rounded-lg px-3 py-2 text-fluid-xs hover:bg-surface-raised">Mod-Katalog</Link>
                <Link href="/mods?side=server" className="rounded-lg px-3 py-2 text-fluid-xs hover:bg-surface-raised">Server-Mods</Link>
                <Link href="/vintage-mods" className="rounded-lg px-3 py-2 text-fluid-xs hover:bg-surface-raised">Vintage-ModDB-Live</Link>
              </div>
            </div>
          </div>
          {NAV_MAIN.filter(({ href }) => href !== "/mods").map(({ href, key }) => (
            <Link
              key={href}
              href={href}
              aria-current={isActive(pathname, href) ? "page" : undefined}
              className={cx(
                "fluid-press rounded-full px-2.5 py-1.5 text-fluid-xs xl:text-fluid-sm whitespace-nowrap",
                isActive(pathname, href)
                  ? "bg-accent-soft font-semibold text-accent shadow-sm"
                  : "text-ink-secondary hover:bg-surface-raised hover:text-ink",
              )}
            >
              {t(key)}
            </Link>
          ))}
        </nav>

        <div className="ml-auto hidden items-center gap-2 lg:flex">
          <SearchBox />
          <span className="hidden xl:inline-flex"><ThemeControls dense /></span>
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-1.5 lg:ml-0">
          {id.signedIn && (
            <Link
              href="/workspace/notifications"
              className="fluid-press relative rounded-full p-1.5 text-ink-secondary hover:bg-surface-raised hover:text-ink"
              aria-label={t("ws.notifications")}
            >
              <Bell className="size-4" />
              {unread > 0 && (
                <span className="absolute right-0 top-0 grid size-4 place-items-center rounded-full bg-danger text-[10px] font-bold text-white shadow-sm">
                  {unread}
                </span>
              )}
            </Link>
          )}
          {id.signedIn ? (
            <div className="hidden items-center gap-1 md:flex">
              <Link
                href="/account"
                className="fluid-press flex items-center gap-1.5 rounded-full border border-border bg-surface-raised/70 px-2 py-1 hover:border-border-glow whitespace-nowrap"
                aria-label={t("nav.account")}
              >
                <Avatar hue={id.role === "creator" ? 24 : 320} name={id.bismutIdentity?.displayName ?? "?"} size={22} />
                <span className="max-w-[104px] truncate text-fluid-xs font-medium">{id.bismutIdentity?.displayName}</span>
              </Link>
              <Button size="sm" variant="ghost" className="px-2" onClick={() => logout()}>{t("nav.logout")}</Button>
            </div>
          ) : (
            <Link
              href="/login"
              className="fluid-press hidden md:inline-flex items-center rounded-full border border-border-strong bg-surface px-3.5 py-1.5 text-fluid-sm font-medium whitespace-nowrap hover:bg-surface-raised hover:border-border-glow"
            >
              {t("nav.login")}
            </Link>
          )}
          <button
            className="fluid-press rounded-md p-2 text-ink-secondary hover:bg-surface-raised md:hidden"
            aria-expanded={open}
            aria-label={t("nav.menu")}
            onClick={() => setOpen(!open)}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="animate-reveal border-t border-border bg-surface px-pad-md py-row-lg md:hidden">
          <div className="mb-row-md"><SearchBox compact /></div>
          <div className="mb-row-md"><ThemeControls /></div>
          <nav aria-label={t("nav.srMain")} className="grid gap-1">
            {[
              ...NAV_MAIN,
              { href: "/mods?side=server", key: "nav.serverMods" as StringKey },
              { href: "/workspace", key: "nav.workspace" as StringKey },
              { href: "/studio", key: "nav.studio" as StringKey },
              { href: "/admin", key: "nav.admin" as StringKey },
              ...NAV_PERSONAL,
            ].map(({ href, key }) => (
              <Link
                key={href}
                href={href}
                onClick={() => setOpen(false)}
                className={cx(
                  "rounded-md px-3 py-2 text-fluid-sm",
                  isActive(pathname, href) ? "bg-accent-soft font-semibold text-accent" : "text-ink-secondary hover:bg-surface-raised",
                )}
              >
                {t(key)}
              </Link>
            ))}
            {id.signedIn ? (
              <button onClick={() => { logout(); setOpen(false); }} className="rounded-md px-3 py-2 text-left text-fluid-sm text-ink-secondary">
                {t("nav.logout")}
              </button>
            ) : (
              <Link href="/login" onClick={() => setOpen(false)} className="rounded-md px-3 py-2 text-fluid-sm text-ink-secondary">
                {t("nav.login")}
              </Link>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}

export function Footer() {
  const { t } = useI18n();
  return (
    <footer className="mt-gap-page border-t border-border bg-surface-glass backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-pad-md py-pad-lg text-fluid-xs text-ink-muted">
        <div className="grid gap-pad-md md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <div className="flex items-center gap-2 font-bold text-fluid-sm text-ink">
              <span aria-hidden className="grid size-6 place-items-center rounded-sm bg-accent text-accent-ink"><Box className="size-3.5" /></span>
              Bismut ModDB
            </div>
            <p className="mt-2 max-w-md text-fluid-xs text-ink-secondary">{t("footer.demoNote")}</p>
          </div>
          <div>
            <div className="mb-2 text-fluid-2xs font-semibold uppercase tracking-wider text-ink-muted">Bereiche</div>
            <nav aria-label="Arbeitsbereiche" className="grid gap-1.5">
              <Link href="/workspace" className="hover:text-accent transition-colors">{t("nav.workspace")}</Link>
              <Link href="/studio" className="hover:text-accent transition-colors">{t("nav.studio")}</Link>
              <Link href="/admin" className="hover:text-accent transition-colors">{t("nav.admin")}</Link>
              <Link href="/settings" className="hover:text-accent transition-colors">{t("nav.settings")}</Link>
            </nav>
          </div>
          <div>
            <div className="mb-2 text-fluid-2xs font-semibold uppercase tracking-wider text-ink-muted">Konzept & Info</div>
            <nav aria-label="Fußzeile" className="grid gap-1.5">
              <Link href="/demo" className="hover:text-accent transition-colors">{t("nav.demo")}</Link>
              <Link href="/how-it-works" className="hover:text-accent transition-colors">{t("nav.howItWorks")}</Link>
              <Link href="/about" className="hover:text-accent transition-colors">{t("nav.about")}</Link>
              <Link href="/terms" className="hover:text-accent transition-colors">AGB (Demo)</Link>
              <a href="https://github.com/Manus-Vindicte" className="hover:text-accent transition-colors" rel="noreferrer noopener">GitHub (Referenz)</a>
            </nav>
          </div>
        </div>
        <div className="mt-pad-md flex flex-wrap items-center justify-between gap-2 border-t border-border pt-pad-sm text-fluid-2xs">
          <span>Bismut ModDB · Mineral Motion Portfolio · Konzept-Demo</span>
          <span>{new Date().getFullYear()}</span>
        </div>
      </div>
    </footer>
  );
}

/** Setzt das Areale-Attribut global (D-014) — synchronisiert mit dem Theme-Script. */
function useAreaAttribute(area: "public" | "workspace" | "studio" | "admin") {
  useLayoutEffect(() => {
    document.documentElement.dataset.area = area;
    return () => { document.documentElement.dataset.area = "public"; };
  }, [area]);
}

export function PublicShell({ children, wide }: { children: ReactNode; wide?: boolean }) {
  useAreaAttribute("public");
  return (
    <div className="flex min-h-dvh flex-col">
      <ScrollProgressBar />
      <DemoBanner />
      <NavBar />
      <main id="main" className={cx("mx-auto w-full flex-1 px-pad-md py-gap-page", wide ? "max-w-[1600px]" : "max-w-7xl")}>
        {children}
      </main>
      <Footer />
    </div>
  );
}

/* ---------------- Arbeitsbereiche mit Sidebar ---------------- */

interface SideItem { href: string; label: string; icon: ReactNode; badge?: number }

function SideNav({ title, items }: { title: string; items: SideItem[] }) {
  const pathname = usePathname();
  return (
    <nav aria-label={title} className="flex gap-1 overflow-x-auto pb-1 lg:sticky lg:top-20 lg:flex-col lg:overflow-visible lg:pb-0">
      {items.map((it) => {
        const isAreaRoot = it.href === "/workspace" || it.href === "/studio" || it.href === "/admin";
        const active = pathname === it.href || (!isAreaRoot && pathname.startsWith(it.href + "/"));
        return (
          <Link
            key={it.href}
            href={it.href}
            aria-current={active ? "page" : undefined}
            className={cx(
              "fluid-press flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-fluid-sm whitespace-nowrap",
              active
                ? "bg-accent-soft font-semibold text-accent shadow-sm"
                : "text-ink-secondary hover:bg-surface-raised hover:text-ink",
            )}
          >
            {it.icon}
            <span>{it.label}</span>
            {typeof it.badge === "number" && it.badge > 0 && (
              <Badge tone="danger" className="ml-auto">{it.badge}</Badge>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

export function SectionShell({ children, area, title }: { children: ReactNode; area: "workspace" | "studio" | "admin"; title: string }) {
  const { t } = useI18n();
  const { density } = useUi();
  const state = useDemoState();
  useAreaAttribute(area);
  const unread = state.notifications.filter((n) => !n.read).length;

  const items: Record<typeof area, SideItem[]> = {
    workspace: [
      { href: "/workspace", label: t("ws.library"), icon: <PackageOpen className="size-4" aria-hidden /> },
      { href: "/workspace/collections", label: t("ws.collections"), icon: <Boxes className="size-4" aria-hidden /> },
      { href: "/workspace/following", label: t("ws.following"), icon: <User className="size-4" aria-hidden /> },
      { href: "/workspace/notifications", label: t("ws.notifications"), icon: <Bell className="size-4" aria-hidden />, badge: unread },
      { href: "/workspace/modpacks", label: t("ws.modpacks"), icon: <LayoutGrid className="size-4" aria-hidden /> },
    ],
    studio: [
      { href: "/studio", label: t("studio.dashboard"), icon: <LayoutGrid className="size-4" aria-hidden /> },
      { href: "/studio/ingest", label: "Mod einreichen", icon: <Upload className="size-4" aria-hidden /> },
      { href: "/studio/drafts", label: t("studio.drafts"), icon: <PackageOpen className="size-4" aria-hidden /> },
      { href: "/studio/media", label: t("studio.media"), icon: <Boxes className="size-4" aria-hidden /> },
      { href: "/studio/releases", label: t("studio.releases"), icon: <Sparkles className="size-4" aria-hidden /> },
      { href: "/studio/analytics", label: t("studio.analytics"), icon: <LayoutGrid className="size-4" aria-hidden /> },
      { href: "/studio/feedback", label: t("studio.feedback"), icon: <User className="size-4" aria-hidden /> },
      { href: "/studio/teams", label: t("studio.teams"), icon: <Boxes className="size-4" aria-hidden /> },
      { href: "/studio/integrations", label: t("studio.integrations"), icon: <Box className="size-4" aria-hidden /> },
    ],
    admin: [
      { href: "/admin", label: t("admin.overview"), icon: <LayoutGrid className="size-4" aria-hidden /> },
      { href: "/admin/reports", label: t("admin.reports"), icon: <Shield className="size-4" aria-hidden /> },
      { href: "/admin/moderation", label: t("admin.moderation"), icon: <Shield className="size-4" aria-hidden /> },
      { href: "/admin/notes", label: t("admin.notes"), icon: <Shield className="size-4" aria-hidden /> },
      { href: "/admin/appeals", label: t("admin.appeals"), icon: <Shield className="size-4" aria-hidden /> },
      { href: "/admin/security", label: t("admin.security"), icon: <Shield className="size-4" aria-hidden /> },
      { href: "/admin/intelligence", label: t("admin.intelligence"), icon: <Sparkles className="size-4" aria-hidden /> },
      { href: "/admin/sources", label: t("admin.sources"), icon: <Boxes className="size-4" aria-hidden /> },
      { href: "/admin/taxonomy", label: t("admin.taxonomy"), icon: <Boxes className="size-4" aria-hidden /> },
    ],
  };

  const meta: Record<typeof area, { icon: ReactNode; tagline: string; chip: string }> = {
    workspace: {
      icon: <PackageOpen className="size-5" aria-hidden />,
      tagline: "Dein persönlicher Bereich: Bibliothek, Kollektionen, Modpacks.",
      chip: "Mein Bereich",
    },
    studio: {
      icon: <Sparkles className="size-5" aria-hidden />,
      tagline: "Creator Hub: Entwürfe, Releases, Publishing, Analytics.",
      chip: "Creator",
    },
    admin: {
      icon: <Shield className="size-5" aria-hidden />,
      tagline: "Moderation, Security und Intelligence — Rollengebunden.",
      chip: "Verwaltung",
    },
  };

  return (
    <div className="flex min-h-dvh flex-col">
      <ScrollProgressBar />
      <DemoBanner />
      <NavBar />
      <div className="mx-auto w-full max-w-7xl flex-1 px-pad-md py-gap-page">
        {/* Kontextstreifen: macht die Ansichtsfamilie sofort erkennbar (D-014/D-015) */}
        <div className="glass-surface animate-reveal relative mb-gap-card flex flex-wrap items-center gap-row-lg overflow-hidden rounded-xl border border-border bg-surface/90 px-pad-md py-pad-sm shadow-[var(--shadow-card)] backdrop-blur-md">
          <FluidAurora tone="area" />
          <span className="relative grid size-11 shrink-0 place-items-center rounded-lg bg-accent text-accent-ink shadow-sm">
            {meta[area].icon}
          </span>
          <div className="relative min-w-0">
            <h1 className="display-title text-fluid-xl font-bold leading-[var(--lh-tight)]">{title}</h1>
            <p className="mt-0.5 text-fluid-xs text-ink-secondary">{meta[area].tagline}</p>
          </div>
          <span className="relative ml-auto flex flex-wrap items-center gap-1.5">
            <span className="rounded-full border border-border px-2.5 py-1 text-fluid-2xs text-ink-muted">
              Dichte: {density === "compact" ? "Kompakt" : density === "comfortable" ? "Lufig" : "Balanciert"}
            </span>
            <span className="rounded-full border border-accent/30 bg-accent-soft px-3 py-1 text-fluid-2xs font-semibold uppercase tracking-wider text-accent">
              {meta[area].chip}
            </span>
          </span>
        </div>
        <div className="grid gap-gap-page lg:grid-cols-[228px_minmax(0,1fr)]">
          <aside className="min-w-0 lg:border-r lg:border-border lg:pr-pad-md">
            <SideNav title={title} items={items[area]} />
          </aside>
          <main id="main" className="min-w-0">{children}</main>
        </div>
      </div>
      <Footer />
    </div>
  );
}
