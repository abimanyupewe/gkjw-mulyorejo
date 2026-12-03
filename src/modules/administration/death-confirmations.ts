import type { Prisma } from "@/generated/prisma/client";
import { ApiError } from "@/lib/api/errors";

export type DeathConfirmationInput = {
  memberId: string;
  deathDate: Date;
  deathPlace?: string | null;
  cause?: string | null;
  documentNumber?: string | null;
  notes?: string | null;
  confirmedByName: string;
  confirmedByRelation?: string | null;
  confirmedBy: string;
  administrationId?: string | null;
};

export async function createDeathConfirmation(
  tx: Prisma.TransactionClient,
  input: DeathConfirmationInput,
) {
  const existing = await tx.deathConfirmation.findUnique({
    where: { memberId: input.memberId },
    select: { id: true },
  });

  if (existing) {
    throw new ApiError(
      409,
      "MBR_DEATH_ALREADY_CONFIRMED",
      "Konfirmasi kematian untuk anggota ini sudah ada.",
    );
  }

  return tx.deathConfirmation.create({
    data: {
      memberId: input.memberId,
      administrationId: input.administrationId ?? null,
      deathDate: input.deathDate,
      deathPlace: input.deathPlace ?? null,
      cause: input.cause ?? null,
      documentNumber: input.documentNumber ?? null,
      confirmedByName: input.confirmedByName,
      confirmedByRelation: input.confirmedByRelation ?? null,
      confirmedBy: input.confirmedBy,
      confirmedAt: new Date(),
      statusAppliedAt: new Date(),
      notes: input.notes ?? null,
    },
  });
}
