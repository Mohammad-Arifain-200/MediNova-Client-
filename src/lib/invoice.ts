import type { EnrichedAppointment, PaymentRecord } from './api';

export function downloadReceiptInvoice(
  apt: EnrichedAppointment,
  payment?: PaymentRecord | null,
  patientName = 'Patient'
): void {
  const txn = payment?.txnId || apt.txnId || `REF-${apt.tokenNumber}`;
  const isPaid = apt.paymentStatus === 'Paid' || payment?.status === 'Paid';
  const isPartialRefund =
    apt.paymentStatus === 'Partial Refund' || payment?.status === 'Partial Refund';
  const isRefunded = apt.paymentStatus === 'Refunded' || payment?.status === 'Refunded';
  const refundAmount = apt.refundAmount ?? payment?.refundAmount ?? 0;
  const statusLabel = isPartialRefund
    ? '60% Refunded'
    : isRefunded
    ? 'Refunded'
    : isPaid
    ? 'Confirmed'
    : apt.status === 'Cancelled'
    ? 'Cancelled'
    : 'Pending Payment';

  const netPaid = isRefunded
    ? 0
    : isPartialRefund
    ? Math.max(0, apt.fee - refundAmount)
    : apt.fee;

  const method = payment?.method
    ? payment.bankName
      ? `${payment.method} (${payment.bankName})`
      : payment.method
    : isPaid
    ? 'Online Payment'
    : 'Pending';

  const location = apt.city ? `${apt.city}` : apt.hospital || 'MediNova Clinic';
  const esc = (v: string) =>
    String(v || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>MediNova Receipt - ${esc(apt.tokenNumber)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #eef6f8; margin: 0; padding: 36px 16px; color: #0b151e; }
    .card { max-width: 440px; margin: 0 auto; background: #fff; border: 1px solid #d6e6eb; border-radius: 22px; overflow: hidden; box-shadow: 0 18px 40px -20px rgba(15,61,76,0.22); }
    .head { background: #eef7f9; border-bottom: 1px solid #dbeaf0; text-align: center; padding: 26px 24px; }
    .brand { display: inline-flex; align-items: center; gap: 8px; color: #469bb3; font-size: 22px; font-weight: 800; margin-bottom: 6px; }
    .title { margin: 0; font-size: 24px; font-weight: 800; color: #0b151e; letter-spacing: -0.02em; }
    .body { padding: 26px; }
    .row-top { display: flex; justify-content: space-between; align-items: center; padding-bottom: 18px; border-bottom: 1px solid #e5edf1; gap: 10px; }
    .bid { font-size: 16px; font-weight: 800; margin: 0; }
    .badge { background: ${isPaid || isPartialRefund || isRefunded ? '#e6f7ef' : '#fef3c7'}; color: ${isPaid || isPartialRefund || isRefunded ? '#15803d' : '#92400e'}; font-size: 12px; font-weight: 700; padding: 5px 12px; border-radius: 999px; white-space: nowrap; }
    .section { padding: 18px 0; border-bottom: 1px solid #e5edf1; }
    .section:last-of-type { border-bottom: none; padding-bottom: 8px; }
    .section h4 { margin: 0 0 10px; font-size: 15px; font-weight: 700; }
    .detail { margin: 5px 0; font-size: 14px; color: #263746; }
    .fee-row { display: flex; justify-content: space-between; font-size: 14px; margin: 6px 0; color: #263746; }
    .fee-total { display: flex; justify-content: space-between; font-size: 17px; font-weight: 800; margin-top: 12px; color: #0b151e; }
    .meta { margin-top: 16px; font-size: 11.5px; color: #647a8c; text-align: center; }
    @media print { body { background: #fff; padding: 0; } .card { box-shadow: none; } }
  </style>
</head>
<body>
  <div class="card">
    <div class="head">
      <div class="brand">✚ MediNova</div>
      <h1 class="title">Appointment Booking Receipt</h1>
    </div>
    <div class="body">
      <div class="row-top">
        <p class="bid">Booking ID: ${esc(apt.tokenNumber)}</p>
        <span class="badge">${esc(statusLabel)}</span>
      </div>
      <div class="section">
        <h4>Doctor &amp; Appointment Details</h4>
        <p class="detail">Patient: ${esc(patientName)}</p>
        <p class="detail">Doctor: ${esc(apt.doctorName)}</p>
        <p class="detail">Speciality: ${esc(apt.specialty)}</p>
        <p class="detail">Location: ${esc(location)}${apt.hospital ? ` (${esc(apt.hospital)})` : ''}</p>
        <p class="detail">Date: ${esc(apt.date)}</p>
        <p class="detail">Time: ${esc(apt.time)} (${esc(apt.mode)})</p>
      </div>
      <div class="section">
        <h4>Fee Breakdown</h4>
        <div class="fee-row"><span>Consultation Fee:</span><span>৳${apt.fee.toLocaleString()}</span></div>
        ${(isPartialRefund || isRefunded) && refundAmount > 0 ? `<div class="fee-row" style="color:#15803d;font-weight:600;"><span>${isPartialRefund ? 'Missed Visit Refund (60%):' : 'Refund Issued:'}</span><span>-৳${refundAmount.toLocaleString()}</span></div>` : ''}
        ${(apt.refundMethod || apt.refundAccount) ? `<div class="fee-row" style="color:#15803d;font-size:12.5px;"><span>Refund Destination:</span><span>${esc([apt.refundMethod, apt.refundAccount].filter(Boolean).join(' · '))}</span></div>` : ''}
        <div class="fee-total"><span>${isPaid || isPartialRefund || isRefunded ? 'Total Paid:' : 'Total Due:'}</span><span>৳${netPaid.toLocaleString()}</span></div>
      </div>
      <p class="meta">Txn Ref: ${esc(txn)} · Method: ${esc(method)}<br/>Direct bookings require immediate payment (AI-assisted bookings have a 2-hour window). Missed consultations qualify for a 60% refund.</p>
    </div>
  </div>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `MediNova-Receipt-${apt.tokenNumber}.html`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
