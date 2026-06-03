const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT) || 2525,
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
});

const sendBookingConfirmation = async ({ to, customerName, serviceName, staffName, startsAt, amount, bookingId }) => {
  const date = new Date(startsAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'full', timeStyle: 'short' });
  await transporter.sendMail({
    from: `"BookEase" <${process.env.SMTP_FROM}>`,
    to,
    subject: `✅ Booking Confirmed — ${serviceName}`,
    html: `
      <div style="font-family:sans-serif;max-width:520px;margin:auto;border:1px solid #e5e7eb;border-radius:12px;overflow:hidden">
        <div style="background:#7c3aed;padding:24px;color:#fff">
          <h1 style="margin:0;font-size:22px">Booking Confirmed!</h1>
          <p style="margin:4px 0 0;opacity:0.8">Reference: #${bookingId.slice(0,8).toUpperCase()}</p>
        </div>
        <div style="padding:24px">
          <p style="margin:0 0 16px">Hi <b>${customerName}</b>, your appointment is confirmed.</p>
          <table style="width:100%;border-collapse:collapse">
            <tr style="border-bottom:1px solid #f3f4f6"><td style="padding:10px 0;color:#6b7280;width:40%">Service</td><td style="padding:10px 0;font-weight:600">${serviceName}</td></tr>
            <tr style="border-bottom:1px solid #f3f4f6"><td style="padding:10px 0;color:#6b7280">Provider</td><td style="padding:10px 0">${staffName}</td></tr>
            <tr style="border-bottom:1px solid #f3f4f6"><td style="padding:10px 0;color:#6b7280">Date & Time</td><td style="padding:10px 0">${date}</td></tr>
            <tr><td style="padding:10px 0;color:#6b7280">Amount Paid</td><td style="padding:10px 0;font-weight:600;color:#059669">₹${amount}</td></tr>
          </table>
          <p style="margin:20px 0 0;color:#6b7280;font-size:14px">Need to cancel or reschedule? Visit your bookings page at least 24 hours in advance.</p>
        </div>
        <div style="background:#f9fafb;padding:16px;text-align:center;color:#9ca3af;font-size:12px">BookEase · Powered by Stripe</div>
      </div>
    `,
  });
};

const sendCancellationEmail = async ({ to, customerName, serviceName, startsAt }) => {
  const date = new Date(startsAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
  await transporter.sendMail({
    from: `"BookEase" <${process.env.SMTP_FROM}>`,
    to,
    subject: `Booking Cancelled — ${serviceName}`,
    html: `<p>Hi ${customerName}, your booking for <b>${serviceName}</b> on ${date} has been cancelled. A refund will be processed within 5-7 business days.</p>`,
  });
};

module.exports = { sendBookingConfirmation, sendCancellationEmail };
