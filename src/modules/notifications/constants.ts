export const NOTIFICATION_CHANNELS = ["IN_APP", "EMAIL"] as const;
export type NotificationChannel = (typeof NOTIFICATION_CHANNELS)[number];

export const NOTIFICATION_PRIORITIES = ["NORMAL", "CRITICAL"] as const;
export type NotificationPriority = (typeof NOTIFICATION_PRIORITIES)[number];

export const NOTIFICATION_RECIPIENT_TYPES = [
  "ALL_CMS",
  "ROLE",
  "USERS",
  "MANDATORY",
] as const;
export type NotificationRecipientType =
  (typeof NOTIFICATION_RECIPIENT_TYPES)[number];

export const NOTIFICATION_DELIVERY_STATUSES = [
  "PENDING",
  "SENT",
  "FAILED",
  "SKIPPED",
] as const;
export type NotificationDeliveryStatus =
  (typeof NOTIFICATION_DELIVERY_STATUSES)[number];

export const NOTIFICATION_EVENT_TYPES = [
  "BACKUP_FAILED",
  "RESTORE_FAILED",
  "SYSTEM_ERROR_REPEATED",
  "ACCOUNT_INVITED",
  "PASSWORD_RESET",
  "ROLE_CHANGED",
  "WORSHIP_SCHEDULE_UPDATED",
  "WORSHIP_SCHEDULE_CANCELLED",
  "EVENT_PUBLISHED",
  "EVENT_SCHEDULE_UPDATED",
  "EVENT_CANCELLED",
  "EVENT_PARTICIPANT_SCHEDULE_CHANGED",
  "EVENT_PARTICIPANT_CANCELLED",
  "EVENT_REGISTRATION_CONFIRMED",
  "EVENT_PARTICIPANT_CONFIRMED",
  "CONTACT_MESSAGE_RECEIVED",
  "REPORT_READY",
  "MANUAL",
] as const;
export type NotificationEventType = (typeof NOTIFICATION_EVENT_TYPES)[number];

export const PARTICIPANT_EVENT_TYPES: ReadonlySet<NotificationEventType> = new Set([
  "EVENT_PARTICIPANT_SCHEDULE_CHANGED",
  "EVENT_PARTICIPANT_CANCELLED",
  "EVENT_REGISTRATION_CONFIRMED",
  "EVENT_PARTICIPANT_CONFIRMED",
]);

export const PREFERENCE_EVENT_TYPES = NOTIFICATION_EVENT_TYPES.filter(
  (eventType) =>
    eventType !== "MANUAL" && !PARTICIPANT_EVENT_TYPES.has(eventType),
);

export const MANDATORY_EVENT_TYPES: ReadonlySet<NotificationEventType> = new Set([
  "BACKUP_FAILED",
  "RESTORE_FAILED",
  "SYSTEM_ERROR_REPEATED",
  "ACCOUNT_INVITED",
  "PASSWORD_RESET",
  "ROLE_CHANGED",
]);

export const OPTIONAL_EVENT_TYPES = NOTIFICATION_EVENT_TYPES.filter(
  (eventType) => !MANDATORY_EVENT_TYPES.has(eventType) && eventType !== "MANUAL",
);

export const EVENT_TEMPLATE_CODE: Record<NotificationEventType, string> = {
  BACKUP_FAILED: "BACKUP_FAILED",
  RESTORE_FAILED: "RESTORE_FAILED",
  SYSTEM_ERROR_REPEATED: "SYSTEM_ERROR_REPEATED",
  ACCOUNT_INVITED: "ACCOUNT_INVITED",
  PASSWORD_RESET: "PASSWORD_RESET",
  ROLE_CHANGED: "ROLE_CHANGED",
  WORSHIP_SCHEDULE_UPDATED: "WORSHIP_UPDATED",
  WORSHIP_SCHEDULE_CANCELLED: "WORSHIP_CANCELLED",
  EVENT_PUBLISHED: "EVENT_PUBLISHED",
  EVENT_SCHEDULE_UPDATED: "EVENT_UPDATED",
  EVENT_CANCELLED: "EVENT_CANCELLED",
  EVENT_PARTICIPANT_SCHEDULE_CHANGED: "EVENT_PARTICIPANT_SCHEDULE_CHANGED",
  EVENT_PARTICIPANT_CANCELLED: "EVENT_PARTICIPANT_CANCELLED",
  EVENT_REGISTRATION_CONFIRMED: "EVENT_REGISTRATION_CONFIRMED",
  EVENT_PARTICIPANT_CONFIRMED: "EVENT_PARTICIPANT_CONFIRMED",
  CONTACT_MESSAGE_RECEIVED: "CONTACT_RECEIVED",
  REPORT_READY: "REPORT_READY",
  MANUAL: "MANUAL",
};

export const TEMPLATE_VARIABLES = [
  "actorName",
  "eventType",
  "entityType",
  "entityName",
  "action",
  "occurredAt",
  "link",
  "churchName",
  "recipientName",
] as const;
export type TemplateVariable = (typeof TEMPLATE_VARIABLES)[number];

export const MAX_RECIPIENTS = 500;
export const MAX_MANUAL_RECIPIENTS_WITHOUT_CONFIRM = 100;
export const MAX_MANUAL_DUPLICATE_WINDOW_MS = 10 * 60 * 1000;
export const CHURCH_NAME = "GKJW Jemaat Mulyorejo";

export const EMAIL_RETRY_BACKOFF_MINUTES = [1, 5, 30] as const;
export const EMAIL_MAX_ATTEMPTS = 4;

export const NOTIFICATION_RATE_LIMITS = {
  read: 300,
  markRead: 120,
  manual: 10,
  testEmail: 5,
  mutate: 60,
} as const;

export function isNotificationEventType(
  value: string,
): value is NotificationEventType {
  return (NOTIFICATION_EVENT_TYPES as readonly string[]).includes(value);
}

export function isMandatoryEvent(eventType: NotificationEventType): boolean {
  return MANDATORY_EVENT_TYPES.has(eventType);
}

export function isNotificationChannel(value: string): value is NotificationChannel {
  return (NOTIFICATION_CHANNELS as readonly string[]).includes(value);
}
