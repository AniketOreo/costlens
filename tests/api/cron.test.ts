import { expect, it } from "vitest";
import { isCronRequest } from "@/lib/api/cron";

const request = (authorization?: string) =>
  new Request("http://localhost:3000/api/cron/daily", { headers: authorization ? { authorization } : {} });

it("runs the daily job only for the holder of the secret", () => {
  expect(isCronRequest(request("Bearer s3cret"), "s3cret")).toBe(true);
  expect(isCronRequest(request("Bearer wrong"), "s3cret")).toBe(false);
  expect(isCronRequest(request(), "s3cret")).toBe(false);
  // With no secret set, "Bearer undefined" must not get in.
  expect(isCronRequest(request("Bearer undefined"), undefined)).toBe(false);
});
