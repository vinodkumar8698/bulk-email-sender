import React, { useState } from 'react';
import { Mail, Eye, EyeOff, Server, Check, AlertCircle } from 'lucide-react';

export default function SmtpConfig({
  smtpConfig,
  setSmtpConfig,
  onTestConnection,
  isTesting,
  testResult
}) {
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    const val = type === 'checkbox' ? checked : value;

    setSmtpConfig(prev => {
      const updated = { ...prev, [name]: val };

      // Auto-toggle secure switch if port changes to standard values
      if (name === 'port') {
        if (value === '465') {
          updated.secure = true;
        } else if (value === '587' || value === '25') {
          updated.secure = false;
        }
      }
      // Auto-set fromEmail if user is empty or same
      if (name === 'user' && (!prev.fromEmail || prev.fromEmail === prev.user)) {
        updated.fromEmail = value;
      }

      return updated;
    });
  };

  return (
    <div className="card">
      <h2 className="card-title">
        <Mail size={20} />
        SMTP Configuration
      </h2>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="host">SMTP Host</label>
          <div className="password-container">
            <input
              type="text"
              id="host"
              name="host"
              placeholder="smtp.gmail.com"
              value={smtpConfig.host ? smtpConfig.host : 'smtp.gmail.com'}
              onChange={handleChange}
              required
            />
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="port">SMTP Port</label>
          <input
            type="number"
            id="port"
            name="port"
            placeholder="465"
            value={smtpConfig.port}
            onChange={handleChange}
            required
          />
        </div>
      </div>

      <div className="switch-group">
        <label className="switch">
          <input
            type="checkbox"
            name="secure"
            checked={smtpConfig.secure}
            onChange={handleChange}
          />
          <span className="slider"></span>
        </label>
        <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
          Use SSL/TLS (Secure Connection - typically Port 465)
        </span>
      </div>

      <div className="form-group">
        <label htmlFor="user">SMTP Username / Email</label>
        <input
          type="email"
          id="user"
          name="user"
          placeholder="your_email@gmail.com"
          value={smtpConfig.user}
          onChange={handleChange}
          required
        />
        <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
          Enter the email address or login name provided by your SMTP service. In most cases, this is the same email account you use to send mail.
        </p>
      </div>

      <div className="form-group">
        <label htmlFor="pass">SMTP Password / App Password</label>
        <div className="password-container">
          <input
            type={showPassword ? 'text' : 'password'}
            id="pass"
            name="pass"
            placeholder="••••••••••••••••"
            value={smtpConfig.pass}
            onChange={handleChange}
            required
          />
          <button
            type="button"
            className="password-toggle"
            onClick={() => setShowPassword(!showPassword)}
            tabIndex="-1"
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
        <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
          Enter the SMTP account password. If your provider requires an app password, paste that here instead of your normal login password. For Gmail, use a 16-character <strong>App Password</strong>.
        </p>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="fromName">Sender Name</label>
          <input
            type="text"
            id="fromName"
            name="fromName"
            placeholder="John Doe"
            value={smtpConfig.fromName}
            onChange={handleChange}
          />
          <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
            This is the name recipients will see in their inbox, such as your personal name, team name, or company name.
          </p>
        </div>

        <div className="form-group">
          <label htmlFor="fromEmail">Sender Email (From)</label>
          <input
            type="email"
            id="fromEmail"
            name="fromEmail"
            placeholder="sender@example.com"
            value={smtpConfig.fromEmail}
            onChange={handleChange}
          />
          <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
            This is the email address shown in the <strong>From</strong> field. It should usually match your SMTP account or be an address your SMTP provider allows you to send from.
          </p>
        </div>
      </div>

      {testResult && (
        <div className={`alert-box ${testResult.success ? 'success' : 'danger'}`}>
          {testResult.success ? <Check size={18} /> : <AlertCircle size={18} />}
          <span>{testResult.message}</span>
        </div>
      )}

      <button
        type="button"
        className="btn btn-outline btn-block"
        onClick={onTestConnection}
        disabled={isTesting || !smtpConfig.host || !smtpConfig.port || !smtpConfig.user || !smtpConfig.pass}
      >
        {isTesting ? (
          <>
            <svg className="spinner" viewBox="0 0 50 50">
              <circle className="path" cx="25" cy="25" r="20" fill="none" strokeWidth="5"></circle>
            </svg>
            Testing Connection...
          </>
        ) : (
          'Test Connection'
        )}
      </button>
    </div>
  );
}
