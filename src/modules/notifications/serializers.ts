export function maskEmail(email: string | null): string | null {
  if (!email) {
    return null;
  }

  const atIndex = email.indexOf("@");

  if (atIndex <= 0) {
    return "***";
  }

  return `${email.slice(0, 1)}***@${email.slice(atIndex + 1)}`;
}

export function toNotificationItem(item: {
  readAt: Date | null;
  notification: {
    id: string;
    eventType: string;
    title: string;
    body: string;
    linkUrl: string | null;
    priority: string;
    createdAt: Date;
  };
}) {
  return {
    id: item.notification.id,
    eventType: item.notification.eventType,
    title: item.notification.title,
    body: item.notification.body,
    linkUrl: item.notification.linkUrl,
    priority: item.notification.priority,
    isRead: item.readAt !== null,
    createdAt: item.notification.createdAt.toISOString(),
    readAt: item.readAt?.toISOString() ?? null,
  };
}

export function toTemplateSummary(item: {
  id: string;
  code: string;
  channel: string;
  name: string;
  subject: string | null;
  isActive: boolean;
  isMandatory: boolean;
  updatedAt: Date;
}) {
  return {
    id: item.id,
    code: item.code,
    channel: item.channel,
    name: item.name,
    subject: item.subject,
    isActive: item.isActive,
    isMandatory: item.isMandatory,
    updatedAt: item.updatedAt.toISOString(),
  };
}

export function toTemplateDetail(item: {
  id: string;
  code: string;
  channel: string;
  name: string;
  subject: string | null;
  body: string;
  isActive: boolean;
  isMandatory: boolean;
  createdAt: Date;
  updatedAt: Date;
  revisions?: Array<{ revisionNumber: number }>;
}) {
  return {
    ...toTemplateSummary(item),
    body: item.body,
    createdAt: item.createdAt.toISOString(),
    latestRevision: item.revisions?.[0]?.revisionNumber ?? 0,
  };
}

export function toTemplateRevision(item: {
  id: string;
  revisionNumber: number;
  subject: string | null;
  body: string;
  createdAt: Date;
  changedBy?: { fullName: string } | null;
}) {
  return {
    id: item.id,
    revisionNumber: item.revisionNumber,
    subject: item.subject,
    body: item.body,
    changedBy: item.changedBy?.fullName ?? "Sistem",
    createdAt: item.createdAt.toISOString(),
  };
}

export function toRule(item: {
  id: string;
  eventType: string;
  name: string;
  isActive: boolean;
  isMandatory: boolean;
  channels: string[];
  recipientType: string;
  roleCodes: string[];
  userIds: string[];
  conditions: unknown;
  updatedAt: Date;
}) {
  return {
    id: item.id,
    eventType: item.eventType,
    name: item.name,
    isActive: item.isActive,
    isMandatory: item.isMandatory,
    channels: item.channels,
    recipientType: item.recipientType,
    roleCodes: item.roleCodes,
    userIds: item.userIds,
    conditions: item.conditions ?? {},
    updatedAt: item.updatedAt.toISOString(),
  };
}

export function toDeliveryLog(item: {
  id: string;
  notificationId: string;
  channel: string;
  status: string;
  attempts: number;
  errorCode: string | null;
  createdAt: Date;
  sentAt: Date | null;
  lastAttemptAt: Date | null;
  recipient: { userLabel: string; userEmail: string | null };
  notification: { eventType: string };
}) {
  return {
    id: item.id,
    notificationId: item.notificationId,
    eventType: item.notification.eventType,
    channel: item.channel,
    status: item.status,
    attempts: item.attempts,
    userLabel: item.recipient.userLabel,
    emailMasked: maskEmail(item.recipient.userEmail),
    errorCode: item.errorCode,
    createdAt: item.createdAt.toISOString(),
    lastAttemptAt: item.lastAttemptAt?.toISOString() ?? null,
    sentAt: item.sentAt?.toISOString() ?? null,
  };
}
