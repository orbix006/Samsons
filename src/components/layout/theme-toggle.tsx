"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/layout/theme-provider";

const emptySubscribe = () => () => {};

/**
 * Accessible header circular Sun / Moon theme toggle button positioned near the
 * profile icon. Uses hydration-safe client snapshot so server and first render align cleanly.
 */
export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const isHydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  const isDark = isHydrated ? theme === "dark" : false;
  const tooltipText = isDark ? "Switch to Light Mode" : "Switch to Dark Mode";

  return (
    <div className="relative">
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={tooltipText}
        aria-pressed={isDark}
        title={tooltipText}
        className="group relative inline-flex h-[38px] w-[38px] cursor-pointer items-center justify-center rounded-full border border-navy/35 bg-transparent text-deep-navy transition-all duration-200 ease-out motion-reduce:transition-none hover:scale-105 hover:border-tan hover:bg-tan/15 active:scale-95 motion-reduce:hover:scale-100 motion-reduce:active:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy sm:h-[42px] sm:w-[42px]"
      >
        <span
          role="tooltip"
          className="pointer-events-none invisible absolute left-1/2 top-[calc(100%+10px)] hidden -translate-x-1/2 -translate-y-1 whitespace-nowrap rounded-[10px] border border-tan/45 bg-surface-elevated px-2.5 py-1 font-sans text-[11px] font-medium text-deep-navy opacity-0 shadow-elevated transition-all duration-200 motion-reduce:transition-none sm:block group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:visible group-focus-visible:translate-y-0 group-focus-visible:opacity-100"
        >
          {tooltipText}
        </span>

        <span className="relative inline-flex h-[18px] w-[18px] items-center justify-center">
          <Sun
            aria-hidden="true"
            className={`absolute h-[18px] w-[18px] transition-all duration-200 motion-reduce:transition-none ${
              isDark
                ? "rotate-90 scale-0 opacity-0"
                : "rotate-0 scale-100 opacity-100"
            }`}
            strokeWidth={1.7}
          />
          <Moon
            aria-hidden="true"
            className={`absolute h-[17px] w-[17px] text-tan transition-all duration-200 motion-reduce:transition-none ${
              isDark
                ? "rotate-0 scale-100 opacity-100"
                : "-rotate-90 scale-0 opacity-0"
            }`}
            strokeWidth={1.7}
          />
        </span>
      </button>
    </div>
  );
}