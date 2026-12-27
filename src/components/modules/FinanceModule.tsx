import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Download,
  Printer,
  CheckCircle2,
  CreditCard,
  Sparkles,
  Send,
  IndianRupee,
  Wallet,
  ShieldCheck,
} from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import type { FeeInvoice } from '../../types/school';
import { Button, Field, Modal, PageHeader, StatusText, Surface, inputClass } from '../ui/Primitives';
import { StudentAvatar } from '../ui/SchoolLogo';
import { exportToCsv, formatCurrency, formatDate } from '../../lib/utils';

type PaymentMode = 'full' | 'partial' | 'advance';
type PaymentMethod = 'UPI' | 'NetBanking' | 'Card' | 'Cash';

interface AdvisorMsg {
  role: 'user' | 'assistant';
  text: string;
}

export function FinanceModule() {
  const { data, activeRole, onboardingProfile, updateData, notify } = useSchool();
  const [receipt, setReceipt] = useState<FeeInvoice | null>(null);
  const [payTarget, setPayTarget] = useState<FeeInvoice | null>(null);
  const [statusFilter, setStatusFilter] = useState('All');

  // Advance / Custom Payment modal state
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('full');
  const [method, setMethod] = useState<PaymentMethod>('UPI');
  const [customAmount, setCustomAmount] = useState<number>(0);
  const [extraAdvance, setExtraAdvance] = useState<number>(15000);
  const [discountInput, setDiscountInput] = useState<number>(0);
  const [upiRef, setUpiRef] = useState<string>('');

  // Real Gemini AI Fee Advisor state
  const [advisorOpen, setAdvisorOpen] = useState(false);
  const [advisorInput, setAdvisorInput] = useState('');
  const [advisorLoading, setAdvisorLoading] = useState(false);
  const [advisorMsgs, setAdvisorMsgs] = useState<AdvisorMsg[]>([
    {
      role: 'assistant',
      text: 'Namaste! I am your AI Fee Advisor for VidyaSagar International Academy. Ask me to analyze overdue INR invoices, suggest advance payment plans, or draft polite parent WhatsApp reminders.',
    },
  ]);

  const canManage = activeRole === 'admin';
  const linkedId =
    onboardingProfile?.studentId ||
    (activeRole === 'parent' ? data.students[1]?.id : activeRole === 'student' ? data.students[0]?.id : undefined);

  const baseFees =
    activeRole === 'parent' || activeRole === 'student'
      ? data.fees.filter((f) => f.studentId === linkedId)
      : data.fees;

  const visibleFees = statusFilter === 'All' ? baseFees : baseFees.filter((f) => f.status === statusFilter);

  const totalCollected = baseFees.reduce((s, f) => s + f.paidAmount, 0);
  const totalOutstanding = baseFees.reduce(
    (s, f) => s + Math.max(0, f.amount - f.discount - f.paidAmount + f.lateFee),
    0,
  );
  const totalAdvanceCredit = baseFees.reduce((s, f) => s + (f.advanceCredit || 0), 0);
  const overdueCount = baseFees.filter((f) => f.status === 'Overdue').length;

  const studentAvatarMap = useMemo(() => {
    const map = new Map<string, string | undefined>();
    data.students.forEach((s) => map.set(s.id, s.avatar));
    return map;
  }, [data.students]);

  const openPaymentModal = (inv: FeeInvoice, defaultMode: PaymentMode = 'full') => {
    const dueNow = Math.max(0, inv.amount - inv.discount - inv.paidAmount + inv.lateFee);
    setPayTarget(inv);
    setPaymentMode(defaultMode);
    setMethod('UPI');
    setCustomAmount(Math.max(1000, Math.round(dueNow / 2)));
    setExtraAdvance(15000);
    setDiscountInput(inv.discount || 0);
    setUpiRef(`UPI-${Date.now().toString().slice(-6)}`);
  };

  const targetBaseDue = payTarget
    ? Math.max(0, payTarget.amount - discountInput - payTarget.paidAmount + payTarget.lateFee)
    : 0;

  const computedPayNow = !payTarget
    ? 0
    : paymentMode === 'full'
      ? targetBaseDue
      : paymentMode === 'partial'
        ? Math.min(Math.max(0, customAmount), targetBaseDue)
        : targetBaseDue + Math.max(0, extraAdvance);

  const computedAdvanceAdded =
    paymentMode === 'advance' ? Math.max(0, extraAdvance) : 0;

  const handleConfirmPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payTarget) return;
    const today = new Date().toISOString().slice(0, 10);
    const totalDueAfterDiscount = Math.max(0, payTarget.amount - discountInput + payTarget.lateFee);
    const nextPaid = payTarget.paidAmount + Math.min(computedPayNow, Math.max(0, totalDueAfterDiscount - payTarget.paidAmount));
    const nextAdvance = (payTarget.advanceCredit || 0) + computedAdvanceAdded;
    const nextStatus: FeeInvoice['status'] =
      nextPaid >= totalDueAfterDiscount ? 'Paid' : nextPaid > 0 ? 'Partial' : payTarget.status;

    const updated: FeeInvoice = {
      ...payTarget,
      discount: discountInput,
      paidAmount: nextPaid,
      advanceCredit: nextAdvance,
      paidDate: today,
      paymentMethod: method,
      status: nextStatus,
    };

    updateData(
      (prev) => ({
        ...prev,
        fees: prev.fees.map((f) => (f.id === payTarget.id ? updated : f)),
        students: prev.students.map((s) =>
          s.id === payTarget.studentId
            ? { ...s, feeStatus: nextStatus === 'Paid' ? 'Paid' : nextStatus === 'Partial' ? 'Pending' : s.feeStatus }
            : s,
        ),
        workflowLogs: [
          {
            id: `wl-${Date.now()}`,
            workflowId: 'wf-14',
            workflowName: paymentMode === 'advance' ? 'Advance fee credit receipt' : 'Verified payment receipt',
            triggerEvent: `${method} payment: ${payTarget.invoiceNo}`,
            status: 'Completed',
            summary: `Collected ${formatCurrency(computedPayNow)}${computedAdvanceAdded > 0 ? ` (includes ${formatCurrency(computedAdvanceAdded)} next-term advance)` : ''} from ${payTarget.studentName}.`,
            timestamp: `${today} ${new Date().toTimeString().slice(0, 5)}`,
          },
          ...prev.workflowLogs,
        ],
      }),
      'finance',
      {
        module: 'Finance',
        action: paymentMode === 'advance' ? 'Recorded advance fee payment' : 'Recorded fee payment',
        target: payTarget.invoiceNo,
      },
    );

    setPayTarget(null);
    setReceipt(updated);
    notify(
      computedAdvanceAdded > 0
        ? `Paid ${formatCurrency(computedPayNow)} including ${formatCurrency(computedAdvanceAdded)} advance credit.`
        : `Payment of ${formatCurrency(computedPayNow)} recorded via ${method}.`,
      'success',
    );
  };

  const askAiFeeAdvisor = async (promptText: string) => {
    const q = promptText.trim();
    if (!q || advisorLoading) return;
    setAdvisorInput('');
    const nextHistory: AdvisorMsg[] = [...advisorMsgs, { role: 'user', text: q }];
    setAdvisorMsgs(nextHistory);
    setAdvisorLoading(true);

    const feeContext = [
      `School: ${data.school.name} (INR Currency)`,
      `Total Collected: ${formatCurrency(totalCollected)}`,
      `Total Outstanding: ${formatCurrency(totalOutstanding)}`,
      `Advance Credits Held: ${formatCurrency(totalAdvanceCredit)}`,
      `Overdue Count: ${overdueCount}`,
      `Invoices:\n${baseFees
        .map(
          (f) =>
            `- ${f.invoiceNo} | ${f.studentName} (${f.className}) | ${f.title} | Net: ${formatCurrency(
              Math.max(0, f.amount - f.discount + f.lateFee),
            )} | Paid: ${formatCurrency(f.paidAmount)} | Advance: ${formatCurrency(
              f.advanceCredit || 0,
            )} | Status: ${f.status} | Due: ${f.dueDate}`,
        )
        .join('\n')}`,
    ].join('\n');

    try {
      const res = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: q,
          role: activeRole,
          schoolName: data.school.name,
          contextSummary: feeContext,
          history: nextHistory.slice(-6),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'AI Fee Advisor unavailable');
      setAdvisorMsgs((prev) => [...prev, { role: 'assistant', text: json.reply }]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to reach AI advisor';
      setAdvisorMsgs((prev) => [...prev, { role: 'assistant', text: `Error: ${msg}` }]);
      notify(msg, 'error');
    } finally {
      setAdvisorLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        meta="Module 10 · INR Ledger, Advance Credits, UPI Receipts & AI Advisor"
        title="Finance & Advance Fees"
        subtitle="Accept full, partial, or advance next-term tuition in INR (₹), issue GST-ready digital receipts, and consult the AI Fee Advisor."
        actions={
          <>
            <Button variant="outline" onClick={() => setAdvisorOpen(true)}>
              <Sparkles className="h-4 w-4 text-[var(--color-primary)]" />
              AI Fee Advisor
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                exportToCsv(
                  'schoolnex-fee-ledger-inr.csv',
                  visibleFees.map((f) => ({
                    Invoice: f.invoiceNo,
                    Student: f.studentName,
                    Class: f.className,
                    Title: f.title,
                    AmountINR: f.amount,
                    DiscountINR: f.discount,
                    PaidINR: f.paidAmount,
                    AdvanceCreditINR: f.advanceCredit || 0,
                    LateFeeINR: f.lateFee,
                    Method: f.paymentMethod || '',
                    DueDate: f.dueDate,
                    Status: f.status,
                  })),
                );
                notify('Exported INR fee ledger CSV.', 'success');
              }}
            >
              <Download className="h-4 w-4" />
              Export Ledger
            </Button>
          </>
        }
      />

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Surface elevated3d className="p-5">
          <div className="flex items-center justify-between text-xs text-[var(--color-text-secondary)]">
            <span>Total Collected</span>
            <IndianRupee className="h-4 w-4 text-[var(--color-success)]" />
          </div>
          <p className="text-2xl sm:text-3xl font-bold font-display tabular-nums mt-2 text-[var(--color-success)]">
            {formatCurrency(totalCollected)}
          </p>
        </Surface>
        <Surface elevated3d className="p-5">
          <div className="flex items-center justify-between text-xs text-[var(--color-text-secondary)]">
            <span>Outstanding Balance</span>
            <CreditCard className="h-4 w-4 text-[var(--color-primary)]" />
          </div>
          <p className="text-2xl sm:text-3xl font-bold font-display tabular-nums mt-2">
            {formatCurrency(totalOutstanding)}
          </p>
        </Surface>
        <Surface elevated3d className="p-5">
          <div className="flex items-center justify-between text-xs text-[var(--color-text-secondary)]">
            <span>Advance Term Credits</span>
            <Wallet className="h-4 w-4 text-indigo-500" />
          </div>
          <p className="text-2xl sm:text-3xl font-bold font-display tabular-nums mt-2 text-indigo-600 dark:text-indigo-400">
            {formatCurrency(totalAdvanceCredit)}
          </p>
        </Surface>
        <Surface elevated3d className="p-5">
          <div className="flex items-center justify-between text-xs text-[var(--color-text-secondary)]">
            <span>Overdue Invoices</span>
            <ShieldCheck className="h-4 w-4 text-[var(--color-danger)]" />
          </div>
          <p className="text-2xl sm:text-3xl font-bold font-display tabular-nums mt-2 text-[var(--color-danger)]">
            {overdueCount}
          </p>
        </Surface>
      </div>

      <div className="flex items-center gap-1 p-1 bg-[var(--color-surface-secondary)] rounded-[var(--radius-small)] w-fit flex-wrap">
        {['All', 'Paid', 'Pending', 'Partial', 'Overdue'].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`px-3 py-1.5 text-xs font-medium rounded-[6px] transition-all cursor-pointer ${
              statusFilter === st
                ? 'bg-[var(--color-surface)] text-[var(--color-text-primary)] shadow-xs'
                : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      <Surface elevated3d className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--color-border)] text-left text-xs font-medium text-[var(--color-text-secondary)] bg-[var(--color-surface-secondary)]/50">
              <th className="py-3 px-4">Invoice</th>
              <th className="py-3 px-4">Student</th>
              <th className="py-3 px-4">Description</th>
              <th className="py-3 px-4 text-right">Net Payable</th>
              <th className="py-3 px-4 text-right">Paid</th>
              <th className="py-3 px-4 text-right">Advance</th>
              <th className="py-3 px-4">Due Date</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-border)]">
            {visibleFees.map((inv) => {
              const net = Math.max(0, inv.amount - inv.discount + inv.lateFee);
              return (
                <tr key={inv.id} className="hover:bg-[var(--color-surface-secondary)]/60 transition-colors">
                  <td className="py-3 px-4 font-mono-num text-xs text-[var(--color-text-secondary)] whitespace-nowrap">
                    {inv.invoiceNo}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <div className="flex items-center gap-2.5">
                      <StudentAvatar
                        name={inv.studentName}
                        src={studentAvatarMap.get(inv.studentId)}
                        size="sm"
                      />
                      <div>
                        <p className="font-medium leading-tight">{inv.studentName}</p>
                        <p className="text-[11px] text-[var(--color-text-secondary)]">{inv.className}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-[var(--color-text-secondary)]">
                    <span>{inv.title}</span>
                    {inv.discount > 0 && (
                      <span className="block text-[11px] text-[var(--color-success)]">
                        Scholarship -{formatCurrency(inv.discount)}
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right font-mono-num whitespace-nowrap">{formatCurrency(net)}</td>
                  <td className="py-3 px-4 text-right font-mono-num whitespace-nowrap">{formatCurrency(inv.paidAmount)}</td>
                  <td className="py-3 px-4 text-right font-mono-num whitespace-nowrap text-indigo-600 dark:text-indigo-400">
                    {(inv.advanceCredit || 0) > 0 ? formatCurrency(inv.advanceCredit || 0) : '—'}
                  </td>
                  <td className="py-3 px-4 font-mono-num text-xs text-[var(--color-text-secondary)] whitespace-nowrap">
                    {formatDate(inv.dueDate)}
                  </td>
                  <td className="py-3 px-4">
                    <StatusText
                      status={inv.status}
                      tone={inv.status === 'Paid' ? 'success' : inv.status === 'Overdue' ? 'danger' : 'warning'}
                    />
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      {inv.status === 'Paid' ? (
                        <>
                          <button
                            type="button"
                            onClick={() => openPaymentModal(inv, 'advance')}
                            className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                          >
                            + Advance
                          </button>
                          <button
                            type="button"
                            onClick={() => setReceipt(inv)}
                            className="text-xs font-medium text-[var(--color-primary)] hover:underline cursor-pointer"
                          >
                            Receipt
                          </button>
                        </>
                      ) : canManage || activeRole === 'parent' || activeRole === 'student' ? (
                        <Button size="sm" onClick={() => openPaymentModal(inv, 'full')}>
                          Pay / Advance
                        </Button>
                      ) : (
                        <span className="text-xs text-[var(--color-text-secondary)]">—</span>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Surface>

      {/* Advance / Custom INR Payment Modal */}
      <Modal
        open={!!payTarget}
        onClose={() => setPayTarget(null)}
        title="Collect or Advance Fee Payment (INR)"
        subtitle={payTarget ? `${payTarget.invoiceNo} · ${payTarget.studentName}` : ''}
        maxWidth="max-w-lg"
      >
        {payTarget && (
          <form onSubmit={handleConfirmPayment} className="space-y-4">
            <div className="flex items-center gap-3 p-3 rounded-[var(--radius-small)] bg-[var(--color-surface-secondary)]">
              <StudentAvatar
                name={payTarget.studentName}
                src={studentAvatarMap.get(payTarget.studentId)}
                size="md"
              />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold truncate">{payTarget.studentName}</p>
                <p className="text-xs text-[var(--color-text-secondary)]">
                  {payTarget.className} · {payTarget.title}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[11px] text-[var(--color-text-secondary)]">Due Now</p>
                <p className="text-sm font-bold font-mono-num">{formatCurrency(targetBaseDue)}</p>
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-[var(--color-text-secondary)] mb-2">Payment Mode</p>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'full', label: 'Full Balance' },
                    { id: 'partial', label: 'Part Installment' },
                    { id: 'advance', label: 'Advance Credit' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPaymentMode(m.id)}
                    className={`py-2 px-2 rounded-[var(--radius-small)] border text-xs font-semibold transition-all cursor-pointer ${
                      paymentMode === m.id
                        ? 'border-[var(--color-primary)] bg-[var(--color-primary-light)] text-[var(--color-primary)]'
                        : 'border-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {paymentMode === 'partial' && (
              <Field label="Installment Amount (₹)">
                <input
                  type="number"
                  min={500}
                  max={Math.max(500, targetBaseDue)}
                  value={customAmount}
                  onChange={(e) => setCustomAmount(Number(e.target.value))}
                  className={inputClass}
                />
              </Field>
            )}

            {paymentMode === 'advance' && (
              <Field label="Extra Advance Credit for Next Term (₹)">
                <input
                  type="number"
                  min={1000}
                  step={500}
                  value={extraAdvance}
                  onChange={(e) => setExtraAdvance(Number(e.target.value))}
                  className={inputClass}
                />
              </Field>
            )}

            {canManage && (
              <Field label="Scholarship / Sibling Discount (₹)">
                <input
                  type="number"
                  min={0}
                  max={payTarget.amount}
                  value={discountInput}
                  onChange={(e) => setDiscountInput(Number(e.target.value))}
                  className={inputClass}
                />
              </Field>
            )}

            <div>
              <p className="text-xs font-medium text-[var(--color-text-secondary)] mb-2">Payment Method</p>
              <div className="grid grid-cols-4 gap-2">
                {(['UPI', 'NetBanking', 'Card', 'Cash'] as PaymentMethod[]).map((pm) => (
                  <button
                    key={pm}
                    type="button"
                    onClick={() => setMethod(pm)}
                    className={`py-2 rounded-[var(--radius-small)] border text-xs font-medium transition-all cursor-pointer ${
                      method === pm
                        ? 'border-[var(--color-primary)] bg-[var(--color-primary-light)] text-[var(--color-primary)]'
                        : 'border-[var(--color-border)] text-[var(--color-text-secondary)]'
                    }`}
                  >
                    {pm}
                  </button>
                ))}
              </div>
            </div>

            {method !== 'Cash' && (
              <Field label={`${method} Reference / Transaction ID`}>
                <input
                  value={upiRef}
                  onChange={(e) => setUpiRef(e.target.value)}
                  placeholder="e.g. UPI-849201"
                  className={inputClass}
                />
              </Field>
            )}

            <div className="p-4 rounded-[var(--radius-small)] bg-[var(--color-surface-secondary)] space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-[var(--color-text-secondary)]">Current Invoice Due</span>
                <span className="font-mono-num">{formatCurrency(targetBaseDue)}</span>
              </div>
              {computedAdvanceAdded > 0 && (
                <div className="flex justify-between text-indigo-600 dark:text-indigo-400">
                  <span>Next-Term Advance Credit</span>
                  <span className="font-mono-num">+{formatCurrency(computedAdvanceAdded)}</span>
                </div>
              )}
              <div className="flex justify-between pt-2 border-t border-[var(--color-border)] text-sm font-bold">
                <span>Total Payable Now</span>
                <span className="font-mono-num">{formatCurrency(computedPayNow)}</span>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setPayTarget(null)}>Cancel</Button>
              <Button type="submit" disabled={computedPayNow <= 0}>
                Confirm {formatCurrency(computedPayNow)}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Official INR Receipt Modal */}
      <Modal open={!!receipt} onClose={() => setReceipt(null)} title="Official Payment Receipt (INR)" maxWidth="max-w-md">
        {receipt && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <StudentAvatar
                name={receipt.studentName}
                src={studentAvatarMap.get(receipt.studentId)}
                size="md"
              />
              <div>
                <div className="flex items-center gap-1.5 text-[var(--color-success)]">
                  <CheckCircle2 className="h-4 w-4" />
                  <span className="text-sm font-semibold">Payment Verified</span>
                </div>
                <p className="text-xs text-[var(--color-text-secondary)]">{data.school.name}</p>
              </div>
            </div>
            <div className="p-4 rounded-[var(--radius-small)] bg-[var(--color-surface-secondary)] space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-[var(--color-text-secondary)]">Receipt No.</span><span className="font-mono-num font-medium">{receipt.invoiceNo}</span></div>
              <div className="flex justify-between"><span className="text-[var(--color-text-secondary)]">Student</span><span className="font-medium">{receipt.studentName}</span></div>
              <div className="flex justify-between"><span className="text-[var(--color-text-secondary)]">Class</span><span>{receipt.className}</span></div>
              <div className="flex justify-between"><span className="text-[var(--color-text-secondary)]">Method</span><span>{receipt.paymentMethod || 'UPI'}</span></div>
              <div className="flex justify-between"><span className="text-[var(--color-text-secondary)]">Date</span><span className="font-mono-num">{receipt.paidDate || 'Today'}</span></div>
              {receipt.discount > 0 && (
                <div className="flex justify-between text-[var(--color-success)]">
                  <span>Scholarship / Discount</span>
                  <span className="font-mono-num">-{formatCurrency(receipt.discount)}</span>
                </div>
              )}
              {(receipt.advanceCredit || 0) > 0 && (
                <div className="flex justify-between text-indigo-600 dark:text-indigo-400">
                  <span>Advance Term Credit</span>
                  <span className="font-mono-num">{formatCurrency(receipt.advanceCredit || 0)}</span>
                </div>
              )}
              <div className="flex justify-between pt-2 border-t border-[var(--color-border)] font-bold">
                <span>Invoice Paid</span>
                <span className="font-mono-num">{formatCurrency(receipt.paidAmount)}</span>
              </div>
            </div>
            <div className="flex justify-end gap-2 no-print">
              <Button variant="outline" onClick={() => setReceipt(null)}>Close</Button>
              <Button onClick={() => window.print()}>
                <Printer className="h-4 w-4" />
                Print Receipt
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Real Server-Side AI Fee Advisor Modal */}
      <Modal
        open={advisorOpen}
        onClose={() => setAdvisorOpen(false)}
        title="AI Fee & Advance Credit Advisor"
        subtitle="Powered by live INR fee ledger analysis"
        maxWidth="max-w-xl"
      >
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {[
              'Summarize overdue INR invoices',
              'Draft polite WhatsApp reminder for pending fees',
              'Suggest a quarterly advance payment discount plan',
            ].map((prompt) => (
              <motion.button
                key={prompt}
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => askAiFeeAdvisor(prompt)}
                className="text-xs px-2.5 py-1.5 rounded-[var(--radius-small)] border border-[var(--color-border)] hover:border-[var(--color-primary)] hover:bg-[var(--color-primary-light)]/50 transition-colors cursor-pointer"
              >
                {prompt}
              </motion.button>
            ))}
          </div>

          <div className="h-64 overflow-y-auto space-y-3 p-3 rounded-[var(--radius-small)] bg-[var(--color-surface-secondary)]/60 border border-[var(--color-border)]">
            {advisorMsgs.map((m, idx) => (
              <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] px-3.5 py-2.5 rounded-[var(--radius-medium)] text-xs leading-relaxed whitespace-pre-wrap ${
                    m.role === 'user'
                      ? 'bg-[var(--color-primary)] text-white'
                      : 'bg-[var(--color-surface)] border border-[var(--color-border)] text-[var(--color-text-primary)]'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            {advisorLoading && (
              <div className="text-xs text-[var(--color-text-secondary)] italic">Analyzing live INR fee ledger…</div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              askAiFeeAdvisor(advisorInput);
            }}
            className="flex gap-2"
          >
            <input
              value={advisorInput}
              onChange={(e) => setAdvisorInput(e.target.value)}
              placeholder="Ask about overdue amounts, advance credits, or reminders..."
              className={inputClass}
            />
            <Button type="submit" loading={advisorLoading}>
              <Send className="h-4 w-4" />
              Ask
            </Button>
          </form>
        </div>
      </Modal>
    </div>
  );
}
