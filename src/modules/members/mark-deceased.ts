import type { Prisma } from "@/generated/prisma/client";
import { createDeathConfirmation } from "@/modules/administration/death-confirmations";
import {
  closeActiveMembershipForMember,
  type FamilyClosure,
} from "@/modules/families/service";
import {
  closeMemberMemberships,
  type MinistryClosure,
} from "@/modules/ministries/service";
import { dateOnlyToUtc } from "./normalize";

export type MarkDeceasedInput = {
  memberId: string;
  statusFrom: "ACTIVE" | "INACTIVE" | "TRANSFERRED" | "DECEASED";
  effectiveDate: string;
  reason: string;
  deathDate: string;
  deathPlace?: string | null;
  cause?: string | null;
  documentNumber?: string | null;
  notes?: string | null;
  confirmedByName: string;
  confirmedByRelation?: string | null;
  confirmedBy: string;
  administrationId?: string | null;
};

export type MarkDeceasedResult = {
  familyClosures: FamilyClosure[];
  ministryClosures: MinistryClosure[];
  confirmationId: string;
  confirmedAt: Date;
};

export async function markMemberDeceased(
  tx: Prisma.TransactionClient,
  input: MarkDeceasedInput,
): Promise<MarkDeceasedResult> {
  const familyClosures: FamilyClosure[] = [];
  const ministryClosures: MinistryClosure[] = [];

  const familyClosure = await closeActiveMembershipForMember(tx, {
    memberId: input.memberId,
    leftAt: input.effectiveDate,
    reason: input.reason,
    actorId: input.confirmedBy,
  });

  if (familyClosure) {
    familyClosures.push(familyClosure);
  }

  ministryClosures.push(
    ...(await closeMemberMemberships(tx, {
      memberId: input.memberId,
      effectiveDate: input.effectiveDate,
      reason: input.reason,
      actorId: input.confirmedBy,
    })),
  );

  const confirmation = await createDeathConfirmation(tx, {
    memberId: input.memberId,
    deathDate: dateOnlyToUtc(input.deathDate),
    deathPlace: input.deathPlace ?? null,
    cause: input.cause ?? null,
    documentNumber: input.documentNumber ?? null,
    notes: input.notes ?? null,
    confirmedByName: input.confirmedByName,
    confirmedByRelation: input.confirmedByRelation ?? null,
    confirmedBy: input.confirmedBy,
    administrationId: input.administrationId ?? null,
  });

  await tx.member.update({
    where: { id: input.memberId },
    data: { status: "DECEASED", updatedBy: input.confirmedBy },
  });

  await tx.memberStatusHistory.create({
    data: {
      memberId: input.memberId,
      fromStatus: input.statusFrom,
      toStatus: "DECEASED",
      effectiveDate: dateOnlyToUtc(input.effectiveDate),
      reason: input.reason,
      actorId: input.confirmedBy,
    },
  });

  return {
    familyClosures,
    ministryClosures,
    confirmationId: confirmation.id,
    confirmedAt: confirmation.confirmedAt,
  };
}
