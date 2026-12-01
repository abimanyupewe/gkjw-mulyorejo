import { z } from "zod";

const fullNameSchema = z
  .string()
  .trim()
  .min(2, "Nama lengkap minimal 2 karakter.")
  .max(100, "Nama lengkap maksimal 100 karakter.")
  .regex(
    /^[\p{L}\p{M} .,'’-]+$/u,
    "Nama lengkap hanya boleh memuat huruf, spasi, titik, koma, apostrof, dan tanda hubung.",
  )
  .refine(
    (value) => (value.match(/\p{L}/gu)?.length ?? 0) >= 2,
    "Nama lengkap minimal memuat 2 huruf.",
  );

const emailSchema = z
  .string()
  .trim()
  .max(254, "Email maksimal 254 karakter.")
  .email("Format email tidak valid.")
  .transform((value) => value.toLowerCase());

const phoneSchema = z
  .string()
  .trim()
  .max(20, "Nomor telepon maksimal 20 karakter.")
  .refine(
    (value) => /^[+0-9 -]+$/.test(value),
    "Nomor telepon hanya boleh memuat angka, spasi, tanda hubung, dan awalan +62.",
  )
  .optional();

const roleIdsSchema = z
  .array(z.string().uuid("Role tidak valid."))
  .min(1, "Pilih minimal satu role.")
  .max(5, "Maksimal 5 role per akun.");

const reasonSchema = z
  .string()
  .trim()
  .min(10, "Alasan minimal 10 karakter.")
  .max(200, "Alasan maksimal 200 karakter.");

const expectedUpdatedAtSchema = z
  .string()
  .datetime({ message: "expectedUpdatedAt harus berupa tanggal ISO 8601." })
  .optional();

const passwordSchema = z
  .string()
  .min(12, "Password minimal 12 karakter.")
  .max(128, "Password maksimal 128 karakter.")
  .regex(/[A-Za-z]/, "Password harus memuat huruf.")
  .regex(/[0-9]/, "Password harus memuat angka.");

function withPasswordConfirmation<T extends z.ZodRawShape>(shape: T) {
  return z
    .object(shape)
    .strict()
    .refine(
      (value) => {
        const fields = value as Record<string, unknown>;
        return fields.password === fields.passwordConfirmation;
      },
      {
        message: "Konfirmasi password tidak sama.",
        path: ["passwordConfirmation"],
      },
    );
}

export const loginSchema = z
  .object({
    identifier: z
      .string()
      .trim()
      .min(3, "Username atau email wajib diisi.")
      .max(254, "Username atau email maksimal 254 karakter."),
    password: z
      .string()
      .min(1, "Password wajib diisi.")
      .max(128, "Password maksimal 128 karakter."),
  })
  .strict();

export const activateSchema = withPasswordConfirmation({
  token: z.string().min(1, "Token aktivasi wajib diisi."),
  password: passwordSchema,
  passwordConfirmation: z.string().min(1, "Konfirmasi password wajib diisi."),
});

export const forgotPasswordSchema = z
  .object({
    email: emailSchema,
  })
  .strict();

export const resetPasswordSchema = withPasswordConfirmation({
  token: z.string().min(1, "Token reset wajib diisi."),
  password: passwordSchema,
  passwordConfirmation: z.string().min(1, "Konfirmasi password wajib diisi."),
});

export const changePasswordSchema = withPasswordConfirmation({
  currentPassword: z.string().min(1, "Password saat ini wajib diisi.").max(128),
  password: passwordSchema,
  passwordConfirmation: z.string().min(1, "Konfirmasi password wajib diisi."),
});

export const userCreateSchema = z
  .object({
    fullName: fullNameSchema,
    email: emailSchema,
    phone: phoneSchema,
    roleIds: roleIdsSchema,
  })
  .strict();

export const userUpdateSchema = z
  .object({
    fullName: fullNameSchema.optional(),
    email: emailSchema.optional(),
    phone: phoneSchema,
    expectedUpdatedAt: expectedUpdatedAtSchema,
  })
  .strict()
  .refine(
    (value) =>
      value.fullName !== undefined ||
      value.email !== undefined ||
      value.phone !== undefined,
    { message: "Tidak ada data yang diubah.", path: ["_root"] },
  );

export const deactivateUserSchema = z
  .object({
    reason: reasonSchema,
  })
  .strict();

export const assignRolesSchema = z
  .object({
    roleIds: roleIdsSchema,
    reason: reasonSchema,
    expectedUpdatedAt: expectedUpdatedAtSchema,
  })
  .strict();

export const userListQuerySchema = z
  .object({
    search: z.string().trim().max(100).optional(),
    status: z.enum(["PENDING_ACTIVATION", "ACTIVE", "INACTIVE"]).optional(),
    roleCode: z.string().trim().max(50).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    sort: z.enum(["fullName", "username", "createdAt", "lastLoginAt"]).default("createdAt"),
    order: z.enum(["asc", "desc"]).default("desc"),
  })
  .strict();

export const loginHistoryQuerySchema = z
  .object({
    result: z.enum(["SUCCESS", "FAILED", "BLOCKED"]).optional(),
    dateFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Format dateFrom harus YYYY-MM-DD.").optional(),
    dateTo: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Format dateTo harus YYYY-MM-DD.").optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict();

export const roleCreateSchema = z
  .object({
    code: z
      .string()
      .trim()
      .regex(/^[a-z][a-z0-9_]{2,49}$/, "Kode role harus snake_case 3–50 karakter."),
    name: z.string().trim().min(2, "Nama role minimal 2 karakter.").max(100),
    description: z.string().trim().max(255).optional(),
    permissionCodes: z
      .array(z.string().trim().min(1))
      .min(1, "Pilih minimal satu permission.")
      .max(200),
  })
  .strict();

export const roleUpdateSchema = z
  .object({
    name: z.string().trim().min(2).max(100).optional(),
    description: z.string().trim().max(255).optional(),
    permissionCodes: z.array(z.string().trim().min(1)).min(1).max(200).optional(),
    expectedUpdatedAt: expectedUpdatedAtSchema,
  })
  .strict()
  .refine(
    (value) =>
      value.name !== undefined ||
      value.description !== undefined ||
      value.permissionCodes !== undefined,
    { message: "Tidak ada data yang diubah.", path: ["_root"] },
  );

export type LoginInput = z.infer<typeof loginSchema>;
export type ActivateInput = z.infer<typeof activateSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type UserCreateInput = z.infer<typeof userCreateSchema>;
export type UserUpdateInput = z.infer<typeof userUpdateSchema>;
export type DeactivateUserInput = z.infer<typeof deactivateUserSchema>;
export type AssignRolesInput = z.infer<typeof assignRolesSchema>;
export type UserListQuery = z.infer<typeof userListQuerySchema>;
export type LoginHistoryQuery = z.infer<typeof loginHistoryQuerySchema>;
export type RoleCreateInput = z.infer<typeof roleCreateSchema>;
export type RoleUpdateInput = z.infer<typeof roleUpdateSchema>;
