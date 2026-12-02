import { describe, expect, it } from "vitest";
import { AUDIT_ACTIONS, isAuditAction } from "./actions";

describe("audit actions", () => {
  it("mengenali action yang terdaftar", () => {
    expect(isAuditAction("AUTH_LOGIN_SUCCESS")).toBe(true);
    expect(isAuditAction("AUDIT_LOG_EXPORTED")).toBe(true);
  });

  it("menolak action yang tidak terdaftar", () => {
    expect(isAuditAction("AUTH_LOGIN_MAGIC")).toBe(false);
    expect(isAuditAction("member_updated")).toBe(false);
  });

  it("tidak memiliki action duplikat", () => {
    expect(new Set(AUDIT_ACTIONS).size).toBe(AUDIT_ACTIONS.length);
  });
});
