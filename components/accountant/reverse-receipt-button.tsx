"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { reversePaymentAction } from "@/modules/finance/actions";

export function ReverseReceiptButton({ paymentId }: { paymentId: string }) {
  const [busy, setBusy] = useState(false);

  const handleReverse = async () => {
    setBusy(true);
    await reversePaymentAction({ paymentId, reason: "Accountant reversal" });
    setBusy(false);
  };

  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      disabled={busy}
      onClick={handleReverse}
      className="print:hidden h-7 px-2 text-[11px]"
    >
      Reverse
    </Button>
  );
}
