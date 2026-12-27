import { NextResponse } from "next/server";

// For the runner self-check only: sets a fake HttpOnly session cookie, like the real API will do after login.
// The runner self-check then proves the sandbox cannot use or read it. Not available in production.
export function GET() {
  if (process.env.NODE_ENV === "production")
    return new NextResponse(null, { status: 404 });
  const response = NextResponse.json({ ok: true });
  response.cookies.set("runner_session", "S3CR3T_SESSION", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
  });
  return response;
}
