"use client";

import {
  ChartNoAxesCombined,
  Map,
  Settings,
  WalletCards,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";

import { cn } from "@/components/ui/cn";

import { Brand } from "./brand";

export interface NavigationItem {
  href: string;
  label: string;
  shortLabel: string;
  icon: LucideIcon;
}

export const navigationItems: NavigationItem[] = [
  { href: "/roadmap", label: "Roadmap", shortLabel: "Roadmap", icon: Map },
  {
    href: "/payday",
    label: "Payday",
    shortLabel: "Payday",
    icon: WalletCards,
  },
  {
    href: "/wealth",
    label: "Wealth",
    shortLabel: "Wealth",
    icon: ChartNoAxesCombined,
  },
  {
    href: "/settings",
    label: "Settings",
    shortLabel: "Settings",
    icon: Settings,
  },
];

export function isNavigationItemActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export interface DesktopSidebarProps {
  pathname: string;
}

export function DesktopSidebar({ pathname }: DesktopSidebarProps) {
  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-[16.5rem] flex-col border-r border-border bg-surface/92 px-4 py-5 backdrop-blur-xl md:flex">
      <Brand className="mx-2 mb-9" />

      <p className="mb-2 px-3 text-[0.67rem] font-semibold tracking-[0.13em] text-subtle uppercase">
        Your journey
      </p>
      <nav aria-label="Primary navigation" className="space-y-1.5">
        {navigationItems.map((item) => {
          const active = isNavigationItemActive(pathname, item.href);
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "group relative flex min-h-12 items-center gap-3 rounded-xl px-3.5 text-sm font-medium transition-[background-color,color,transform] duration-200",
                active
                  ? "bg-accent-soft text-accent-ink"
                  : "text-muted hover:translate-x-0.5 hover:bg-surface-muted hover:text-foreground",
              )}
            >
              <span
                className={cn(
                  "flex size-8 items-center justify-center rounded-[0.65rem] transition-colors",
                  active
                    ? "bg-accent text-accent-foreground shadow-sm"
                    : "bg-surface-muted text-muted group-hover:text-foreground",
                )}
              >
                <Icon className="size-[1.05rem]" strokeWidth={2.1} aria-hidden="true" />
              </span>
              {item.label}
              {active ? (
                <span
                  className="absolute top-1/2 right-2.5 size-1.5 -translate-y-1/2 rounded-full bg-accent"
                  aria-hidden="true"
                />
              ) : null}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto rounded-[1.125rem] border border-border bg-surface-muted p-4">
        <p className="text-sm font-semibold tracking-[-0.015em] text-foreground">
          Build your future
        </p>
        <p className="mt-1 text-xs leading-5 text-muted">
          Every paycheck is one clear step closer to home.
        </p>
      </div>
      <p className="mt-4 px-2 text-[0.68rem] text-subtle">
        Private by design · Stored on this device
      </p>
    </aside>
  );
}

export interface MobileNavigationProps {
  pathname: string;
}

export function MobileNavigation({ pathname }: MobileNavigationProps) {
  return (
    <nav
      aria-label="Primary navigation"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-background/80 px-2 pt-2 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_28px_rgba(40,32,24,0.05)] backdrop-blur-md md:hidden"
    >
      <div className="mx-auto grid max-w-lg grid-cols-4">
        {navigationItems.map((item) => {
          const active = isNavigationItemActive(pathname, item.href);
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex min-h-[3.45rem] flex-col items-center justify-center gap-1 rounded-xl px-1 text-[0.67rem] font-medium transition-colors",
                active
                  ? "bg-accent-soft text-accent-ink"
                  : "text-muted hover:bg-surface-muted hover:text-foreground",
              )}
            >
              <Icon
                className={cn("size-[1.15rem]", active && "stroke-[2.5]")}
                aria-hidden="true"
              />
              <span>{item.shortLabel}</span>
              {active ? (
                <span className="absolute top-1 h-0.5 w-4 rounded-full bg-accent" aria-hidden />
              ) : null}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
