export type PaymentProvider = "sslcommerz" | "bkash" | "nagad";

export interface CheckoutSessionInput {
  provider: PaymentProvider;
  schoolId: string;
  amountPaisa: number;
  gatewayRef: string;
  description: string;
  returnUrl: string;
  cancelUrl: string;
}

export interface CheckoutSessionResult {
  ok: boolean;
  redirectUrl?: string;
  error?: string;
}

export interface VerifyPaymentResult {
  verified: boolean;
  providerTxId?: string;
  error?: string;
}

/**
 * Provider-agnostic payment gateway adapter.
 * Connect real merchant credentials (SSLCommerz / bKash / Nagad) in server env
 * before enabling `SiteConfig.enableOnlinePayments`.
 */
export async function initiateGatewayCheckout(
  input: CheckoutSessionInput
): Promise<CheckoutSessionResult> {
  if (!Number.isInteger(input.amountPaisa) || input.amountPaisa <= 0) {
    return { ok: false, error: "Amount must be a positive integer in paisa." };
  }

  return {
    ok: false,
    error: `Payment provider "${input.provider}" is not configured yet. Set merchant credentials in environment variables to enable live checkout.`,
  };
}

export async function verifyGatewayTransaction(
  provider: PaymentProvider,
  gatewayRef: string
): Promise<VerifyPaymentResult> {
  if (!gatewayRef.trim()) {
    return { verified: false, error: "Missing gateway reference." };
  }

  return {
    verified: false,
    error: `Verification adapter for "${provider}" requires live merchant credentials.`,
  };
}
