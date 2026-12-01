import { expect, test } from "@playwright/test";

test("health endpoint merespons dengan envelope sukses", async ({ request }) => {
  const response = await request.get("/api/v1/health");

  expect(response.ok()).toBe(true);
  const body = await response.json();

  expect(body).toMatchObject({
    data: {
      status: "ok",
      service: "gkjw-mulyorejo",
    },
  });
});
