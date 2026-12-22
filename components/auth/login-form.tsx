"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion } from "framer-motion";
import {
  BookOpen,
  Eye,
  EyeOff,
  GraduationCap,
  Loader2,
  ShieldCheck,
  UserCheck,
  Users,
  Wallet,
} from "lucide-react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { signIn } from "@/lib/auth/auth-client";
import { loginSchema, PASSWORD_MAX_LENGTH } from "@/lib/validation/password";
import { useLanguage } from "@/lib/i18n/language-context";
import { toast } from "@/components/shared/toast-provider";
import { cn } from "@/lib/utils";

type LoginValues = z.infer<typeof loginSchema>;

type PortalOption =
  | "ADMIN"
  | "PRINCIPAL"
  | "TEACHER"
  | "ACCOUNTANT"
  | "STUDENT"
  | "GUARDIAN";

const PORTAL_OPTIONS: {
  id: PortalOption;
  labelKey: string;
  placeholder: string;
  icon: typeof ShieldCheck;
}[] = [
  { id: "ADMIN", labelKey: "roleAdmin", placeholder: "admin@school.test", icon: ShieldCheck },
  { id: "PRINCIPAL", labelKey: "rolePrincipal", placeholder: "principal@school.edu", icon: UserCheck },
  { id: "TEACHER", labelKey: "roleTeacher", placeholder: "teacher@school.edu", icon: BookOpen },
  { id: "ACCOUNTANT", labelKey: "roleAccountant", placeholder: "accountant@school.edu", icon: Wallet },
  { id: "STUDENT", labelKey: "roleStudent", placeholder: "student@school.edu", icon: GraduationCap },
  { id: "GUARDIAN", labelKey: "roleGuardian", placeholder: "guardian@school.edu", icon: Users },
];

export function LoginForm() {
  const router = useRouter();
  const { t } = useLanguage();
  const [selectedPortal, setSelectedPortal] = useState<PortalOption>("PRINCIPAL");
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const activePortal =
    PORTAL_OPTIONS.find((p) => p.id === selectedPortal) ?? PORTAL_OPTIONS[1];

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async (values: LoginValues) => {
    setServerError(null);
    const result = await signIn.email({
      email: values.email,
      password: values.password,
    });

    if (result.error) {
      const msg = t("invalidCredentials");
      setServerError(msg);
      toast.error(msg);
      return;
    }

    router.push("/portal");
    router.refresh();
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
      {/* Minimal Icon + Label Portal Selector with Smooth Spring Micro-Animation */}
      <div
        className="grid grid-cols-3 gap-x-2 gap-y-1 pb-2 sm:grid-cols-6 sm:gap-1"
        role="radiogroup"
        aria-label="Select portal"
      >
        {PORTAL_OPTIONS.map((portal) => {
          const Icon = portal.icon;
          const active = selectedPortal === portal.id;
          return (
            <button
              key={portal.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => {
                setSelectedPortal(portal.id);
                setServerError(null);
              }}
              className={cn(
                "group relative flex cursor-pointer flex-col items-center gap-1.5 py-2.5 text-[11px] font-semibold transition-colors",
                active ? "text-[#214A1E]" : "text-muted-foreground hover:text-foreground"
              )}
            >
              {/* Soft gliding background halo */}
              {active && (
                <motion.span
                  layoutId="login-portal-halo"
                  transition={{ type: "spring", stiffness: 400, damping: 32 }}
                  aria-hidden="true"
                  className="absolute inset-x-1 inset-y-0.5 rounded-xl bg-[#214A1E]/[0.08]"
                />
              )}

              <motion.span
                animate={{
                  scale: active ? 1.12 : 1,
                  y: active ? -2 : 0,
                }}
                transition={{ type: "spring", stiffness: 450, damping: 24 }}
                className="relative z-10"
              >
                <Icon
                  className={cn(
                    "h-5 w-5 transition-colors",
                    active
                      ? "text-[#214A1E]"
                      : "text-muted-foreground group-hover:text-foreground"
                  )}
                  strokeWidth={active ? 2.1 : 1.6}
                />
              </motion.span>

              <span className="relative z-10 truncate">{t(portal.labelKey)}</span>

              {/* Gliding underline bar */}
              {active && (
                <motion.span
                  layoutId="login-portal-underline"
                  transition={{ type: "spring", stiffness: 440, damping: 30 }}
                  aria-hidden="true"
                  className="absolute bottom-0.5 h-[2.5px] w-7 rounded-full bg-[#214A1E]"
                />
              )}
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="email" className="h-5 overflow-hidden text-[13px] font-semibold text-foreground">
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={activePortal.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
              className="inline-block"
            >
              {t(activePortal.labelKey)} {t("email")}
            </motion.span>
          </AnimatePresence>
        </label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          placeholder={activePortal.placeholder}
          className="h-12 w-full rounded-xl border border-input bg-card px-3.5 text-[16px] text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring sm:h-11 sm:text-[14px]"
          {...register("email")}
        />
        {errors.email && (
          <p className="text-[12px] text-destructive">{errors.email.message}</p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="password" className="text-[13px] font-semibold text-foreground">
          {t("password")}
        </label>
        <div className="relative">
          <input
            id="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            maxLength={PASSWORD_MAX_LENGTH}
            placeholder="••••••••"
            className="h-12 w-full rounded-xl border border-input bg-card pl-3.5 pr-11 text-[16px] text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring sm:h-11 sm:pr-10 sm:text-[14px]"
            {...register("password")}
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-muted-foreground hover:text-foreground"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" strokeWidth={1.5} />
            ) : (
              <Eye className="h-4 w-4" strokeWidth={1.5} />
            )}
          </button>
        </div>
        {errors.password && (
          <p className="text-[12px] text-destructive">{errors.password.message}</p>
        )}
      </div>

      {serverError && (
        <div
          role="alert"
          className="rounded-xl border border-destructive/20 bg-destructive/5 px-3.5 py-2.5 text-[13px] text-destructive"
        >
          {serverError}
        </div>
      )}

      <Button
        type="submit"
        disabled={isSubmitting}
        className="mt-1 h-11 w-full cursor-pointer overflow-hidden rounded-full text-[14px] font-semibold"
      >
        {isSubmitting ? (
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        ) : (
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={activePortal.id}
              initial={{ opacity: 0, y: 7 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -7 }}
              transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
              className="inline-block"
            >
              {t("signInAs")} {t(activePortal.labelKey)}
            </motion.span>
          </AnimatePresence>
        )}
      </Button>
    </form>
  );
}
