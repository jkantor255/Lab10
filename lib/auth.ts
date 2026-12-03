import "server-only";

import { prismaAdapter } from "@better-auth/prisma-adapter";
import { betterAuth } from "better-auth";
import { prisma } from "@/lib/db";

const requiredAuthEnvironment = [
  "BETTER_AUTH_URL",
  "BETTER_AUTH_SECRET",
  "GITHUB_CLIENT_ID",
  "GITHUB_CLIENT_SECRET",
] as const;

function requireEnvironment(name: (typeof requiredAuthEnvironment)[number]) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required authentication setting: ${name}`);
  }
  return value;
}

export function isAuthenticationConfigured(): boolean {
  const url = process.env.BETTER_AUTH_URL;
  const secret = process.env.BETTER_AUTH_SECRET;
  let validUrl = false;

  if (url) {
    try {
      const parsed = new URL(url);
      validUrl = parsed.protocol === "http:" || parsed.protocol === "https:";
    } catch {
      validUrl = false;
    }
  }

  return (
    validUrl &&
    requiredAuthEnvironment.every((name) => {
      const value = process.env[name];
      return typeof value === "string" && value.trim().length > 0;
    }) &&
    (secret?.trim().length ?? 0) >= 32
  );
}

function createAuth() {
  return betterAuth({
    baseURL: requireEnvironment("BETTER_AUTH_URL"),
    secret: requireEnvironment("BETTER_AUTH_SECRET"),
    database: prismaAdapter(prisma, { provider: "postgresql" }),
    socialProviders: {
      github: {
        clientId: requireEnvironment("GITHUB_CLIENT_ID"),
        clientSecret: requireEnvironment("GITHUB_CLIENT_SECRET"),
        scope: ["user:email"],
      },
    },
    session: {
      cookieCache: { enabled: false },
    },
  });
}

let authInstance: ReturnType<typeof createAuth> | undefined;

export function getAuth(): ReturnType<typeof createAuth> {
  if (!isAuthenticationConfigured()) {
    throw new Error(
      "Configure BETTER_AUTH_URL, a 32-character BETTER_AUTH_SECRET and GitHub OAuth credentials.",
    );
  }

  if (!authInstance) authInstance = createAuth();

  return authInstance;
}