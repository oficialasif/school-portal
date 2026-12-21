export type DispatchChannel = "sms" | "email";

export interface DispatchMessageInput {
  channel: DispatchChannel;
  recipient: string;
  subject?: string;
  body: string;
}

export interface DispatchResult {
  sent: boolean;
  provider: string;
  error?: string;
}

/**
 * Provider-agnostic SMS / Email dispatcher.
 * When external credentials are absent, safely reports unconfigured status
 * instead of silently dropping or faking delivery.
 */
export async function dispatchExternalNotification(
  input: DispatchMessageInput
): Promise<DispatchResult> {
  if (!input.recipient.trim() || !input.body.trim()) {
    return { sent: false, provider: "none", error: "Recipient and message body are required." };
  }

  if (input.channel === "sms" && !process.env.SMS_API_KEY) {
    return {
      sent: false,
      provider: "sms-unconfigured",
      error: "SMS_API_KEY is not configured in environment variables.",
    };
  }

  if (input.channel === "email" && !process.env.SMTP_HOST) {
    return {
      sent: false,
      provider: "email-unconfigured",
      error: "SMTP_HOST is not configured in environment variables.",
    };
  }

  return {
    sent: false,
    provider: `${input.channel}-adapter-pending`,
    error: "Wire your chosen SMS/Email HTTP SDK inside lib/notifications/dispatch.ts.",
  };
}
