import { describe, expect, it } from "vitest";
import { ApiError, isApiError } from "./errors";

describe("ApiError.fromResponse", () => {
  it("reads code, message and details from an API error body", () => {
    const error = ApiError.fromResponse(400, {
      code: "VALIDATION_ERROR",
      message: "VALIDATION_ERROR",
      details: [{ field: "locale", rule: "isEnum" }],
    });
    expect(isApiError(error)).toBe(true);
    expect(error.status).toBe(400);
    expect(error.code).toBe("VALIDATION_ERROR");
    expect(error.details).toEqual([{ field: "locale", rule: "isEnum" }]);
  });

  it("turns a body without a code into INTERNAL_ERROR", () => {
    expect(ApiError.fromResponse(502, "Bad Gateway").code).toBe("INTERNAL_ERROR");
    expect(ApiError.fromResponse(500, undefined).code).toBe("INTERNAL_ERROR");
  });
});
