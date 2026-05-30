"use server";

import { randomBytes } from "node:crypto";
import { hash } from "bcryptjs";
import { z } from "zod";
import { createUser, findUserByEmail } from "../../server/users/user-store";
import { sendVerificationEmail } from "../../server/email/send-verification-email";

const registerInputSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(8),
  name: z.string().trim().min(1)
});

export async function registerWithPasswordAction(input: z.infer<typeof registerInputSchema>) {
  const validated = registerInputSchema.parse(input);
  const existingUser = await findUserByEmail(validated.email);

  if (existingUser) {
    return {
      error: "An account with this email already exists."
    };
  }

  const passwordHash = await hash(validated.password, 12);
  const emailVerificationToken = randomBytes(32).toString("hex");
  const emailVerificationExpiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24);

  const createdUser = await createUser({
    email: validated.email,
    name: validated.name,
    passwordHash,
    emailVerificationToken,
    emailVerificationExpiresAt
  });

  await sendVerificationEmail({
    email: createdUser.email,
    name: createdUser.name,
    token: emailVerificationToken
  });

  return {
    error: ""
  };
}
