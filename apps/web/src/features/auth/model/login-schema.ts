import { z } from "zod";

export const loginSchema = z.object({
  email: z
    .email("Enter a valid email address")
    .max(254, "Email must be 254 characters or fewer"),
  password: z
    .string()
    .min(1, "Enter your password")
    .max(72, "Password must be 72 characters or fewer"),
});

export type LoginFormValues = z.infer<typeof loginSchema>;
