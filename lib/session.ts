import "server-only";

import { headers } from "next/headers";
import { getAuth, isAuthenticationConfigured } from "@/lib/auth";

export async function getCurrentSession() {
  const requestHeaders = await headers();
  if (!isAuthenticationConfigured()) return null;

  return getAuth().api.getSession({
    headers: requestHeaders,
  });
}