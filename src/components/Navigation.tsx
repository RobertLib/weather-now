"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Globe, Menu, X } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { homePath, pagePath, worldPath } from "@/lib/routes";
import LanguageLink from "./LanguageLink";
import SearchDialog from "./SearchDialog";
import { LogoMark, Wordmark } from "./Logo";
import { ThemeToggle, UnitToggle } from "./Toggles";

export default function Navigation() {
  const { t, locale } = useI18n();
  const pathname = usePathname();
  const home = homePath(locale);
  const other = locale === "en" ? "cs" : "en";
  const panelRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  // The menu belongs to the page it was opened on, so navigating closes it.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const menuOpen = openOn === pathname;

  const links = [
    { href: home, label: t.nav.home, exact: true },
    { href: worldPath(locale), label: t.nav.countries, exact: false },
    { href: pagePath(locale, "widget"), label: t.nav.widget, exact: false },
    { href: pagePath(locale, "about"), label: t.nav.about, exact: false },
  ];

  const isActive = (href: string, exact: boolean) =>
    exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpenOn(null);
        buttonRef.current?.focus();
      }
    };
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!panelRef.current?.contains(target) && !buttonRef.current?.contains(target)) setOpenOn(null);
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [menuOpen]);

  return (
    <header
      className="sticky top-0 z-40 border-b border-line/80 bg-canvas/80 backdrop-blur-xl backdrop-saturate-150"
      style={{ top: "env(safe-area-inset-top, 0px)" }}
    >
      <a
        href="#main"
        className="sr-only rounded-lg bg-accent px-3 py-2 text-sm font-semibold text-on-accent focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50"
      >
        {t.nav.skip}
      </a>
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
        <Link href={home} className="flex shrink-0 items-center gap-2.5 rounded-lg" aria-label="WeatherNow">
          <LogoMark className="h-8 w-8" />
          <Wordmark className="hidden min-[380px]:inline" />
        </Link>

        <nav aria-label={t.nav.main} className="ml-4 hidden md:block">
          <ul className="flex items-center gap-0.5">
            {links.map(({ href, label, exact }) => (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={isActive(href, exact) ? "page" : undefined}
                  className={`rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors ${
                    isActive(href, exact) ? "text-ink" : "text-ink-3 hover:text-ink"
                  }`}
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <SearchDialog />
          <div className="hidden items-center gap-2 lg:flex">
            <UnitToggle />
            <ThemeToggle />
            <LanguageLink
              to={other}
              title={t.nav.language}
              className="inline-flex h-9 items-center gap-1.5 rounded-full px-2.5 text-sm font-medium text-ink-3 transition-colors hover:bg-subtle hover:text-ink"
            >
              <Globe className="h-4 w-4" aria-hidden="true" />
              {other.toUpperCase()}
            </LanguageLink>
          </div>
          <button
            ref={buttonRef}
            type="button"
            onClick={() => setOpenOn(menuOpen ? null : pathname)}
            aria-expanded={menuOpen}
            aria-controls="site-menu"
            aria-label={menuOpen ? t.nav.closeMenu : t.nav.menu}
            className="grid h-9 w-9 place-items-center rounded-full border border-line bg-surface text-ink-2 transition-colors hover:text-ink lg:hidden"
          >
            {menuOpen ? <X className="h-4 w-4" aria-hidden="true" /> : <Menu className="h-4 w-4" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Dims the page under the open menu; a tap on it closes the menu (the
          outside-pointer handler above). Absolute, not fixed: the header's
          backdrop filter would trap a fixed layer inside the header. */}
      {menuOpen && (
        <div aria-hidden="true" className="absolute inset-x-0 top-full h-dvh bg-ink/25 lg:hidden dark:bg-black/55" />
      )}
      {/* Kept in the DOM (hidden while closed) so the button's aria-controls
          always points at it. */}
      <div
        ref={panelRef}
        id="site-menu"
        hidden={!menuOpen}
        className="animate-pop absolute inset-x-0 top-full border-b border-line bg-raised px-4 pt-2 pb-5 elev-2 sm:px-6 lg:hidden"
      >
        <div className="mx-auto max-w-6xl">
          <nav aria-label={t.nav.main} className="md:hidden">
            <ul className="divide-y divide-line">
              {links.map(({ href, label, exact }) => (
                <li key={href}>
                  <Link
                    href={href}
                    onClick={() => setOpenOn(null)}
                    aria-current={isActive(href, exact) ? "page" : undefined}
                    className={`flex py-3 text-[15px] font-medium ${isActive(href, exact) ? "text-accent" : "text-ink"}`}
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="mt-2 grid gap-3 border-line pt-3 max-md:border-t md:mt-1 md:flex md:items-center md:justify-end md:gap-4 md:pt-2">
            <Row label={t.common.units}>
              <UnitToggle />
            </Row>
            <Row label={t.common.theme}>
              <ThemeToggle />
            </Row>
            <Row label={t.nav.language}>
              <LanguageLink
                to={other}
                className="inline-flex h-8 items-center gap-1.5 rounded-full bg-subtle px-3 text-sm font-medium text-ink ring-1 ring-line ring-inset"
              >
                <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                {t.nav.switchTo}
              </LanguageLink>
            </Row>
          </div>
        </div>
      </div>
    </header>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 md:justify-start">
      <span className="text-sm text-ink-3">{label}</span>
      {children}
    </div>
  );
}
