import { formatDateOnly } from "@/modules/members/normalize";
import { formatTimeOnly } from "./serializers";

export type ScheduleTime = {
  scheduleDate: Date;
  endTime: Date;
};

/**
 * Menggabungkan tanggal dan jam selesai jadwal WIB menjadi instant absolut.
 * Kolom tanggal disimpan sebagai date-only UTC dan jam sebagai time-only UTC.
 */
export function eventScheduleEnd(schedule: ScheduleTime): Date {
  return new Date(
    `${formatDateOnly(schedule.scheduleDate)}T${formatTimeOnly(schedule.endTime)}:00+07:00`,
  );
}

export function latestEventEnd(schedules: ScheduleTime[]): Date | null {
  let latest: Date | null = null;

  for (const schedule of schedules) {
    const end = eventScheduleEnd(schedule);

    if (Number.isNaN(end.getTime())) {
      continue;
    }

    if (!latest || end > latest) {
      latest = end;
    }
  }

  return latest;
}
