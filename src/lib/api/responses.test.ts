import { describe, expect, it } from "vitest";
import { ApiError } from "./errors";
import { errorResponse, getRequestId, successResponse } from "./responses";

describe("API responses", () => {
  it("memakai request id dari header", () => {
    const request = new Request("http://localhost/api/v1/health", {
      headers: { "x-request-id": "req_test" },
    });

    expect(getRequestId(request)).toBe("req_test");
  });

  it("membuat response sukses dengan envelope data", async () => {
    const response = successResponse({ status: "ok" }, { requestId: "req_test" });
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(response.headers.get("x-request-id")).toBe("req_test");
    expect(body).toEqual({ data: { status: "ok" } });
  });

  it("membuat response error tanpa membocorkan detail internal", async () => {
    const response = errorResponse(
      new ApiError(422, "VALIDATION_ERROR", "Input tidak valid.", { field: "email" }),
      "req_test",
    );
    const body = await response.json();

    expect(response.status).toBe(422);
    expect(body).toEqual({
      error: {
        code: "VALIDATION_ERROR",
        message: "Input tidak valid.",
        details: { field: "email" },
        requestId: "req_test",
      },
    });
  });
});
