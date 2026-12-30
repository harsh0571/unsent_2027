import { z } from "zod";
import { TAGS } from "@/lib/types";

export const RECIPIENT_MAX = 40;
export const BODY_MIN = 3;
export const BODY_MAX = 220;
export const CITY_MAX = 32;

export function stripHtmlTags(value: string): string {
  return value
    .replace(/<[^>]*>/g, "")
    .replace(/[<>]/g, "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g, "")
    .trim();
}

export const submitSchema = z.object({
  client_id: z.string().uuid("Invalid client_id."),
  recipient: z
    .string()
    .transform((v) => stripHtmlTags(v).replace(/\s+/g, " "))
    .pipe(
      z
        .string()
        .min(1, "Say who this text was meant for.")
        .max(RECIPIENT_MAX, `Keep recipient under ${RECIPIENT_MAX} characters.`)
    ),
  body: z
    .string()
    .transform((v) =>
      stripHtmlTags(v).replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n")
    )
    .pipe(
      z
        .string()
        .min(BODY_MIN, `Write at least ${BODY_MIN} characters.`)
        .max(BODY_MAX, `Keep it under ${BODY_MAX} characters.`)
    ),
  city: z
    .string()
    .optional()
    .default("")
    .transform((v) => stripHtmlTags(v).replace(/\s+/g, " "))
    .pipe(z.string().max(CITY_MAX, `Keep city under ${CITY_MAX} characters.`)),
  tag: z.enum(TAGS).default("confession"),
});

export type SubmitInput = z.infer<typeof submitSchema>;

export const reactSchema = z.object({
  textId: z.string().trim().min(1, "textId is required.").max(100),
  type: z.enum(["like", "dislike"]),
  delta: z.union([z.literal(1), z.literal(-1)]),
});

export type ReactInput = z.infer<typeof reactSchema>;

export const uuidSchema = z.string().uuid();
