// require('dotenv').config();
// const dns = require('dns');
// const express = require('express');
// const cors = require('cors');
// const nodemailer = require('nodemailer');
// const rateLimit = require('express-rate-limit');

// // Force IPv4
// dns.setDefaultResultOrder('ipv4first');

// const app = express();
// const PORT = process.env.PORT || 5000;

// // Trust proxy for rate limiting
// app.set('trust proxy', 1);

// // Middleware
// app.use(cors({
//   origin: process.env.ALLOWED_ORIGIN || '*',
// }));
// app.use(express.json());
// app.use(express.urlencoded({ extended: true }));

// // Rate limiter
// const contactLimiter = rateLimit({
//   windowMs: 10 * 60 * 1000,
//   max: 5,
//   message: { success: false, message: 'Bahut zyada requests bhej diye. Thodi der baad try karein.' },
// });

// // ----------------------------------------------
// // NODEMAILER TRANSPORTER - FIXED VERSION
// // ----------------------------------------------
// console.log('Creating SMTP transporter...');

// // OPTION 1: Try this first (works most of the time)
// const transporter = nodemailer.createTransport({
//   service: 'gmail',
//   auth: {
//     user: process.env.GMAIL_USER,
//     pass: process.env.GMAIL_APP_PASSWORD,
//   },
//   // Increase timeouts
//   connectionTimeout: 30000,
//   greetingTimeout: 30000,
//   socketTimeout: 30000,
//   // Force IPv4
//   family: 4,
// });

// // Verify SMTP connection on startup
// transporter.verify((error, success) => {
//   if (error) {
//     console.error('SMTP verification failed:', error.message);
//     console.log('Trying alternative configuration...');
    
//     // If above fails, recreate transporter with different settings
//     const newTransporter = nodemailer.createTransport({
//       host: 'smtp.gmail.com',
//       port: 465,
//       secure: true,
//       auth: {
//         user: process.env.GMAIL_USER,
//         pass: process.env.GMAIL_APP_PASSWORD,
//       },
//       connectionTimeout: 30000,
//       family: 4,
//       // Custom DNS lookup
//       lookup: (hostname, options, callback) => {
//         dns.lookup(hostname, { family: 4 }, callback);
//       }
//     });
    
//     // Replace transporter
//     Object.assign(transporter, newTransporter);
    
//     transporter.verify((err, success) => {
//       if (err) {
//         console.error('Second SMTP verification also failed:', err.message);
//       } else {
//         console.log('SMTP connection verified with alternative config!');
//       }
//     });
//   } else {
//     console.log('SMTP connection verified successfully!');
//   }
// });

// // Health check
// app.get('/', (req, res) => {
//   res.json({ status: 'ok', message: 'Contact backend is running' });
// });

// // ----------------------------------------------
// // CONTACT FORM ROUTE
// // ----------------------------------------------
// app.post('/api/contact', contactLimiter, async (req, res) => {
//   try {
//     const { name, phone, dob, service, message } = req.body;

//     console.log('Contact request received:', { name, phone, service });

//     // Validation
//     if (!name || !name.trim() || !phone || !phone.trim()) {
//       return res.status(400).json({ success: false, message: 'Naam aur phone number required hai.' });
//     }

//     if (name.length > 100 || phone.length > 20 || (message && message.length > 2000)) {
//       return res.status(400).json({ success: false, message: 'Field values bahut lambi hain.' });
//     }

//     // Email options
//     const mailOptions = {
//       from: `"Website Contact" <${process.env.GMAIL_USER}>`,
//       to: process.env.NOTIFY_EMAIL || process.env.GMAIL_USER,
//       subject: `Naya Paramarsh Request - ${name}`,
//       html: `
//         <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto;">
//           <h2 style="color:#b8860b;">Naya Contact Form Submission</h2>
//           <table style="width:100%; border-collapse: collapse;">
//             <tr><td style="padding:8px; font-weight:bold;">Naam</td><td style="padding:8px;">${escapeHtml(name)}</td></tr>
//             <tr><td style="padding:8px; font-weight:bold;">Phone</td><td style="padding:8px;">${escapeHtml(phone)}</td></tr>
//             <tr><td style="padding:8px; font-weight:bold;">Janam Tithi</td><td style="padding:8px;">${escapeHtml(dob || '-')}</td></tr>
//             <tr><td style="padding:8px; font-weight:bold;">Seva</td><td style="padding:8px;">${escapeHtml(service || '-')}</td></tr>
//             <tr><td style="padding:8px; font-weight:bold; vertical-align:top;">Sandesh</td><td style="padding:8px;">${escapeHtml(message || '-')}</td></tr>
//           </table>
//           <p style="color:#888; font-size:12px; margin-top:20px;">Ye email website ke contact form se bheja gaya hai.</p>
//         </div>
//       `,
//     };

//     console.log('Attempting to send email...');
//     const info = await transporter.sendMail(mailOptions);
//     console.log('Email sent successfully! Message ID:', info.messageId);

//     return res.status(200).json({ 
//       success: true, 
//       message: 'Sandesh safaltapoorvak bheja gaya!' 
//     });

//   } catch (error) {
//     console.error('Contact form error:', {
//       message: error.message,
//       code: error.code,
//       command: error.command,
//       response: error.response,
//       stack: error.stack
//     });

//     // Specific error messages
//     let errorMessage = 'Kuch galat ho gaya. Baad me try karein.';
//     if (error.code === 'ETIMEDOUT') {
//       errorMessage = 'Server busy hai. Kuch der baad try karein.';
//     } else if (error.code === 'EAUTH') {
//       errorMessage = 'Authentication error. Please check email configuration.';
//     } else if (error.code === 'ECONNREFUSED') {
//       errorMessage = 'Connection refused. Server ko restart karein.';
//     }

//     return res.status(500).json({ success: false, message: errorMessage });
//   }
// });

// // Helper function
// function escapeHtml(str) {
//   return String(str)
//     .replace(/&/g, '&amp;')
//     .replace(/</g, '&lt;')
//     .replace(/>/g, '&gt;')
//     .replace(/"/g, '&quot;')
//     .replace(/'/g, '&#039;');
// }

// // Start server
// app.listen(PORT, () => {
//   console.log(`Server is running on port ${PORT}`);
//   console.log(`DNS Order: ${dns.getDefaultResultOrder()}`);
//   console.log(`GMAIL_USER: ${process.env.GMAIL_USER ? 'Set' : 'Not set'}`);
//   console.log(`NOTIFY_EMAIL: ${process.env.NOTIFY_EMAIL ? 'Set' : 'Not set'}`);
// });

// // Graceful shutdown
// process.on('SIGTERM', () => {
//   console.log('SIGTERM received, closing server...');
//   process.exit(0);
// });





require('dotenv').config();
const dns = require('dns');
const express = require('express');
const cors = require('cors');
const nodemailer = require('nodemailer');
const rateLimit = require('express-rate-limit');
const net = require('net');

// CRITICAL: DNS order set karo
dns.setDefaultResultOrder('ipv4first');

// EXTRA: Node's default DNS lookup ko override karo
const originalLookup = dns.lookup;
dns.lookup = function(hostname, options, callback) {
  if (typeof options === 'function') {
    callback = options;
    options = {};
  }
  // Force IPv4
  if (typeof options === 'object') {
    options.family = 4;
  } else {
    options = { family: 4 };
  }
  return originalLookup(hostname, options, callback);
};

const app = express();
const PORT = process.env.PORT || 5000;

app.set('trust proxy', 1);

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

// ------------------ NODEMAILER TRANSPORTER - FIXED ------------------
const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 587,
  secure: false,
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_APP_PASSWORD,
  },
  // IMPORTANT: Directly force IPv4
  family: 4,
  // Connection timeouts
  connectionTimeout: 30000,
  greetingTimeout: 30000,
  socketTimeout: 30000,
  // Custom connection method
  requireTLS: true,
  // Debug mode for logging
  debug: true,
  logger: true,
  // Custom socket options
  socketTimeout: 30000,
});

// Test connection on startup
transporter.verify((error, success) => {
  if (error) {
    console.error('SMTP verification failed:', error.message);
  } else {
    console.log('✅ SMTP connection verified successfully!');
  }
});

app.get('/', (req, res) => {
  res.json({ status: 'ok', message: 'Contact backend is running' });
});

app.post('/api/contact', contactLimiter, async (req, res) => {
  try {
    const { name, phone, dob, service, message } = req.body;

    if (!name || !name.trim() || !phone || !phone.trim()) {
      return res.status(400).json({ success: false, message: 'Naam aur phone number required hai.' });
    }

    if (name.length > 100 || phone.length > 20 || (message && message.length > 2000)) {
      return res.status(400).json({ success: false, message: 'Field values bahut lambi hain.' });
    }

    const mailOptions = {
      from: `"Website Contact Form" <${process.env.GMAIL_USER}>`,
      to: process.env.NOTIFY_EMAIL || process.env.GMAIL_USER,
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

    console.log('Sending email via Nodemailer...');
    const info = await transporter.sendMail(mailOptions);
    console.log('✅ Email sent! Message ID:', info.messageId);

    return res.status(200).json({ success: true, message: 'Sandesh safaltapoorvak bheja gaya!' });
  } catch (error) {
    console.error('Contact form error:', error);
    return res.status(500).json({ success: false, message: 'Kuch galat ho gaya. Baad me try karein.' });
  }
});

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`DNS Order: ${dns.getDefaultResultOrder()}`);
  console.log('Nodemailer configured with IPv4 force');
});