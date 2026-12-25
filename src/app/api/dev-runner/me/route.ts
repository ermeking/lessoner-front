import { NextResponse, type NextRequest } from "next/server";

// For the runner self-check only: stands in for `GET /api/v1/auth/me`. Returns the "user" only to a request
// that carries the fake session cookie. No CORS headers on purpose, as on the real API.
export function GET(request: NextRequest) {
  if (process.env.NODE_ENV === "production")
    return new NextResponse(null, { status: 404 });
  const session = request.cookies.get("runner_session")?.value;
  if (session !== "S3CR3T_SESSION")
    return NextResponse.json({ code: "UNAUTHORIZED" }, { status: 401 });
  return NextResponse.json({
    email: "student@example.com",
    secret: "S3CR3T_ME",
  });
}
