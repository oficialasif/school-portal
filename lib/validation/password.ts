import { z } from "zod";

const COMMON_WEAK_PASSWORDS = new Set([
  "12345678",
  "123456789",
  "1234567890",
  "password",
  "password1",
  "password123",
  "qwerty123",
  "qwertyui",
  "11111111",
  "00000000",
  "abcdefgh",
  "admin123",
  "admin1234",
  "school123",
  "welcome1",
  "letmein1",
  "bangladesh",
]);

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;

export const passwordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `Minimum ${PASSWORD_MIN_LENGTH} characters required`)
  .max(PASSWORD_MAX_LENGTH, `Maximum ${PASSWORD_MAX_LENGTH} characters allowed`)
  .refine((value) => !COMMON_WEAK_PASSWORDS.has(value.toLowerCase()), {
    message: "Choose a stronger password",
  })
  .refine(
    (value) => {
      const hasLetter = /[A-Za-z]/.test(value);
      const hasNumberOrSymbol = /[0-9\W_]/.test(value);
      return hasLetter && hasNumberOrSymbol;
    },
    {
      message: "Include letters and at least one number or symbol",
    }
  );

export function evaluatePasswordStrength(value: string): {
  score: 0 | 1 | 2 | 3 | 4;
  label: "Too short" | "Weak" | "Fair" | "Good" | "Strong";
} {
  if (value.length < PASSWORD_MIN_LENGTH) {
    return { score: 0, label: "Too short" };
  }
  if (COMMON_WEAK_PASSWORDS.has(value.toLowerCase())) {
    return { score: 1, label: "Weak" };
  }

  let points = 0;
  if (value.length >= 10) points += 1;
  if (/[a-z]/.test(value) && /[A-Z]/.test(value)) points += 1;
  if (/[0-9]/.test(value)) points += 1;
  if (/[^A-Za-z0-9]/.test(value)) points += 1;

  if (points <= 1) return { score: 1, label: "Weak" };
  if (points === 2) return { score: 2, label: "Fair" };
  if (points === 3) return { score: 3, label: "Good" };
  return { score: 4, label: "Strong" };
}

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email"),
  password: z
    .string()
    .min(PASSWORD_MIN_LENGTH, `Minimum ${PASSWORD_MIN_LENGTH} characters required`)
    .max(PASSWORD_MAX_LENGTH, `Maximum ${PASSWORD_MAX_LENGTH} characters allowed`),
});
