import nodemailer from 'nodemailer';

function setCorsHeaders(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

export default async function handler(req, res) {
  setCorsHeaders(res);

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({
      success: false,
      error: 'Method not allowed.'
    });
  }

  const { smtpConfig, to, subject, body, isHtml, attachments } = req.body || {};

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
      port: parseInt(port, 10),
      secure: secure === true || secure === 'true',
      auth: {
        user,
        pass
      },
      tls: {
        rejectUnauthorized: false
      }
    });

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

    if (attachments && Array.isArray(attachments) && attachments.length > 0) {
      mailOptions.attachments = attachments.map((file) => {
        let content = file.content;

        if (content.includes(';base64,')) {
          content = content.split(';base64,')[1];
        }

        return {
          filename: file.filename,
          content,
          encoding: 'base64',
          contentType: file.contentType
        };
      });
    }

    const info = await transporter.sendMail(mailOptions);

    return res.status(200).json({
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
}
