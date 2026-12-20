"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status-badge";
import {
  createFeeCategoryAction,
  createInvoiceAction,
  recordPaymentAction,
  voidInvoiceAction,
} from "@/modules/finance/actions";
import { formatBdtFromPaisa } from "@/lib/utils/money";

interface StudentOption {
  id: string;
  label: string;
}

interface CategoryOption {
  id: string;
  name: string;
  amountPaisa: number;
}

interface InvoiceRow {
  id: string;
  invoiceNumber: string;
  studentName: string;
  studentCode: string;
  periodLabel: string;
  amountPaisa: number;
  paidPaisa: number;
  status: string;
}

export function AccountantWorkspace({
  students,
  categories,
  invoices,
}: {
  students: StudentOption[];
  categories: CategoryOption[];
  invoices: InvoiceRow[];
}) {
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const [catName, setCatName] = useState("");
  const [catAmount, setCatAmount] = useState("2400");

  const [studentId, setStudentId] = useState(students[0]?.id ?? "");
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const [periodLabel, setPeriodLabel] = useState("December 2026");

  const [payAmountMap, setPayAmountMap] = useState<Record<string, string>>({});
  const [payMethod, setPayMethod] = useState<"CASH" | "BANK" | "MFS">("CASH");

  const inputClass =
    "h-9 rounded-lg border border-input bg-background px-3 text-[13px] text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring";

  const run = async (fn: () => Promise<{ ok: boolean; error?: string }>, okText: string) => {
    setBusy(true);
    setMsg(null);
    const res = await fn();
    setBusy(false);
    if (!res.ok) {
      setMsg({ type: "err", text: res.error ?? "Failed" });
      return false;
    }
    setMsg({ type: "ok", text: okText });
    return true;
  };

  return (
    <div className="space-y-6">
      {msg && (
        <div
          className={`rounded-lg border px-4 py-2.5 text-[13px] ${
            msg.type === "ok"
              ? "border-primary/25 bg-brand-soft/60 text-foreground"
              : "border-destructive/25 bg-destructive/5 text-destructive"
          }`}
        >
          {msg.text}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-border bg-card p-5 space-y-4">
          <h2 className="text-[14px] font-medium text-foreground">Fee categories</h2>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await run(
                () => createFeeCategoryAction({ name: catName, amountBdt: Number(catAmount) }),
                "Fee category created"
              );
              if (ok) setCatName("");
            }}
            className="flex flex-wrap gap-2"
          >
            <input value={catName} onChange={(e) => setCatName(e.target.value)} placeholder="Monthly tuition" required className={`${inputClass} flex-1 min-w-[160px]`} />
            <input type="number" min={1} value={catAmount} onChange={(e) => setCatAmount(e.target.value)} placeholder="BDT" required className={`${inputClass} w-28 font-mono`} />
            <Button type="submit" disabled={busy} size="sm" className="h-9">Add</Button>
          </form>
          {categories.length > 0 && (
            <ul className="divide-y divide-border border-t border-border pt-2">
              {categories.map((c) => (
                <li key={c.id} className="flex items-center justify-between py-2 text-[13px]">
                  <span className="text-foreground">{c.name}</span>
                  <span className="font-mono tabular-nums text-muted-foreground">
                    {formatBdtFromPaisa(c.amountPaisa)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-border bg-card p-5 space-y-4">
          <h2 className="text-[14px] font-medium text-foreground">Create invoice</h2>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await run(
                () => createInvoiceAction({ studentId, categoryId, periodLabel }),
                "Invoice generated"
              );
            }}
            className="grid grid-cols-1 gap-2.5 sm:grid-cols-2"
          >
            <select value={studentId} onChange={(e) => setStudentId(e.target.value)} required className={inputClass}>
              <option value="">Select student</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>{s.label}</option>
              ))}
            </select>
            <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} required className={inputClass}>
              <option value="">Fee category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name} ({formatBdtFromPaisa(c.amountPaisa)})</option>
              ))}
            </select>
            <input value={periodLabel} onChange={(e) => setPeriodLabel(e.target.value)} placeholder="December 2026" required className={inputClass} />
            <Button type="submit" disabled={busy || !studentId || !categoryId} size="sm" className="h-9">
              Generate invoice
            </Button>
          </form>
        </section>
      </div>

      <section id="invoices" className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-3.5">
          <h2 className="text-[14px] font-medium text-foreground">Invoices & payments</h2>
          <select
            value={payMethod}
            onChange={(e) => setPayMethod(e.target.value as typeof payMethod)}
            className="h-8 rounded-md border border-input bg-background px-2 font-mono text-[12px]"
          >
            <option value="CASH">Cash</option>
            <option value="BANK">Bank</option>
            <option value="MFS">MFS</option>
          </select>
        </div>

        {invoices.length === 0 ? (
          <div className="px-5 py-6 text-[13px] text-muted-foreground">
            No invoices created yet
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="border-b border-border text-[12px] text-muted-foreground">
                  <th className="px-5 py-2.5 font-normal">Invoice</th>
                  <th className="px-5 py-2.5 font-normal">Student</th>
                  <th className="px-5 py-2.5 font-normal">Period</th>
                  <th className="px-5 py-2.5 text-right font-normal">Total</th>
                  <th className="px-5 py-2.5 text-right font-normal">Paid</th>
                  <th className="px-5 py-2.5 font-normal">Status</th>
                  <th className="px-5 py-2.5 text-right font-normal">Collect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {invoices.map((inv) => {
                  const dueBdt = (inv.amountPaisa - inv.paidPaisa) / 100;
                  return (
                    <tr key={inv.id}>
                      <td className="px-5 py-3 font-mono text-[12px] text-muted-foreground">{inv.invoiceNumber}</td>
                      <td className="px-5 py-3">
                        <div className="font-medium text-foreground">{inv.studentName}</div>
                        <div className="font-mono text-[11px] text-muted-foreground">{inv.studentCode}</div>
                      </td>
                      <td className="px-5 py-3 text-muted-foreground">{inv.periodLabel}</td>
                      <td className="px-5 py-3 text-right font-mono tabular-nums">{formatBdtFromPaisa(inv.amountPaisa)}</td>
                      <td className="px-5 py-3 text-right font-mono tabular-nums text-muted-foreground">{formatBdtFromPaisa(inv.paidPaisa)}</td>
                      <td className="px-5 py-3">
                        <StatusBadge label={inv.status.charAt(0) + inv.status.slice(1).toLowerCase()} />
                      </td>
                      <td className="px-5 py-3 text-right">
                        {inv.status === "PAID" || inv.status === "VOID" ? (
                          <span className="font-mono text-[11px] text-muted-foreground">
                            {inv.status === "VOID" ? "Voided" : "Settled"}
                          </span>
                        ) : (
                          <div className="flex items-center justify-end gap-1.5">
                            <input
                              type="number"
                              min={1}
                              max={dueBdt}
                              placeholder={String(dueBdt)}
                              value={payAmountMap[inv.id] ?? ""}
                              onChange={(e) =>
                                setPayAmountMap((prev) => ({ ...prev, [inv.id]: e.target.value }))
                              }
                              className="h-8 w-20 rounded-md border border-input bg-background px-2 font-mono text-[12px] tabular-nums"
                            />
                            <Button
                              type="button"
                              size="sm"
                              disabled={busy}
                              onClick={() => {
                                const amt = Number(payAmountMap[inv.id] || dueBdt);
                                run(
                                  () =>
                                    recordPaymentAction({
                                      invoiceId: inv.id,
                                      amountBdt: amt,
                                      method: payMethod,
                                    }),
                                  `Payment recorded (${payMethod})`
                                );
                              }}
                            >
                              Pay
                            </Button>
                            {inv.paidPaisa === 0 && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  run(() => voidInvoiceAction({ invoiceId: inv.id }), "Invoice voided")
                                }
                                className="ml-1 text-[11px] text-muted-foreground hover:text-destructive"
                              >
                                Void
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
