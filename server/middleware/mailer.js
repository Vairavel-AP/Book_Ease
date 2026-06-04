const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT) || 2525,
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
});

const BIZ_ICONS = { salon: '💇', medical: '🏥', fitness: '💪', spa: '🧘', consulting: '💼' };
const BIZ_COLOR = { salon: '#7c3aed', medical: '#1e40af', fitness: '#065f46', spa: '#92400e', consulting: '#5b21b6' };

const sendBookingConfirmation = async ({
  to, customerName, serviceName, staffName,
  startsAt, duration, price, bookingId, businessName, businessType,
}) => {
  const color = BIZ_COLOR[businessType] || '#7c3aed';
  const icon  = BIZ_ICONS[businessType] || '📅';
  const date  = new Date(startsAt).toLocaleDateString('en-IN', { weekday:'long', day:'numeric', month:'long', year:'numeric', timeZone:'Asia/Kolkata' });
  const time  = new Date(startsAt).toLocaleTimeString('en-IN', { hour:'2-digit', minute:'2-digit', timeZone:'Asia/Kolkata' });

  await transporter.sendMail({
    from: `"${businessName}" <${process.env.SMTP_FROM}>`,
    to,
    subject: `✅ Booking Confirmed — ${serviceName}`,
    html: `
    <div style="font-family:'Segoe UI',sans-serif;max-width:580px;margin:auto;border:1px solid #e5e7eb;border-radius:16px;overflow:hidden;">
      <div style="background:${color};padding:32px 28px;color:#fff;text-align:center;">
        <div style="font-size:40px;margin-bottom:8px;">${icon}</div>
        <h1 style="margin:0;font-size:24px;font-weight:800;">Booking Confirmed!</h1>
        <p style="margin:8px 0 0;opacity:.85;">${businessName}</p>
        <div style="display:inline-block;margin-top:12px;background:rgba(255,255,255,.15);padding:5px 16px;border-radius:999px;font-size:13px;font-weight:600;">
          Ref #${bookingId.slice(0,8).toUpperCase()}
        </div>
      </div>
      <div style="padding:28px;">
        <p style="margin:0 0 20px;font-size:15px;color:#374151;">Hi <strong>${customerName}</strong> 👋 Your appointment is all confirmed!</p>
        <table style="width:100%;border-collapse:collapse;font-size:14px;">
          ${[
            ['🛠 Service', serviceName],
            ['👤 Provider', staffName],
            ['📅 Date', date],
            ['🕐 Time', time],
            ['⏱ Duration', `${duration} minutes`],
          ].map(([k,v]) => `
            <tr style="border-bottom:1px solid #f3f4f6;">
              <td style="padding:12px 0;color:#6b7280;width:38%;">${k}</td>
              <td style="padding:12px 0;font-weight:600;color:#111827;">${v}</td>
            </tr>`).join('')}
          <tr>
            <td style="padding:16px 0 4px;font-weight:700;color:#6b7280;font-size:15px;">💰 Total Cost</td>
            <td style="padding:16px 0 4px;font-weight:800;font-size:24px;color:${color};">₹${Number(price).toLocaleString('en-IN')}</td>
          </tr>
        </table>
        <div style="background:#fffbeb;border:1px solid #fcd34d;border-radius:10px;padding:14px 16px;margin-top:20px;">
          <p style="margin:0;font-size:13px;color:#92400e;font-weight:700;">💳 Payment at Venue</p>
          <p style="margin:5px 0 0;font-size:13px;color:#78350f;">Please bring ₹${Number(price).toLocaleString('en-IN')} on the day. Cash & UPI accepted.</p>
        </div>
        <p style="margin:20px 0 0;font-size:13px;color:#9ca3af;">Need to cancel? Please do so at least 24 hours in advance via your bookings page.</p>
      </div>
      <div style="background:#f9fafb;padding:16px 28px;text-align:center;border-top:1px solid #e5e7eb;">
        <p style="margin:0;font-size:12px;color:#9ca3af;">${icon} ${businessName} · Powered by BookEase</p>
      </div>
    </div>`,
  });
};

const sendCancellationEmail = async ({ to, customerName, serviceName, startsAt, businessName }) => {
  const date = new Date(startsAt).toLocaleDateString('en-IN', { weekday:'long', day:'numeric', month:'long', year:'numeric' });
  await transporter.sendMail({
    from: `"${businessName}" <${process.env.SMTP_FROM}>`,
    to,
    subject: `❌ Booking Cancelled — ${serviceName}`,
    html: `
    <div style="font-family:'Segoe UI',sans-serif;max-width:560px;margin:auto;border:1px solid #e5e7eb;border-radius:16px;overflow:hidden;">
      <div style="background:#ef4444;padding:28px;color:#fff;">
        <h1 style="margin:0;font-size:20px;font-weight:800;">Booking Cancelled</h1>
        <p style="margin:6px 0 0;opacity:.85;">${businessName}</p>
      </div>
      <div style="padding:28px;">
        <p style="color:#374151;font-size:15px;">Hi <strong>${customerName}</strong>,</p>
        <p style="color:#374151;">Your booking for <strong>${serviceName}</strong> on <strong>${date}</strong> has been cancelled.</p>
        <p style="color:#6b7280;font-size:13px;">If you'd like to rebook, visit our booking page anytime.</p>
      </div>
      <div style="background:#f9fafb;padding:14px 28px;text-align:center;border-top:1px solid #e5e7eb;">
        <p style="margin:0;font-size:12px;color:#9ca3af;">${businessName} · BookEase</p>
      </div>
    </div>`,
  });
};

const sendAdminAlert = async ({ to, customerName, customerEmail, serviceName, staffName, startsAt, price, businessName }) => {
  const dateTime = new Date(startsAt).toLocaleString('en-IN', { dateStyle:'full', timeStyle:'short', timeZone:'Asia/Kolkata' });
  await transporter.sendMail({
    from: `"BookEase System" <${process.env.SMTP_FROM}>`,
    to,
    subject: `🔔 New Booking — ${customerName} booked ${serviceName}`,
    html: `
    <div style="font-family:'Segoe UI',sans-serif;max-width:520px;margin:auto;border:1px solid #e5e7eb;border-radius:12px;overflow:hidden;">
      <div style="background:#0f172a;padding:24px;color:#fff;">
        <h2 style="margin:0;font-size:18px;">🔔 New Booking Alert</h2>
        <p style="margin:4px 0 0;opacity:.7;font-size:13px;">${businessName}</p>
      </div>
      <div style="padding:24px;font-size:14px;color:#374151;">
        <p><strong>Customer:</strong> ${customerName} (${customerEmail})</p>
        <p><strong>Service:</strong> ${serviceName}</p>
        <p><strong>Staff:</strong> ${staffName}</p>
        <p><strong>When:</strong> ${dateTime}</p>
        <p><strong>Amount:</strong> ₹${Number(price).toLocaleString('en-IN')} (collect at venue)</p>
      </div>
    </div>`,
  });
};

module.exports = { sendBookingConfirmation, sendCancellationEmail, sendAdminAlert };
