import { describe, expect, it } from "vitest";
import { dateOnlyToUtc } from "@/modules/members/normalize";
import { eventScheduleEnd, latestEventEnd } from "./schedule-time";
import { timeOnlyToUtc } from "./serializers";

describe("event schedule end", () => {
  it("menggabungkan tanggal dan jam selesai sebagai WIB", () => {
    const end = eventScheduleEnd({
      scheduleDate: dateOnlyToUtc("2026-12-05"),
      endTime: timeOnlyToUtc("10:30"),
    });

    expect(end.toISOString()).toBe("2026-12-05T03:30:00.000Z");
  });

  it("memilih jadwal dengan akhir paling lambat", () => {
    const latest = latestEventEnd([
      {
        scheduleDate: dateOnlyToUtc("2026-12-05"),
        endTime: timeOnlyToUtc("09:00"),
      },
      {
        scheduleDate: dateOnlyToUtc("2026-12-06"),
        endTime: timeOnlyToUtc("08:00"),
      },
      {
        scheduleDate: dateOnlyToUtc("2026-12-05"),
        endTime: timeOnlyToUtc("20:00"),
      },
    ]);

    expect(latest?.toISOString()).toBe("2026-12-06T01:00:00.000Z");
  });

  it("mengembalikan null bila tidak ada jadwal", () => {
    expect(latestEventEnd([])).toBeNull();
  });
});
