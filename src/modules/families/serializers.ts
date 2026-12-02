import { calculateAge, formatDateOnly } from "@/modules/members/normalize";

type FamilyStatus = "ACTIVE" | "INACTIVE";
type FamilyRole = "HEAD" | "SPOUSE" | "CHILD" | "OTHER";

type FamilyMemberLike = {
  id: string;
  familyId: string;
  memberId: string;
  role: FamilyRole;
  joinedAt: Date;
  leftAt: Date | null;
  reason: string | null;
  member: {
    id: string;
    memberNumber: string;
    fullName: string;
    status: "ACTIVE" | "INACTIVE" | "TRANSFERRED" | "DECEASED";
    birthDate: Date | null;
  };
};

type FamilyDetailLike = {
  id: string;
  familyNumber: string;
  name: string;
  headMemberId: string;
  addressStreet: string | null;
  addressRt: string | null;
  addressRw: string | null;
  addressVillage: string | null;
  addressDistrict: string | null;
  addressCity: string | null;
  addressProvince: string | null;
  addressPostalCode: string | null;
  phone: string | null;
  status: FamilyStatus;
  createdAt: Date;
  updatedAt: Date;
  headMember: {
    id: string;
    memberNumber: string;
    fullName: string;
    status: "ACTIVE" | "INACTIVE" | "TRANSFERRED" | "DECEASED";
  };
  members: FamilyMemberLike[];
};

export type FamilyListRow = {
  id: string;
  familyNumber: string;
  name: string;
  headMemberId: string;
  headFullName: string;
  headMemberNumber: string;
  activeMemberCount: number | bigint;
  addressCity: string | null;
  addressProvince: string | null;
  status: FamilyStatus;
  createdAt: Date;
  updatedAt: Date;
};

function addressOf(family: FamilyDetailLike) {
  return {
    street: family.addressStreet,
    rt: family.addressRt,
    rw: family.addressRw,
    village: family.addressVillage,
    district: family.addressDistrict,
    city: family.addressCity,
    province: family.addressProvince,
    postalCode: family.addressPostalCode,
  };
}

function hasAddress(family: FamilyDetailLike): boolean {
  return Object.values(addressOf(family)).some((value) => value !== null);
}

export function toFamilyList(family: FamilyListRow) {
  return {
    id: family.id,
    familyNumber: family.familyNumber,
    name: family.name,
    headMember: {
      id: family.headMemberId,
      fullName: family.headFullName,
      memberNumber: family.headMemberNumber,
    },
    activeMemberCount: Number(family.activeMemberCount),
    address: {
      city: family.addressCity,
      province: family.addressProvince,
    },
    status: family.status,
    updatedAt: family.updatedAt.toISOString(),
  };
}

export function toFamilyDetail(family: FamilyDetailLike) {
  const activeMembers = family.members.filter((member) => member.leftAt === null);
  const history = family.members
    .filter((member) => member.leftAt !== null)
    .sort((left, right) => {
      const leftDate = left.leftAt?.getTime() ?? 0;
      const rightDate = right.leftAt?.getTime() ?? 0;
      return rightDate - leftDate;
    });

  return {
    id: family.id,
    familyNumber: family.familyNumber,
    name: family.name,
    headMemberId: family.headMemberId,
    headMember: {
      id: family.headMember.id,
      fullName: family.headMember.fullName,
      memberNumber: family.headMember.memberNumber,
      status: family.headMember.status,
    },
    headAssigned: activeMembers.some(
      (member) =>
        member.memberId === family.headMemberId && member.role === "HEAD",
    ),
    status: family.status,
    address: hasAddress(family) ? addressOf(family) : null,
    phone: family.phone,
    members: activeMembers
      .sort((left, right) => {
        if (left.role === "HEAD" && right.role !== "HEAD") {
          return -1;
        }

        if (right.role === "HEAD" && left.role !== "HEAD") {
          return 1;
        }

        return left.joinedAt.getTime() - right.joinedAt.getTime();
      })
      .map(toFamilyMember),
    history: history.map((member) => ({
      memberId: member.memberId,
      fullName: member.member.fullName,
      memberNumber: member.member.memberNumber,
      role: member.role,
      joinedAt: formatDateOnly(member.joinedAt),
      leftAt: member.leftAt ? formatDateOnly(member.leftAt) : null,
      reason: member.reason,
    })),
    createdAt: family.createdAt.toISOString(),
    updatedAt: family.updatedAt.toISOString(),
  };
}

export function toFamilyMember(member: FamilyMemberLike) {
  return {
    memberId: member.memberId,
    fullName: member.member.fullName,
    memberNumber: member.member.memberNumber,
    memberStatus: member.member.status,
    role: member.role,
    joinedAt: formatDateOnly(member.joinedAt),
    age: calculateAge(member.member.birthDate),
    leftAt: member.leftAt ? formatDateOnly(member.leftAt) : null,
    reason: member.reason,
  };
}

export function toFamilyMembership(member: {
  id: string;
  familyId: string;
  memberId: string;
  role: FamilyRole;
  joinedAt: Date;
  leftAt: Date | null;
  reason: string | null;
}) {
  return {
    id: member.id,
    familyId: member.familyId,
    memberId: member.memberId,
    role: member.role,
    joinedAt: formatDateOnly(member.joinedAt),
    leftAt: member.leftAt ? formatDateOnly(member.leftAt) : null,
    reason: member.reason,
  };
}

export function toFamilyStatus(family: {
  id: string;
  status: FamilyStatus;
  updatedAt: Date;
}) {
  return {
    id: family.id,
    status: family.status,
    updatedAt: family.updatedAt.toISOString(),
  };
}
