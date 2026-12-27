import React, { useState } from 'react';
import { Printer, Plus } from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import type { CertificateRecord, TransportRoute } from '../../types/school';
import { Button, Field, Modal, PageHeader, StatusText, Surface, inputClass } from '../ui/Primitives';
import { formatCurrency, formatDate, generateId } from '../../lib/utils';

export function LibraryModule() {
  const { data, activeRole, updateData, notify } = useSchool();
  const canManage = activeRole === 'admin' || activeRole === 'teacher';

  const toggleBorrow = (bookId: string, action: 'issue' | 'return') => {
    updateData(
      (prev) => ({
        ...prev,
        library: prev.library.map((b) => {
          if (b.id !== bookId) return b;
          const nextAvail = action === 'issue' ? Math.max(0, b.available - 1) : Math.min(b.copies, b.available + 1);
          return {
            ...b,
            available: nextAvail,
            status: nextAvail === 0 ? 'All Issued' : nextAvail <= 2 ? 'Low Stock' : 'Available',
            issuedTo: action === 'issue' ? data.students[0]?.name : undefined,
          };
        }),
      }),
      'operations',
      { module: 'Library', action: action === 'issue' ? 'Issued book' : 'Returned book', target: bookId },
    );
    notify(action === 'issue' ? 'Book issued successfully.' : 'Book returned to inventory.', 'success');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        meta="Module 12 · Book Catalogue, Inventory & Borrowing"
        title="Library Management"
        subtitle="Track library stock, ISBN catalog, active loans, due dates, and issue/return operations."
      />
      <Surface className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--color-border)] text-left text-xs font-medium text-[var(--color-text-secondary)] bg-[var(--color-surface-secondary)]/50">
              <th className="py-3 px-4">Title</th>
              <th className="py-3 px-4">ISBN</th>
              <th className="py-3 px-4">Category</th>
              <th className="py-3 px-4 text-right">Available</th>
              <th className="py-3 px-4">Active Loan</th>
              <th className="py-3 px-4">Status</th>
              {canManage && <th className="py-3 px-4 text-right">Action</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-border)]">
            {data.library.map((b) => (
              <tr key={b.id} className="hover:bg-[var(--color-surface-secondary)]/60">
                <td className="py-3 px-4">
                  <p className="font-medium">{b.title}</p>
                  <p className="text-xs text-[var(--color-text-secondary)]">{b.author}</p>
                </td>
                <td className="py-3 px-4 font-mono-num text-xs text-[var(--color-text-secondary)]">{b.isbn}</td>
                <td className="py-3 px-4 text-[var(--color-text-secondary)]">{b.category}</td>
                <td className="py-3 px-4 text-right font-mono-num">{b.available}/{b.copies}</td>
                <td className="py-3 px-4 text-xs text-[var(--color-text-secondary)]">
                  {b.issuedTo ? `${b.issuedTo} (Due ${b.dueDate || 'TBD'})` : '—'}
                </td>
                <td className="py-3 px-4">
                  <StatusText
                    status={b.status}
                    tone={b.status === 'Available' ? 'success' : b.status === 'Low Stock' ? 'warning' : 'danger'}
                  />
                </td>
                {canManage && (
                  <td className="py-3 px-4 text-right space-x-3 whitespace-nowrap">
                    {b.available > 0 && (
                      <button type="button" onClick={() => toggleBorrow(b.id, 'issue')} className="text-xs font-medium text-[var(--color-primary)] hover:underline cursor-pointer">
                        Issue
                      </button>
                    )}
                    {b.available < b.copies && (
                      <button type="button" onClick={() => toggleBorrow(b.id, 'return')} className="text-xs font-medium text-[var(--color-success)] hover:underline cursor-pointer">
                        Return
                      </button>
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </Surface>
    </div>
  );
}

export function TransportModule() {
  const { data, activeRole, updateData, notify } = useSchool();
  const canManage = activeRole === 'admin';

  const setRouteStatus = (route: TransportRoute, status: TransportRoute['status']) => {
    updateData(
      (prev) => ({
        ...prev,
        transport: prev.transport.map((r) => (r.id === route.id ? { ...r, status } : r)),
        workflowLogs:
          status === 'Delayed'
            ? [
                {
                  id: `wl-${Date.now()}`,
                  workflowId: 'wf-25',
                  workflowName: 'Bus delay alert',
                  triggerEvent: `${route.routeNo} marked Delayed`,
                  status: 'Completed',
                  summary: `Dispatched SMS alert to ${route.assigned} assigned families on ${route.routeName}.`,
                  timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
                },
                ...prev.workflowLogs,
              ]
            : prev.workflowLogs,
      }),
      'operations',
      { module: 'Transport', action: `Set status ${status}`, target: route.routeNo },
    );
    notify(status === 'Delayed' ? `${route.routeNo} marked delayed. Parents alerted.` : `Updated ${route.routeNo} to ${status}.`, 'info');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        meta="Module 13 · Fleet, Drivers, Routes & Maintenance"
        title="Transport Management"
        subtitle="Monitor vehicle capacity, pickup points, driver contacts, and trigger delay notifications."
      />

      <div className="grid md:grid-cols-2 gap-5">
        {data.transport.map((r) => {
          const pct = Math.round((r.assigned / r.capacity) * 100);
          return (
            <Surface key={r.id} className="p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-mono-num text-[var(--color-text-secondary)]">
                    {r.routeNo} · {r.vehicleNo}
                  </p>
                  <h2 className="text-base font-semibold mt-0.5">{r.routeName}</h2>
                </div>
                <StatusText
                  status={r.status}
                  tone={r.status === 'On Time' ? 'success' : r.status === 'Delayed' ? 'warning' : 'danger'}
                />
              </div>

              <div className="text-xs text-[var(--color-text-secondary)] space-y-1">
                <p>Driver: {r.driverName} · <span className="font-mono-num">{r.driverPhone}</span></p>
                <p>Stops: {r.pickupPoints.join(' → ')}</p>
                <p>Fee: {formatCurrency(r.monthlyFee)}/mo · Last Maintenance: {formatDate(r.lastMaintenance)}</p>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-[var(--color-text-secondary)]">Seat Utilization</span>
                  <span className="font-mono-num">{r.assigned}/{r.capacity} ({pct}%)</span>
                </div>
                <div className="h-1.5 rounded-full bg-[var(--color-surface-secondary)] overflow-hidden">
                  <div className="h-full bg-[var(--color-primary)] rounded-full" style={{ width: `${pct}%` }} />
                </div>
              </div>

              {canManage && (
                <div className="pt-3 border-t border-[var(--color-border)] flex flex-wrap gap-2">
                  {(['On Time', 'Delayed', 'Maintenance'] as const).map((st) => (
                    <Button
                      key={st}
                      size="sm"
                      variant={r.status === st ? 'primary' : 'outline'}
                      onClick={() => setRouteStatus(r, st)}
                    >
                      {st}
                    </Button>
                  ))}
                </div>
              )}
            </Surface>
          );
        })}
      </div>
    </div>
  );
}

export function OperationsModule() {
  const { data, updateData, notify } = useSchool();
  const [tab, setTab] = useState<'events' | 'inventory' | 'certificates' | 'payroll'>('events');
  const [certPreview, setCertPreview] = useState<CertificateRecord | null>(null);
  const [newCertOpen, setNewCertOpen] = useState(false);
  const [certStudentId, setCertStudentId] = useState(data.students[0]?.id || '');
  const [certType, setCertType] = useState<CertificateRecord['type']>('Bonafide');

  const handleIssueCert = (e: React.FormEvent) => {
    e.preventDefault();
    const stu = data.students.find((s) => s.id === certStudentId) || data.students[0];
    if (!stu) return;
    const cert: CertificateRecord = {
      id: `crt-${Date.now()}`,
      certNo: generateId('CERT'),
      studentId: stu.id,
      studentName: stu.name,
      className: `${stu.grade} ${stu.section}`,
      type: certType,
      issuedDate: new Date().toISOString().slice(0, 10),
      status: 'Issued',
    };
    updateData(
      (prev) => ({ ...prev, certificates: [cert, ...prev.certificates] }),
      'operations',
      { module: 'Certificates', action: `Issued ${certType} certificate`, target: cert.certNo },
    );
    setNewCertOpen(false);
    setCertPreview(cert);
    notify(`Issued ${certType} certificate ${cert.certNo}.`, 'success');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        meta="Extended ERP · Events, Inventory, Certificates & Payroll"
        title="Campus Operations"
        subtitle="Manage school events, lab/asset stock alerts, official certificates, and monthly staff payroll."
        actions={
          tab === 'certificates' ? (
            <Button onClick={() => setNewCertOpen(true)}>
              <Plus className="h-4 w-4" />
              Issue Certificate
            </Button>
          ) : undefined
        }
      />

      <div className="flex items-center gap-1 p-1 bg-[var(--color-surface-secondary)] rounded-[var(--radius-small)] w-fit flex-wrap">
        {(
          [
            { id: 'events', label: 'Events' },
            { id: 'inventory', label: 'Inventory' },
            { id: 'certificates', label: 'Certificates' },
            { id: 'payroll', label: 'Payroll' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-[6px] transition-colors cursor-pointer ${
              tab === t.id
                ? 'bg-[var(--color-surface)] text-[var(--color-text-primary)] shadow-xs'
                : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'events' && (
        <div className="grid md:grid-cols-3 gap-5">
          {data.events.map((ev) => (
            <Surface key={ev.id} className="p-6 space-y-2">
              <p className="text-xs text-[var(--color-text-secondary)]">
                {formatDate(ev.date)} · {ev.category}
              </p>
              <h3 className="text-base font-semibold">{ev.title}</h3>
              <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">{ev.description}</p>
              <p className="text-xs text-[var(--color-text-secondary)] pt-2 border-t border-[var(--color-border)]">
                {ev.location} · {ev.organizer}
              </p>
            </Surface>
          ))}
        </div>
      )}

      {tab === 'inventory' && (
        <Surface className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--color-border)] text-left text-xs font-medium text-[var(--color-text-secondary)] bg-[var(--color-surface-secondary)]/50">
                <th className="py-3 px-4">Item</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Location</th>
                <th className="py-3 px-4 text-right">Quantity</th>
                <th className="py-3 px-4 text-right">Threshold</th>
                <th className="py-3 px-4 text-right">Unit Cost</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border)]">
              {data.inventory.map((it) => (
                <tr key={it.id}>
                  <td className="py-3 px-4 font-medium">{it.name}</td>
                  <td className="py-3 px-4 text-[var(--color-text-secondary)]">{it.category}</td>
                  <td className="py-3 px-4 text-[var(--color-text-secondary)]">{it.location}</td>
                  <td className="py-3 px-4 text-right font-mono-num">{it.quantity}</td>
                  <td className="py-3 px-4 text-right font-mono-num">{it.minThreshold}</td>
                  <td className="py-3 px-4 text-right font-mono-num">{formatCurrency(it.unitCost)}</td>
                  <td className="py-3 px-4">
                    <StatusText status={it.status} tone={it.status === 'In Stock' ? 'success' : it.status === 'Low Stock' ? 'warning' : 'danger'} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Surface>
      )}

      {tab === 'certificates' && (
        <Surface className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--color-border)] text-left text-xs font-medium text-[var(--color-text-secondary)] bg-[var(--color-surface-secondary)]/50">
                <th className="py-3 px-4">Certificate No.</th>
                <th className="py-3 px-4">Student</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Issued</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Preview</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border)]">
              {data.certificates.map((c) => (
                <tr key={c.id}>
                  <td className="py-3 px-4 font-mono-num text-xs text-[var(--color-text-secondary)]">{c.certNo}</td>
                  <td className="py-3 px-4 font-medium">{c.studentName}</td>
                  <td className="py-3 px-4 text-[var(--color-text-secondary)]">{c.type}</td>
                  <td className="py-3 px-4 font-mono-num text-xs text-[var(--color-text-secondary)]">{formatDate(c.issuedDate)}</td>
                  <td className="py-3 px-4">
                    <StatusText status={c.status} tone={c.status === 'Issued' ? 'success' : 'warning'} />
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button type="button" onClick={() => setCertPreview(c)} className="text-xs font-medium text-[var(--color-primary)] hover:underline cursor-pointer">
                      Print view
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Surface>
      )}

      {tab === 'payroll' && (
        <Surface className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--color-border)] text-left text-xs font-medium text-[var(--color-text-secondary)] bg-[var(--color-surface-secondary)]/50">
                <th className="py-3 px-4">Employee</th>
                <th className="py-3 px-4">Month</th>
                <th className="py-3 px-4 text-right">Base</th>
                <th className="py-3 px-4 text-right">Allowances</th>
                <th className="py-3 px-4 text-right">Deductions</th>
                <th className="py-3 px-4 text-right">Net Pay</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border)]">
              {data.payroll.map((p) => (
                <tr key={p.id}>
                  <td className="py-3 px-4">
                    <p className="font-medium">{p.employeeName}</p>
                    <p className="text-xs text-[var(--color-text-secondary)]">{p.department}</p>
                  </td>
                  <td className="py-3 px-4 text-[var(--color-text-secondary)]">{p.month}</td>
                  <td className="py-3 px-4 text-right font-mono-num">{formatCurrency(p.baseSalary)}</td>
                  <td className="py-3 px-4 text-right font-mono-num">{formatCurrency(p.allowances)}</td>
                  <td className="py-3 px-4 text-right font-mono-num">{formatCurrency(p.deductions)}</td>
                  <td className="py-3 px-4 text-right font-mono-num font-semibold">{formatCurrency(p.netPay)}</td>
                  <td className="py-3 px-4">
                    <StatusText status={p.status} tone={p.status === 'Paid' ? 'success' : 'warning'} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Surface>
      )}

      <Modal open={newCertOpen} onClose={() => setNewCertOpen(false)} title="Issue Official Certificate" maxWidth="max-w-md">
        <form onSubmit={handleIssueCert} className="space-y-4">
          <Field label="Student">
            <select value={certStudentId} onChange={(e) => setCertStudentId(e.target.value)} className={inputClass}>
              {data.students.map((s) => (
                <option key={s.id} value={s.id}>{s.name} ({s.studentId})</option>
              ))}
            </select>
          </Field>
          <Field label="Certificate Type">
            <select value={certType} onChange={(e) => setCertType(e.target.value as CertificateRecord['type'])} className={inputClass}>
              <option>Bonafide</option>
              <option>Transfer</option>
              <option>Character</option>
              <option>Achievement</option>
            </select>
          </Field>
          <div className="pt-3 flex justify-end gap-2 border-t border-[var(--color-border)]">
            <Button variant="outline" onClick={() => setNewCertOpen(false)}>Cancel</Button>
            <Button type="submit">Generate Certificate</Button>
          </div>
        </form>
      </Modal>

      <Modal open={!!certPreview} onClose={() => setCertPreview(null)} title="Certificate Print Preview" maxWidth="max-w-lg">
        {certPreview && (
          <div className="space-y-5">
            <div className="p-8 border border-[var(--color-border)] rounded-[var(--radius-medium)] text-center space-y-3">
              <p className="text-xs font-medium text-[var(--color-text-secondary)]">{data.school.name}</p>
              <h3 className="text-2xl font-bold font-display">{certPreview.type} Certificate</h3>
              <p className="text-xs font-mono-num text-[var(--color-text-secondary)]">{certPreview.certNo}</p>
              <p className="text-sm text-[var(--color-text-primary)] leading-relaxed pt-3">
                This is to certify that <strong>{certPreview.studentName}</strong> of{' '}
                <strong>{certPreview.className}</strong> is a bonafide student of {data.school.name} during academic session {data.school.academicSession}.
              </p>
              <div className="pt-6 flex justify-between text-xs text-[var(--color-text-secondary)]">
                <span>Issued: {formatDate(certPreview.issuedDate)}</span>
                <span>{data.school.principalName}</span>
              </div>
            </div>
            <div className="flex justify-end gap-2 no-print">
              <Button variant="outline" onClick={() => setCertPreview(null)}>Close</Button>
              <Button onClick={() => window.print()}>
                <Printer className="h-4 w-4" />
                Print Certificate
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
