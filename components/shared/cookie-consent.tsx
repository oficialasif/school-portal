"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Button } from "@/components/ui/button";

const CONSENT_COOKIE = "sms_cookie_consent";
const EASE = [0.22, 1, 0.36, 1] as const;

type ConsentChoice = "essential" | "all";

function readConsent(): ConsentChoice | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${CONSENT_COOKIE}=`));
  const value = match?.split("=")[1];
  return value === "essential" || value === "all" ? value : null;
}

function saveConsent(choice: ConsentChoice) {
  const maxAge = 60 * 60 * 24 * 180; // 180 days
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${CONSENT_COOKIE}=${choice}; Path=/; Max-Age=${maxAge}; SameSite=Lax${secure}`;
}

export function CookieConsent() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timer = !readConsent()
      ? window.setTimeout(() => setVisible(true), 0)
      : undefined;
    const handleOpen = () => setVisible(true);
    window.addEventListener("sms:open-cookie-consent", handleOpen);
    return () => {
      if (timer !== undefined) window.clearTimeout(timer);
      window.removeEventListener("sms:open-cookie-consent", handleOpen);
    };
  }, []);

  const choose = (choice: ConsentChoice) => {
    saveConsent(choice);
    setVisible(false);
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.aside
          role="dialog"
          aria-label="Cookie preferences"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 12 }}
          transition={{ duration: 0.24, ease: EASE }}
          className="fixed bottom-[calc(5rem+env(safe-area-inset-bottom,0px))] left-3 right-3 z-50 mx-auto max-w-xl rounded-2xl border border-border bg-card/95 p-4 shadow-lg backdrop-blur-md md:bottom-4 md:left-4 md:right-4 md:rounded-xl"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[13px] leading-5 text-muted-foreground">
              Essential cookies keep your session secure. Optional cookies stay off unless enabled.{" "}
              <Link href="/privacy" className="text-foreground underline underline-offset-4">
                Privacy
              </Link>
            </p>
            <div className="flex shrink-0 items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => choose("essential")}
              >
                Essential only
              </Button>
              <Button type="button" size="sm" onClick={() => choose("all")}>
                Accept optional
              </Button>
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
