require('dotenv').config();
const dns = require('dns');
const express = require('express');
const cors = require('cors');
const nodemailer = require('nodemailer');
const rateLimit = require('express-rate-limit');

// Render ka network IPv6 (AAAA) address pehle try karta hai jo Gmail SMTP
// ke liye unreachable hota hai (ENETUNREACH). Isse Node ko IPv4 address
// pehle try karne ke liye force kar rahe hain.
dns.setDefaultResultOrder('ipv4first');

const app = express();
const PORT = process.env.PORT || 5000;

// Render jaise platforms proxy ke peeche hote hain — isse rate-limiter
// X-Forwarded-For header ko sahi se samajh payega
app.set('trust proxy', 1);

// ------------------ MIDDLEWARE ------------------
app.use(cors({
  origin: process.env.ALLOWED_ORIGIN || '*',
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const contactLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 5,
  message: { success: false, message: 'Bahut zyada requests bhej diye. Thodi der baad try karein.' },
});

// ------------------ NODEMAILER TRANSPORTER ------------------
const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 465,
  secure: true,
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_APP_PASSWORD,
  },
  family: 4, // IPv4 force karo, IPv6 connection issues se bachne ke liye
});

// Health check route — Render deployment test karne ke liye
app.get('/', (req, res) => {
  res.json({ status: 'ok', message: 'Contact backend is running' });
});

// ------------------ CONTACT FORM ROUTE ------------------
app.post('/api/contact', contactLimiter, async (req, res) => {
  try {
    const { name, phone, dob, service, message } = req.body;

    // Basic validation
    if (!name || !name.trim() || !phone || !phone.trim()) {
      return res.status(400).json({ success: false, message: 'Naam aur phone number required hai.' });
    }

    if (name.length > 100 || phone.length > 20 || (message && message.length > 2000)) {
      return res.status(400).json({ success: false, message: 'Field values bahut lambi hain.' });
    }

    const mailOptions = {
      from: `"Website Contact Form" <${process.env.GMAIL_USER}>`,
      to: process.env.NOTIFY_EMAIL || process.env.GMAIL_USER, // jisko notification chahiye
      replyTo: undefined, // form me email field nahi hai isliye reply-to skip
      subject: `Naya Paramarsh Request - ${name}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto;">
          <h2 style="color:#b8860b;">Naya Contact Form Submission</h2>
          <table style="width:100%; border-collapse: collapse;">
            <tr><td style="padding:8px; font-weight:bold;">Naam</td><td style="padding:8px;">${escapeHtml(name)}</td></tr>
            <tr><td style="padding:8px; font-weight:bold;">Phone</td><td style="padding:8px;">${escapeHtml(phone)}</td></tr>
            <tr><td style="padding:8px; font-weight:bold;">Janam Tithi</td><td style="padding:8px;">${escapeHtml(dob || '-')}</td></tr>
            <tr><td style="padding:8px; font-weight:bold;">Seva</td><td style="padding:8px;">${escapeHtml(service || '-')}</td></tr>
            <tr><td style="padding:8px; font-weight:bold; vertical-align:top;">Sandesh</td><td style="padding:8px;">${escapeHtml(message || '-')}</td></tr>
          </table>
          <p style="color:#888; font-size:12px; margin-top:20px;">Ye email website ke contact form se bheja gaya hai.</p>
        </div>
      `,
    };

    await transporter.sendMail(mailOptions);

    return res.status(200).json({ success: true, message: 'Sandesh safaltapoorvak bheja gaya!' });
  } catch (error) {
    console.error('Contact form error:', error);
    return res.status(500).json({ success: false, message: 'Kuch galat ho gaya. Baad me try karein.' });
  }
});

// Simple HTML escape to avoid injection in email body
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});