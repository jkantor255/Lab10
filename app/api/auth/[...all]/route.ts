import { toNextJsHandler } from "better-auth/next-js";
import { getAuth, isAuthenticationConfigured } from "@/lib/auth";

type AuthMethod = "GET" | "POST";

function createHandler(method: AuthMethod) {
  return async function handleAuthRequest(request: Request): Promise<Response> {
    if (!isAuthenticationConfigured()) {
      return Response.json(
        { error: "Authentication is not configured." },
        { status: 503 },
      );
    }

    return toNextJsHandler(getAuth())[method](request);
  };
}

export const GET = createHandler("GET");
export const POST = createHandler("POST");