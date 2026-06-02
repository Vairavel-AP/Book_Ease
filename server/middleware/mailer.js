const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: process.env.SMTP_PORT,
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
});

const sendBookingConfirmation = async ({ to, customerName, serviceName, staffName, startsAt }) => {
  const date = new Date(startsAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
  await transporter.sendMail({
    from: process.env.SMTP_FROM,
    to,
    subject: `Booking Confirmed — ${serviceName}`,
    html: `
      <h2>Hi ${customerName},</h2>
      <p>Your booking is confirmed!</p>
      <table>
        <tr><td><b>Service</b></td><td>${serviceName}</td></tr>
        <tr><td><b>Staff</b></td><td>${staffName}</td></tr>
        <tr><td><b>Date & Time</b></td><td>${date}</td></tr>
      </table>
      <p>See you soon!</p>
    `,
  });
};

module.exports = { sendBookingConfirmation };
