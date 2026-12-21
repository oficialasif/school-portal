"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  Loader2,
  MapPin,
  Search,
  X,
} from "lucide-react";

interface SearchResult {
  id: string;
  slug: string;
  name: string;
  nameBn: string | null;
  eiin: string | null;
  district: string | null;
  upazila: string | null;
  location: string | null;
  institutionType: string;
  isVerified: boolean;
}

const EASE = [0.22, 1, 0.36, 1] as const;

export function NavbarSchoolSearch() {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searched, setSearched] = useState(false);

  // Immediately focus input as soon as it mounts
  useEffect(() => {
    if (!open) return;
    const focusNow = () => inputRef.current?.focus();
    const raf = window.requestAnimationFrame(focusNow);
    const t1 = window.setTimeout(focusNow, 60);
    const t2 = window.setTimeout(focusNow, 240);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [open]);

  // Close on Escape or outside click
  useEffect(() => {
    if (!open) return;

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
      }
    };

    const handleClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };

    document.addEventListener("keydown", handleKey);
    document.addEventListener("mousedown", handleClick);
    return () => {
      document.removeEventListener("keydown", handleKey);
      document.removeEventListener("mousedown", handleClick);
    };
  }, [open]);

  // Debounced live DB search
  useEffect(() => {
    const trimmed = query.trim();
    if (!open || trimmed.length === 0) {
      setResults([]);
      setSearched(false);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/directory/search?q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal }
        );
        if (res.ok) {
          const data = (await res.json()) as { results?: SearchResult[] };
          setResults(data.results ?? []);
        } else {
          setResults([]);
        }
        setSearched(true);
      } catch {
        // Ignore aborted requests
      } finally {
        setLoading(false);
      }
    }, 180);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [query, open]);

  const handleClose = () => {
    setOpen(false);
    setQuery("");
    setResults([]);
    setSearched(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;

    // Go straight to the first matching institution profile
    if (results.length > 0) {
      const targetSlug = results[0].slug;
      handleClose();
      router.push(`/schools/${targetSlug}`);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(
        `/api/directory/search?q=${encodeURIComponent(trimmed)}`
      );
      if (res.ok) {
        const data = (await res.json()) as { results?: SearchResult[] };
        const matched = data.results ?? [];
        setResults(matched);
        setSearched(true);
        if (matched.length > 0) {
          handleClose();
          router.push(`/schools/${matched[0].slug}`);
        } else {
          handleClose();
          router.push(`/schools/${encodeURIComponent(trimmed)}`);
        }
      } else {
        handleClose();
        router.push(`/schools/${encodeURIComponent(trimmed)}`);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSelect = () => {
    handleClose();
  };

  return (
    <div ref={containerRef} className="relative flex items-center">
      <AnimatePresence mode="wait" initial={false}>
        {!open ? (
          <motion.button
            key="search-icon-btn"
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Search schools by name or EIIN"
            title="Search schools or EIIN"
            initial={{ opacity: 0, scale: 0.86 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.86 }}
            whileHover={{ scale: 1.07 }}
            whileTap={{ scale: 0.94 }}
            transition={{ duration: 0.2, ease: EASE }}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-card text-foreground transition-colors hover:border-[#FF6B35]/50 hover:text-[#FF6B35]"
          >
            <Search className="h-4 w-4" strokeWidth={1.85} />
          </motion.button>
        ) : (
          <motion.form
            key="search-expanded-box"
            onSubmit={handleSubmit}
            initial={{ width: 34, opacity: 0.6 }}
            animate={{ width: 250, opacity: 1 }}
            exit={{ width: 34, opacity: 0 }}
            transition={{ duration: 0.3, ease: EASE }}
            className="flex h-9 items-center gap-2 overflow-hidden rounded-full border border-[#FF6B35]/45 bg-card px-3 shadow-[0_8px_24px_-12px_rgba(255,107,53,0.35)]"
          >
            {loading ? (
              <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[#FF6B35]" />
            ) : (
              <Search className="h-3.5 w-3.5 shrink-0 text-[#FF6B35]" strokeWidth={2} />
            )}
            <input
              ref={(node) => {
                inputRef.current = node;
                if (node && open) {
                  node.focus();
                }
              }}
              autoFocus
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="School name or EIIN..."
              aria-label="Search school name or EIIN"
              className="w-full min-w-0 bg-transparent text-[12.5px] text-foreground placeholder:text-muted-foreground focus:outline-none"
            />
            <motion.button
              type="button"
              onClick={handleClose}
              aria-label="Close search"
              whileHover={{ rotate: 90 }}
              whileTap={{ scale: 0.9 }}
              transition={{ duration: 0.2 }}
              className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </motion.button>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Instant Live Suggestions Dropdown */}
      <AnimatePresence>
        {open && query.trim().length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.97 }}
            transition={{ duration: 0.22, ease: EASE }}
            className="absolute right-0 top-[calc(100%+10px)] z-50 w-[300px] overflow-hidden rounded-2xl border border-border bg-card shadow-[0_22px_50px_-18px_rgba(18,21,24,0.28)] sm:w-[330px]"
          >
            {loading && results.length === 0 ? (
              <div className="flex items-center gap-2 px-4 py-5 text-[12.5px] text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin text-[#FF6B35]" />
                Searching institutions...
              </div>
            ) : results.length > 0 ? (
              <ul className="divide-y divide-border/70">
                {results.map((school, idx) => {
                  const place =
                    [school.upazila, school.district].filter(Boolean).join(", ") ||
                    school.location;
                  return (
                    <motion.li
                      key={school.id}
                      initial={{ opacity: 0, x: -6 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.2, delay: idx * 0.035, ease: EASE }}
                    >
                      <Link
                        href={`/schools/${school.slug}`}
                        onClick={handleSelect}
                        className="group flex items-start gap-3 px-4 py-3 transition-colors hover:bg-muted/70"
                      >
                        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#FFF0E9] text-[#FF6B35] transition-transform duration-200 group-hover:scale-105 dark:bg-[#FF6B35]/15">
                          <Building2 className="h-4 w-4" strokeWidth={1.85} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-[13px] font-semibold text-foreground transition-colors group-hover:text-[#FF6B35]">
                              {school.name}
                            </span>
                            {school.isVerified && (
                              <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-[#16B88D]" />
                            )}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground">
                            {school.eiin && (
                              <span className="font-mono font-semibold text-foreground/75">
                                EIIN {school.eiin}
                              </span>
                            )}
                            {place && (
                              <span className="inline-flex items-center gap-0.5 truncate">
                                <MapPin className="h-3 w-3 shrink-0" />
                                {place}
                              </span>
                            )}
                          </div>
                        </div>
                        <ArrowRight className="mt-2 h-3.5 w-3.5 shrink-0 text-muted-foreground opacity-0 transition-all duration-200 group-hover:translate-x-0.5 group-hover:text-[#FF6B35] group-hover:opacity-100" />
                      </Link>
                    </motion.li>
                  );
                })}
              </ul>
            ) : searched ? (
              <div className="px-4 py-5 text-center text-[12.5px] text-muted-foreground">
                No listed institution matched{" "}
                <strong className="text-foreground">“{query.trim()}”</strong>
              </div>
            ) : null}

          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
