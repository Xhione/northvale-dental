import { z } from "zod";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : undefined));

export const bookingSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(80),
  phone: z
    .string()
    .trim()
    .min(7, "Please enter a valid phone number")
    .max(30)
    .regex(/^[+()\d\s.-]+$/, "Please enter a valid phone number"),
  email: z
    .union([z.literal(""), z.email("Please enter a valid email").max(120)])
    .optional()
    .transform((v) => (v ? v : undefined)),
  service: z
    .union([z.literal(""), z.string().regex(/^[a-z0-9-]{1,40}$/, "Unknown service")])
    .optional()
    .transform((v) => (v ? v : undefined)),
  preferredTime: optionalText(80),
  message: z.string().trim().max(1500).optional().default(""),
  locale: z.enum(["en", "es"]).default("en"),
  website: z.string().max(0).optional(), // honeypot: real people leave it empty
  source: z
    .string()
    .trim()
    .max(60)
    .optional()
    .transform((v) => (v ? v.toLowerCase().replace(/[^a-z0-9._-]/g, "") || "direct" : "direct")),
});
export type BookingInput = z.infer<typeof bookingSchema>;

export const chatSchema = z.object({
  conversationId: z.string().max(40).optional(),
  source: z.string().trim().max(60).optional(),
  message: z.string().trim().min(1).max(800),
  locale: z.enum(["en", "es"]).default("en"),
});
