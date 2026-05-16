import { z } from "zod";

export const signupSchema = z.object({
  username: z.string().trim().min(3, "Username must be at least 3 characters."),
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(6, "Password must be at least 6 characters."),
});

export const credentialsSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "Username or email must be at least 3 characters."),
  password: z.string().min(6, "Password must be at least 6 characters."),
});

export const itemSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("URL"),
    url: z.string().trim().url("Enter a valid URL."),
    title: z.string().trim().optional(),
    category: z.string().trim().optional(),
  }),
  z.object({
    type: z.literal("TEXT"),
    title: z.string().trim().min(1, "Title is required."),
    text: z.string().trim().min(1, "Text is required."),
    category: z.string().trim().optional(),
  }),
]);

export const updateItemSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("URL"),
    url: z.string().trim().url("Enter a valid URL."),
    title: z.string().trim().min(1, "Title is required."),
    category: z.string().trim().optional(),
  }),
  z.object({
    type: z.literal("TEXT"),
    title: z.string().trim().min(1, "Title is required."),
    text: z.string().trim().min(1, "Text is required."),
    category: z.string().trim().optional(),
  }),
]);

export const askSchema = z.object({
  question: z.string().trim().min(1, "Question is required."),
});

export const chatSchema = z.object({
  message: z.string().trim().min(1, "Message is required."),
  chatSessionId: z.string().trim().optional(),
});

export const chatSessionSchema = z.object({
  title: z.string().trim().optional(),
});
