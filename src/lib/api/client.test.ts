import { afterEach, describe, expect, it, vi } from "vitest";
import { client } from "./client";
import { ApiError } from "./errors";

function mockFetch(status: number, body: unknown) {
  const fetchMock = vi.fn().mockResolvedValue(
    new Response(body === undefined ? null : JSON.stringify(body), { status }),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => vi.unstubAllGlobals());

describe("client", () => {
  it("fills path params and query, and returns data", async () => {
    const fetchMock = mockFetch(200, { slug: "js" });
    const result = await client<{ "200": { slug: string } }>({
      method: "GET",
      url: "/api/v1/catalog/courses/{slug}",
      path: { slug: "js basics" },
      query: { locale: "ky", empty: undefined },
    });
    const url = fetchMock.mock.calls[0][0] as URL;
    expect(url.pathname).toBe("/api/v1/catalog/courses/js%20basics");
    expect(url.search).toBe("?locale=ky");
    expect(result.data).toEqual({ slug: "js" });
  });

  it("rejects with ApiError carrying the API code", async () => {
    mockFetch(403, { code: "COURSE_NOT_PURCHASED", message: "x" });
    await expect(
      client({ method: "GET", url: "/api/v1/x", throwOnError: true }),
    ).rejects.toMatchObject({ status: 403, code: "COURSE_NOT_PURCHASED" });
  });

  it("returns the error instead of throwing when throwOnError is false", async () => {
    mockFetch(404, { code: "NOT_FOUND", message: "x" });
    const result = await client<{ "200": unknown }, false>({
      method: "GET",
      url: "/api/v1/x",
      throwOnError: false,
    });
    expect(result.error).toBeInstanceOf(ApiError);
    expect(result.error?.code).toBe("NOT_FOUND");
  });

  it("sends JSON bodies with a content type and the session cookie in the browser", async () => {
    const fetchMock = mockFetch(204, undefined);
    await client({ method: "POST", url: "/api/v1/x", body: { a: 1 } });
    const init = fetchMock.mock.calls[0][1] as RequestInit;
    expect(new Headers(init.headers).get("Content-Type")).toBe("application/json");
    expect(init.body).toBe('{"a":1}');
    expect(init.credentials).toBe("include");
  });
});
