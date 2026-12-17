// File: src/lib/validation.ts
import { z } from "zod";

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email({ message: "Enter a valid email address." }));

export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .max(100, "Password is too long.")
  .regex(/[A-Za-z]/, "Password must contain a letter.")
  .regex(/[0-9]/, "Password must contain a number.");

const optionalText = (max = 200) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional();

const optionalUrl = z
  .string()
  .trim()
  .max(300)
  .transform((v) => (v === "" ? null : v))
  .nullable()
  .optional()
  .refine((v) => !v || /^https?:\/\/\S+\.\S+/.test(v), "Enter a full URL starting with https://");

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password."),
});

export const registerSchema = z
  .object({
    companyName: z.string().trim().min(2, "Enter your brand / company name.").max(120),
    name: z.string().trim().min(2, "Enter your full name.").max(100),
    email: emailSchema,
    phone: optionalText(40),
    website: optionalUrl,
    country: optionalText(60),
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const resetPasswordSchema = z
  .object({
    token: z.string().min(10),
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const acceptInviteSchema = z
  .object({
    token: z.string().min(10),
    name: z.string().trim().min(2, "Enter your full name.").max(100),
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const clientSchema = z.object({
  companyName: z.string().trim().min(2, "Enter the brand / company name.").max(120),
  contactName: optionalText(100),
  email: emailSchema,
  phone: optionalText(40),
  website: optionalUrl,
  country: optionalText(60),
  notes: optionalText(2000),
});

export const shopSchema = z.object({
  platform: z.enum(["TIKTOK_SHOP", "YOUTUBE"], { message: "Choose a platform." }),
  name: z.string().trim().min(2, "Enter the shop / channel name.").max(120),
  url: optionalUrl,
  region: optionalText(60),
});

export const hostSchema = z.object({
  displayName: z.string().trim().min(2, "Enter the host's name.").max(100),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional()
    .refine((v) => !v || z.email().safeParse(v).success, "Enter a valid email address."),
  phone: optionalText(40),
  tiktokHandle: optionalText(60),
  youtubeHandle: optionalText(60),
  notes: optionalText(2000),
  status: z.enum(["ACTIVE", "INACTIVE"]).default("ACTIVE"),
});

export const profileSchema = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(100),
  phone: optionalText(40),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password."),
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

/** Turns a ZodError into { field: [messages] } for forms. */
export function fieldErrors(error: z.ZodError) {
  const out: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    (out[key] ??= []).push(issue.message);
  }
  return out;
}

/** Reads all string fields from FormData into a plain object. */
export function formToObject(formData: FormData) {
  const obj: Record<string, string> = {};
  formData.forEach((v, k) => {
    if (typeof v === "string" && !k.startsWith("$ACTION")) obj[k] = v;
  });
  return obj;
}