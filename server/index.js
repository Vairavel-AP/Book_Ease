require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const app     = express();

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:3000', credentials: true }));
app.use(express.json());

app.use('/api/auth',         require('./routes/auth'));
app.use('/api/services',     require('./routes/services'));
app.use('/api/staff',        require('./routes/staff'));
app.use('/api/availability', require('./routes/availability'));
app.use('/api/bookings',     require('./routes/bookings'));
app.use('/api/public',       require('./routes/public'));

app.get('/api/health', (_, res) => res.json({ status: 'ok', time: new Date() }));
app.use((err, req, res, next) => { console.error(err); res.status(500).json({ error: 'Server error' }); });

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`\n🚀  BookEase Server → http://localhost:${PORT}`);
  console.log(`📧  Emails via: ${process.env.SMTP_HOST || 'not configured'}\n`);
});
