import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../src/generated/prisma/client";
import { env } from "../../src/lib/env";
import {
  administrationTypeSeedData,
  memberCategorySeedData,
  ministryCategorySeedData,
  organizationPositionSeedData,
  permissionSeedData,
  roleSeedData,
  worshipCategorySeedData,
} from "./data";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: env.DATABASE_URL }),
});

function timeOnlyToUtc(value: string): Date {
  return new Date(`1970-01-01T${value}:00.000Z`);
}

function splitPermissionCode(code: string): { module: string; action: string } {
  const separator = code.indexOf(".");

  if (separator <= 0) {
    throw new Error(`Kode permission tidak valid: ${code}`);
  }

  return {
    module: code.slice(0, separator),
    action: code.slice(separator + 1),
  };
}

async function main(): Promise<void> {
  const roleByCode = new Map<string, { id: string }>();
  const permissionByCode = new Map<string, { id: string }>();

  await prisma.$transaction(
    async (tx) => {
      for (const role of roleSeedData) {
        const saved = await tx.role.upsert({
          where: { code: role.code },
          create: {
            code: role.code,
            name: role.name,
            description: role.description,
            isSystem: role.isSystem,
          },
          update: {
            name: role.name,
            description: role.description,
            isSystem: role.isSystem,
          },
        });

        roleByCode.set(saved.code, saved);
      }

      for (const permission of permissionSeedData) {
        const { module, action } = splitPermissionCode(permission.code);
        const saved = await tx.permission.upsert({
          where: { code: permission.code },
          create: {
            code: permission.code,
            module,
            action,
            description: permission.description,
          },
          update: {
            module,
            action,
            description: permission.description,
          },
        });

        permissionByCode.set(saved.code, saved);
      }

      await tx.rolePermission.deleteMany({
        where: {
          role: {
            code: {
              in: roleSeedData.map((role) => role.code),
            },
          },
        },
      });

      const rolePermissions = permissionSeedData.flatMap((permission) => {
        const savedPermission = permissionByCode.get(permission.code);

        if (!savedPermission) {
          throw new Error(
            `Permission tidak ditemukan setelah upsert: ${permission.code}`,
          );
        }

        return permission.roles.map((roleCode) => {
          const savedRole = roleByCode.get(roleCode);

          if (!savedRole) {
            throw new Error(`Role tidak ditemukan setelah upsert: ${roleCode}`);
          }

          return {
            roleId: savedRole.id,
            permissionId: savedPermission.id,
          };
        });
      });

      if (rolePermissions.length > 0) {
        await tx.rolePermission.createMany({
          data: rolePermissions,
          skipDuplicates: true,
        });
      }

      for (const category of memberCategorySeedData) {
        await tx.memberCategory.upsert({
          where: { code: category.code },
          create: {
            code: category.code,
            name: category.name,
            description: category.description,
            sortOrder: category.sortOrder,
          },
          update: {
            name: category.name,
            description: category.description,
            sortOrder: category.sortOrder,
          },
        });
      }

      for (const type of administrationTypeSeedData) {
        await tx.administrationType.upsert({
          where: { code: type.code },
          create: {
            code: type.code,
            name: type.name,
            description: type.description,
            requiresNumber: type.requiresNumber,
            sortOrder: type.sortOrder,
          },
          update: {
            name: type.name,
            description: type.description,
            requiresNumber: type.requiresNumber,
            sortOrder: type.sortOrder,
          },
        });
      }

      for (const category of ministryCategorySeedData) {
        await tx.ministryCategory.upsert({
          where: { code: category.code },
          create: {
            code: category.code,
            name: category.name,
            description: category.description,
            sortOrder: category.sortOrder,
          },
          update: {
            name: category.name,
            description: category.description,
            sortOrder: category.sortOrder,
          },
        });
      }

      for (const category of worshipCategorySeedData) {
        await tx.worshipCategory.upsert({
          where: { code: category.code },
          create: {
            code: category.code,
            name: category.name,
            description: category.description,
            defaultDay: category.defaultDay,
            defaultTime: timeOnlyToUtc(category.defaultTime),
            sortOrder: category.sortOrder,
          },
          update: {
            name: category.name,
            description: category.description,
            defaultDay: category.defaultDay,
            defaultTime: timeOnlyToUtc(category.defaultTime),
            sortOrder: category.sortOrder,
          },
        });
      }

      for (const position of organizationPositionSeedData) {
        await tx.organizationPosition.upsert({
          where: { code: position.code },
          create: {
            code: position.code,
            name: position.name,
            description: position.description,
            level: position.level,
            maxHolders: position.maxHolders,
            isPublic: position.isPublic,
            sortOrder: position.sortOrder,
          },
          update: {
            name: position.name,
            description: position.description,
            level: position.level,
            maxHolders: position.maxHolders,
            isPublic: position.isPublic,
            sortOrder: position.sortOrder,
          },
        });
      }
    },
    { maxWait: 10_000, timeout: 30_000 },
  );

  console.log(
    `Seed selesai: ${roleSeedData.length} role, ${permissionSeedData.length} permission, ${memberCategorySeedData.length} kategori anggota, ${administrationTypeSeedData.length} jenis administrasi, ${ministryCategorySeedData.length} kategori komisi, ${worshipCategorySeedData.length} kategori ibadah, ${organizationPositionSeedData.length} posisi organisasi.`,
  );
}

main()
  .catch((error: unknown) => {
    console.error("Seed gagal", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
