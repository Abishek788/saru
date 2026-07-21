"use client";

import { motion, useReducedMotion } from "framer-motion";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { Brand } from "./brand";
import {
  DesktopSidebar,
  MobileNavigation,
  navigationItems,
} from "./navigation";
import { ThemeToggle } from "./theme-toggle";

export interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const pathname = usePathname();
  const reduceMotion = useReducedMotion();
  const currentPage =
    navigationItems.find((item) =>
      pathname === item.href ? true : pathname.startsWith(`${item.href}/`),
    )?.label ?? "Saru";

  return (
    <div className="h-[100dvh] overflow-hidden bg-background text-foreground">
      <a
        href="#main-content"
        className="fixed top-3 left-3 z-[120] -translate-y-20 rounded-xl bg-foreground px-4 py-2 text-sm font-semibold text-background shadow-lg transition-transform focus:translate-y-0"
      >
        Skip to content
      </a>

      <DesktopSidebar pathname={pathname} />

      <div className="flex h-full min-h-0 flex-col md:pl-[16.5rem]">
        <header className="z-30 h-[4.35rem] shrink-0 border-b border-border/80 bg-background/88 backdrop-blur-xl md:sticky md:top-0">
          <div className="mx-auto flex h-full max-w-[96rem] items-center justify-between px-4 sm:px-6 lg:px-10">
            <div className="md:hidden">
              <Brand />
            </div>
            <div className="hidden items-center gap-2 text-sm md:flex">
              <span className="text-muted">Workspace</span>
              <span className="text-subtle" aria-hidden="true">
                /
              </span>
              <span className="font-medium text-foreground">{currentPage}</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="hidden text-right sm:block">
                <p className="text-xs font-medium text-foreground">My first home</p>
                <p className="mt-0.5 text-[0.68rem] text-muted">Building it paycheck by paycheck</p>
              </div>
              <ThemeToggle />
            </div>
          </div>
        </header>

        <main
          id="main-content"
          className="mx-auto min-h-0 w-full max-w-[96rem] flex-1 overflow-x-clip overflow-y-auto overscroll-contain px-4 pt-5 pb-28 sm:px-6 sm:pt-8 md:px-8 md:pt-9 md:pb-12 lg:px-10"
        >
          <motion.div
            key={pathname}
            initial={reduceMotion ? false : { opacity: 0, y: 7 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            {children}
          </motion.div>
        </main>
      </div>

      <MobileNavigation pathname={pathname} />
    </div>
  );
}
