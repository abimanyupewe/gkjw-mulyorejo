import { calculateAge, formatDateOnly, maskNik } from "./normalize";

type MemberCategoryLike = {
  id: string;
  code: string;
  name: string;
  description: string | null;
  isActive: boolean;
  sortOrder: number;
};

type MemberContactLike = {
  type: "PHONE" | "EMAIL" | "WHATSAPP";
  value: string;
  isPrimary: boolean;
};

type MemberFamilyLike = {
  role: "HEAD" | "SPOUSE" | "CHILD" | "OTHER";
  family: {
    id: string;
    familyNumber: string;
    name: string;
    status: "ACTIVE" | "INACTIVE";
    addressStreet: string | null;
    addressRt: string | null;
    addressRw: string | null;
    addressVillage: string | null;
    addressDistrict: string | null;
    addressCity: string | null;
    addressProvince: string | null;
    addressPostalCode: string | null;
  };
};

type MemberLike = {
  id: string;
  memberNumber: string;
  fullName: string;
  gender: "MALE" | "FEMALE";
  birthPlace: string | null;
  birthDate: Date | null;
  nik: string | null;
  photoUrl: string | null;
  status: "ACTIVE" | "INACTIVE" | "TRANSFERRED" | "DECEASED";
  addressStreet: string | null;
  addressRt: string | null;
  addressRw: string | null;
  addressVillage: string | null;
  addressDistrict: string | null;
  addressCity: string | null;
  addressProvince: string | null;
  addressPostalCode: string | null;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
  category: MemberCategoryLike;
  contacts?: MemberContactLike[];
  familyMemberships?: MemberFamilyLike[];
  createdByUser?: {
    id: string;
    fullName: string;
  };
};

function addressOf(member: MemberLike) {
  return {
    street: member.addressStreet,
    rt: member.addressRt,
    rw: member.addressRw,
    village: member.addressVillage,
    district: member.addressDistrict,
    city: member.addressCity,
    province: member.addressProvince,
    postalCode: member.addressPostalCode,
  };
}

function hasAddress(member: MemberLike): boolean {
  return Object.values(addressOf(member)).some((value) => value !== null);
}

function activeFamily(member: MemberLike): MemberFamilyLike | null {
  return (
    member.familyMemberships?.find(
      (membership) => membership.family.status === "ACTIVE",
    ) ?? null
  );
}

function familySummary(membership: MemberFamilyLike | null) {
  if (!membership) {
    return null;
  }

  return {
    id: membership.family.id,
    familyNumber: membership.family.familyNumber,
    name: membership.family.name,
    role: membership.role,
  };
}

function familyAddress(membership: MemberFamilyLike | null) {
  if (!membership) {
    return null;
  }

  const address = {
    street: membership.family.addressStreet,
    rt: membership.family.addressRt,
    rw: membership.family.addressRw,
    village: membership.family.addressVillage,
    district: membership.family.addressDistrict,
    city: membership.family.addressCity,
    province: membership.family.addressProvince,
    postalCode: membership.family.addressPostalCode,
  };

  return Object.values(address).some((value) => value !== null) ? address : null;
}

export function toMemberList(member: MemberLike) {
  return {
    id: member.id,
    memberNumber: member.memberNumber,
    fullName: member.fullName,
    gender: member.gender,
    birthDate: member.birthDate ? formatDateOnly(member.birthDate) : null,
    age: calculateAge(member.birthDate),
    nik: maskNik(member.nik),
    category: {
      id: member.category.id,
      code: member.category.code,
      name: member.category.name,
    },
    status: member.status,
    family: familySummary(activeFamily(member)),
    updatedAt: member.updatedAt.toISOString(),
  };
}

export function toMemberDetail(member: MemberLike) {
  const membership = activeFamily(member);
  return {
    id: member.id,
    memberNumber: member.memberNumber,
    fullName: member.fullName,
    gender: member.gender,
    birthPlace: member.birthPlace,
    birthDate: member.birthDate ? formatDateOnly(member.birthDate) : null,
    age: calculateAge(member.birthDate),
    nik: maskNik(member.nik),
    category: {
      id: member.category.id,
      code: member.category.code,
      name: member.category.name,
    },
    status: member.status,
    contacts:
      member.contacts?.map((contact) => ({
        type: contact.type,
        value: contact.value,
        isPrimary: contact.isPrimary,
      })) ?? [],
    address: hasAddress(member) ? addressOf(member) : null,
    familyAddress: hasAddress(member) ? null : familyAddress(membership),
    family: familySummary(membership),
    photoUrl: member.photoUrl,
    notes: member.notes,
    createdBy: member.createdByUser ?? null,
    createdAt: member.createdAt.toISOString(),
    updatedAt: member.updatedAt.toISOString(),
  };
}

export function toMemberCategory(category: MemberCategoryLike & { _count?: { members: number } }) {
  return {
    id: category.id,
    code: category.code,
    name: category.name,
    description: category.description,
    isActive: category.isActive,
    sortOrder: category.sortOrder,
    memberCount: category._count?.members ?? 0,
  };
}

export function toStatusHistory(item: {
  id: string;
  fromStatus: "ACTIVE" | "INACTIVE" | "TRANSFERRED" | "DECEASED" | null;
  toStatus: "ACTIVE" | "INACTIVE" | "TRANSFERRED" | "DECEASED";
  effectiveDate: Date;
  reason: string | null;
  createdAt: Date;
  actor?: { id: string; fullName: string } | null;
}) {
  return {
    id: item.id,
    effectiveDate: formatDateOnly(item.effectiveDate),
    fromStatus: item.fromStatus,
    toStatus: item.toStatus,
    reason: item.reason,
    actor: item.actor ?? null,
    createdAt: item.createdAt.toISOString(),
  };
}

export function toChurchTransfer(item: {
  id: string;
  direction: "IN" | "OUT";
  churchName: string;
  transferDate: Date;
  letterNumber: string | null;
  notes: string | null;
  createdAt: Date;
  actor?: { id: string; fullName: string } | null;
}) {
  return {
    id: item.id,
    direction: item.direction,
    churchName: item.churchName,
    transferDate: formatDateOnly(item.transferDate),
    letterNumber: item.letterNumber,
    notes: item.notes,
    actor: item.actor ?? null,
    createdAt: item.createdAt.toISOString(),
  };
}
