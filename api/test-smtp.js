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

  const { host, port, secure, user, pass } = req.body || {};

  if (!host || !port || !user || !pass) {
    return res.status(400).json({
      success: false,
      error: 'Missing required SMTP connection parameters (host, port, user, pass).'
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

    await transporter.verify();

    return res.status(200).json({
      success: true,
      message: 'SMTP connection verified successfully! Authentication is correct.'
    });
  } catch (error) {
    console.error('SMTP Verify Error:', error);
    return res.status(500).json({
      success: false,
      error: error.message || 'SMTP connection verification failed.'
    });
  }
}
