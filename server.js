import express from 'express';
import nodemailer from 'nodemailer';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS
app.use(cors());

// Configure parser to support large payloads for base64 file attachments
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Endpoint to verify SMTP Credentials
app.post('/api/test-smtp', async (req, res) => {
  const { host, port, secure, user, pass } = req.body;

  if (!host || !port || !user || !pass) {
    return res.status(400).json({
      success: false,
      error: 'Missing required SMTP connection parameters (host, port, user, pass).'
    });
  }

  try {
    const transporter = nodemailer.createTransport({
      host,
      port: parseInt(port),
      secure: secure === true || secure === 'true',
      auth: {
        user,
        pass
      },
      tls: {
        rejectUnauthorized: false // bypass self-signed certificate validation errors
      }
    });

    // Test handshake
    await transporter.verify();

    return res.json({
      success: true,
      message: 'SMTP connection verified successfully! Authentication is correct.'
    });
  } catch (error) {
    console.error('SMTP Verify Error:', error);
    return res.status(500).json({
      success: false,
      error: error.message || 'SMTP Connection verification failed.'
    });
  }
});

// Endpoint to send a single email
app.post('/api/send-email', async (req, res) => {
  const { smtpConfig, to, subject, body, isHtml, attachments } = req.body;

  if (!smtpConfig || !to || !subject) {
    return res.status(400).json({
      success: false,
      error: 'Missing required parameters: smtpConfig, to, or subject.'
    });
  }

  const { host, port, secure, user, pass, fromName, fromEmail } = smtpConfig;

  if (!host || !port || !user || !pass) {
    return res.status(400).json({
      success: false,
      error: 'Missing required SMTP configuration fields (host, port, user, pass).'
    });
  }

  try {
    const transporter = nodemailer.createTransport({
      host,
      port: parseInt(port),
      secure: secure === true || secure === 'true',
      auth: {
        user,
        pass
      },
      tls: {
        rejectUnauthorized: false
      }
    });

    // Configure email options
    const mailOptions = {
      from: `"${fromName || user}" <${fromEmail || user}>`,
      to,
      subject
    };

    if (isHtml) {
      mailOptions.html = body;
    } else {
      mailOptions.text = body;
    }

    // Process attachments
    if (attachments && Array.isArray(attachments) && attachments.length > 0) {
      mailOptions.attachments = attachments.map(file => {
        let content = file.content;
        
        // Strip data URI schema prefix if present (e.g., "data:application/pdf;base64,")
        if (content.includes(';base64,')) {
          content = content.split(';base64,')[1];
        }

        return {
          filename: file.filename,
          content: content,
          encoding: 'base64',
          contentType: file.contentType
        };
      });
    }

    // Send the email
    const info = await transporter.sendMail(mailOptions);

    return res.json({
      success: true,
      messageId: info.messageId,
      response: info.response
    });
  } catch (error) {
    console.error(`Error sending email to ${to}:`, error);
    return res.status(500).json({
      success: false,
      error: error.message || `Failed to send email to ${to}`
    });
  }
});

// Serve frontend build static files in production
app.use(express.static(path.join(__dirname, 'dist')));

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

// Start Express Server
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
