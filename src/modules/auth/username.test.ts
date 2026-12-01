import { describe, expect, it } from "vitest";
import { usernameBase } from "./username-base";

describe("usernameBase", () => {
  it("memakai dua kata pertama", () => {
    expect(usernameBase("Budi Santoso")).toBe("budi-santoso");
    expect(usernameBase("Pdt. Yohanes Widodo")).toBe("pdt-yohanes");
  });

  it("menangani nama satu kata dan diakritik", () => {
    expect(usernameBase("Sukarno")).toBe("sukarno");
    expect(usernameBase("José María")).toBe("jose-maria");
  });

  it("memberi suffix untuk kata terlarang", () => {
    expect(usernameBase("admin")).toBe("admin-2");
    expect(usernameBase("root")).toBe("root-2");
  });
});
