"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";
import gsap from "gsap";
import { Moon, Sun } from "lucide-react";

export type ColorMode = "light" | "dark";

const THEME_COOKIE = "sms_theme";

interface ThemeContextValue {
  mode: ColorMode;
  toggleMode: (event?: MouseEvent<HTMLButtonElement>) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  mode: "light",
  toggleMode: () => {},
});

function applyDarkClass(next: ColorMode) {
  const root = document.documentElement;
  if (next === "dark") {
    root.classList.add("dark");
  } else {
    root.classList.remove("dark");
  }
  const color = next === "dark" ? "#0F170E" : "#F7FAF5";
  const metas = document.querySelectorAll('meta[name="theme-color"]');
  if (metas.length > 0) {
    metas.forEach((m) => m.setAttribute("content", color));
  } else {
    const meta = document.createElement("meta");
    meta.name = "theme-color";
    meta.content = color;
    document.head.appendChild(meta);
  }
}

function persistThemeCookie(next: ColorMode) {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${THEME_COOKIE}=${next}; Path=/; Max-Age=${60 * 60 * 24 * 365}; SameSite=Lax${secure}`;
}

export function ThemeProvider({
  initialMode = "light",
  children,
}: {
  initialMode?: ColorMode;
  children: ReactNode;
}) {
  const [mode, setMode] = useState<ColorMode>(initialMode);

  useEffect(() => {
    applyDarkClass(mode);
  }, [mode]);

  const toggleMode = (event?: MouseEvent<HTMLButtonElement>) => {
    const next: ColorMode = mode === "light" ? "dark" : "light";
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => {
        ready: Promise<void>;
      };
    };

    // Use circular clip-path wipe via View Transitions API when supported
    if (!prefersReduced && typeof doc.startViewTransition === "function") {
      const x = event?.clientX ?? window.innerWidth - 40;
      const y = event?.clientY ?? 28;
      const endRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );

      document.documentElement.style.setProperty("--wipe-x", `${x}px`);
      document.documentElement.style.setProperty("--wipe-y", `${y}px`);
      document.documentElement.style.setProperty("--wipe-r", `${endRadius}px`);

      const transition = doc.startViewTransition(() => {
        applyDarkClass(next);
        setMode(next);
        persistThemeCookie(next);
      });

      transition.ready.catch(() => {
        // Fallback already applied
      });
      return;
    }

    applyDarkClass(next);
    setMode(next);
    persistThemeCookie(next);
  };

  return (
    <ThemeContext.Provider value={{ mode, toggleMode }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useColorMode() {
  return useContext(ThemeContext);
}

export function ThemeToggle({ className = "" }: { className?: string }) {
  const { mode, toggleMode } = useColorMode();
  const iconRef = useRef<HTMLSpanElement>(null);

  const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
    if (
      iconRef.current &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      gsap.fromTo(
        iconRef.current,
        { rotation: -120, scale: 0.72 },
        { rotation: 0, scale: 1, duration: 0.42, ease: "back.out(2)" }
      );
    }
    toggleMode(e);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={mode === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      title={mode === "dark" ? "Light mode" : "Dark mode"}
      className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-card text-foreground transition-colors hover:border-primary/40 hover:text-primary ${className}`}
    >
      <span ref={iconRef} className="inline-flex items-center justify-center">
        {mode === "dark" ? (
          <Sun className="h-4 w-4" strokeWidth={1.75} />
        ) : (
          <Moon className="h-4 w-4" strokeWidth={1.75} />
        )}
      </span>
    </button>
  );
}
