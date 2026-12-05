import { env } from "@/lib/env";

type SendEmailInput = {
  to: string;
  subject: string;
  html: string;
  text?: string;
};

export type SendEmailResult = {
  ok: boolean;
  providerMessageId?: string;
  errorCode?: string;
  error?: string;
};

function trimError(value: string): string {
  return value.replace(/[\r\n]+/g, " ").slice(0, 500);
}

export async function sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: env.EMAIL_FROM,
        to: [input.to],
        subject: input.subject,
        html: input.html,
        ...(input.text ? { text: input.text } : {}),
        ...(env.EMAIL_REPLY_TO ? { reply_to: env.EMAIL_REPLY_TO } : {}),
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(5_000),
    });

    if (!response.ok) {
      return {
        ok: false,
        errorCode: "EMAIL_PROVIDER_ERROR",
        error: trimError(`Resend HTTP ${response.status}`),
      };
    }

    const payload = (await response.json().catch(() => null)) as
      | { id?: unknown }
      | null;
    const providerMessageId =
      payload && typeof payload.id === "string" ? payload.id.slice(0, 200) : undefined;

    return { ok: true, providerMessageId };
  } catch (error) {
    const isAbort =
      error instanceof Error &&
      (error.name === "AbortError" || error.name === "TimeoutError");

    return {
      ok: false,
      errorCode: isAbort ? "EMAIL_PROVIDER_TIMEOUT" : "EMAIL_PROVIDER_UNAVAILABLE",
      error: trimError(
        error instanceof Error ? error.message : "Email gagal dikirim.",
      ),
    };
  }
}
