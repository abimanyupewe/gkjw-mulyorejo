import { describe, expect, it } from "vitest";
import { maskIp } from "./ip-format";

describe("maskIp", () => {
  it("menyamarkan IPv4 dan IPv6", () => {
    expect(maskIp("192.168.10.20")).toBe("192.168.xxx.xxx");
    expect(maskIp("2001:db8:85a3:8d3:1319:8a2e:370:7334")).toBe(
      "2001:db8:85a3:8d3::",
    );
  });

  it("mengembalikan null untuk nilai kosong atau tidak valid", () => {
    expect(maskIp(null)).toBeNull();
    expect(maskIp("bukan-ip")).toBeNull();
  });
});
