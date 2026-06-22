import React, { useState, useEffect, useRef } from 'react';
import { CircleHelp, X } from 'lucide-react';
import SmtpConfig from './components/SmtpConfig';
import EmailComposer from './components/EmailComposer';
import RecipientsParser from './components/RecipientsParser';
import ProgressDashboard from './components/ProgressDashboard';
import LogsTable from './components/LogsTable';

export default function App() {
  // SMTP Config state (loaded from localStorage if exists)
  const [smtpConfig, setSmtpConfig] = useState(() => {
    const saved = localStorage.getItem('smtp_config');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        // Fallback
      }
    }
    return {
      host: '',
      port: '465',
      secure: true,
      user: '',
      pass: '',
      fromName: '',
      fromEmail: ''
    };
  });

  // Save SMTP config to localStorage on change
  useEffect(() => {
    localStorage.setItem('smtp_config', JSON.stringify(smtpConfig));
  }, [smtpConfig]);

  // Composer state
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [isHtml, setIsHtml] = useState(false);
  const [attachments, setAttachments] = useState([]);

  // Recipients state
  const [recipients, setRecipients] = useState([]);

  // Campaign control state
  const [status, setStatus] = useState('idle'); // 'idle', 'sending', 'paused', 'stopped', 'completed'
  const [currentIndex, setCurrentIndex] = useState(0);
  const [successCount, setSuccessCount] = useState(0);
  const [failCount, setFailCount] = useState(0);
  const [logs, setLogs] = useState([]);
  const [delay, setDelay] = useState(2); // delay in seconds
  const [timeElapsed, setTimeElapsed] = useState(0);
  const [isHelpOpen, setIsHelpOpen] = useState(false);

  // SMTP Testing state
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);

  // Timer reference
  const timerIntervalRef = useRef(null);

  // Sync references for the recursive loop
  const statusRef = useRef(status);
  const currentIndexRef = useRef(currentIndex);
  const recipientsRef = useRef(recipients);
  const smtpConfigRef = useRef(smtpConfig);
  const subjectRef = useRef(subject);
  const bodyRef = useRef(body);
  const isHtmlRef = useRef(isHtml);
  const attachmentsRef = useRef(attachments);
  const delayRef = useRef(delay);

  useEffect(() => { statusRef.current = status; }, [status]);
  useEffect(() => { currentIndexRef.current = currentIndex; }, [currentIndex]);
  useEffect(() => { recipientsRef.current = recipients; }, [recipients]);
  useEffect(() => { smtpConfigRef.current = smtpConfig; }, [smtpConfig]);
  useEffect(() => { subjectRef.current = subject; }, [subject]);
  useEffect(() => { bodyRef.current = body; }, [body]);
  useEffect(() => { isHtmlRef.current = isHtml; }, [isHtml]);
  useEffect(() => { attachmentsRef.current = attachments; }, [attachments]);
  useEffect(() => { delayRef.current = delay; }, [delay]);

  // Warn before closing tab if campaign is running
  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (status === 'sending') {
        e.preventDefault();
        e.returnValue = 'Campaign sending is currently in progress. Leaving now will cancel the remaining emails.';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [status]);

  useEffect(() => {
    if (!isHelpOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsHelpOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isHelpOpen]);

  const parseApiResponse = async (response) => {
    const contentType = response.headers.get('content-type') || '';

    if (contentType.includes('application/json')) {
      return response.json();
    }

    const text = await response.text();
    const trimmed = text.trim();
    const shortText = trimmed.slice(0, 160);

    throw new Error(
      shortText.startsWith('<')
        ? 'The server returned an HTML page instead of API JSON. Check that your deployment exposes the /api routes correctly.'
        : shortText || 'The server returned an unexpected response.'
    );
  };

  // Handle connection test
  const handleTestConnection = async () => {
    setIsTesting(true);
    setTestResult(null);
    try {
      const response = await fetch('/api/test-smtp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          host: smtpConfig.host,
          port: smtpConfig.port,
          secure: smtpConfig.secure,
          user: smtpConfig.user,
          pass: smtpConfig.pass
        })
      });
      const data = await parseApiResponse(response);
      if (data.success) {
        setTestResult({ success: true, message: data.message });
      } else {
        setTestResult({ success: false, message: data.error || 'SMTP Connection Test Failed' });
      }
    } catch (error) {
      setTestResult({ success: false, message: error.message || 'Server connection error.' });
    } finally {
      setIsTesting(false);
    }
  };

  // Timer functions
  const startTimer = () => {
    stopTimer();
    timerIntervalRef.current = setInterval(() => {
      setTimeElapsed(prev => prev + 1);
    }, 1000);
  };

  const stopTimer = () => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
  };

  // Main sending iteration loop
  const sendEmailAt = async (index) => {
    // 1. Double check current campaign status
    if (statusRef.current !== 'sending') {
      return;
    }

    const list = recipientsRef.current;

    // 2. Check if finished
    if (index >= list.length) {
      setStatus('completed');
      stopTimer();
      return;
    }

    const email = list[index];

    // 3. Mark in log as currently sending
    setLogs(prev => prev.map((item, idx) => 
      idx === index 
        ? { ...item, status: 'sending', message: 'Sending email...', timestamp: new Date() } 
        : item
    ));

    // 4. Send API dispatch request
    try {
      const response = await fetch('/api/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          smtpConfig: smtpConfigRef.current,
          to: email,
          subject: subjectRef.current,
          body: bodyRef.current,
          isHtml: isHtmlRef.current,
          attachments: attachmentsRef.current.map(att => ({
            filename: att.filename,
            contentType: att.contentType,
            content: att.content
          }))
        })
      });

      const data = await parseApiResponse(response);

      // Check status again (user could have stopped/paused while network request was resolving)
      if (statusRef.current !== 'sending') return;

      if (data.success) {
        setSuccessCount(prev => prev + 1);
        setLogs(prev => prev.map((item, idx) => 
          idx === index 
            ? { ...item, status: 'success', message: `Sent: ${data.response || 'Success'}`, timestamp: new Date() } 
            : item
        ));
      } else {
        setFailCount(prev => prev + 1);
        setLogs(prev => prev.map((item, idx) => 
          idx === index 
            ? { ...item, status: 'failed', message: data.error || 'SMTP dispatch error', timestamp: new Date() } 
            : item
        ));
      }
    } catch (error) {
      if (statusRef.current !== 'sending') return;

      setFailCount(prev => prev + 1);
      setLogs(prev => prev.map((item, idx) => 
        idx === index 
          ? { ...item, status: 'failed', message: error.message || 'API connection failed', timestamp: new Date() } 
          : item
      ));
    }

    // 5. Update index pointer
    const nextIdx = index + 1;
    setCurrentIndex(nextIdx);

    // 6. Schedule next email or finish
    if (nextIdx < list.length) {
      if (statusRef.current === 'sending') {
        setTimeout(() => {
          sendEmailAt(nextIdx);
        }, delayRef.current * 1000);
      }
    } else {
      setStatus('completed');
      stopTimer();
    }
  };

  // Controls Handlers
  const handleStartCampaign = () => {
    if (recipients.length === 0) return;

    setStatus('sending');
    setSuccessCount(0);
    setFailCount(0);
    setCurrentIndex(0);
    setTimeElapsed(0);

    const initialLogs = recipients.map(email => ({
      email,
      status: 'pending',
      message: 'Queued in campaign dispatch list.',
      timestamp: new Date()
    }));
    setLogs(initialLogs);

    startTimer();
    
    // Begin recursive sequence from index 0
    setTimeout(() => {
      sendEmailAt(0);
    }, 100);
  };

  const handlePauseCampaign = () => {
    setStatus('paused');
    stopTimer();
    setLogs(prev => prev.map(item => 
      item.status === 'sending' || item.status === 'pending'
        ? { ...item, status: 'pending', message: 'Paused by user.' }
        : item
    ));
  };

  const handleResumeCampaign = () => {
    setStatus('sending');
    startTimer();
    // Resume loop at current pointer
    setTimeout(() => {
      sendEmailAt(currentIndexRef.current);
    }, 100);
  };

  const handleStopCampaign = () => {
    setStatus('stopped');
    stopTimer();
    setLogs(prev => prev.map(item => 
      item.status === 'pending' || item.status === 'sending'
        ? { ...item, status: 'failed', message: 'Campaign canceled by user.', timestamp: new Date() }
        : item
    ));
  };

  // Derive estimated remaining time
  const pendingCount = Math.max(0, recipients.length - (successCount + failCount));
  const estTimeRemaining = (status === 'sending' || status === 'paused') ? pendingCount * delay : 0;

  // Check if configuration elements are filled
  const isSmtpConfigured = smtpConfig.host && smtpConfig.port && smtpConfig.user && smtpConfig.pass;
  const isComposerFilled = subject && body;
  const isCampaignReady = isSmtpConfigured && isComposerFilled && recipients.length > 0;
  const isSendingOrPaused = status === 'sending' || status === 'paused';

  return (
    <div className="container">
      <header>
        <div className="header-topbar">
          <div>
            <h1>Unlimited Bulk Mail Sender</h1>
            <p>Premium Single-Page Dashboard for Bulk SMTP Dispatch & Campaign Management</p>
          </div>

          <button
            type="button"
            className="btn btn-outline help-trigger"
            onClick={() => setIsHelpOpen(true)}
          >
            <CircleHelp size={18} />
            Help
          </button>
        </div>
      </header>

      {isHelpOpen && (
        <div className="help-modal-backdrop" onClick={() => setIsHelpOpen(false)}>
          <div
            className="help-modal card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="help-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="help-modal-header">
              <div>
                <h2 id="help-modal-title" className="card-title help-modal-title">
                  <CircleHelp size={20} />
                  How To Use This Application
                </h2>
                <p className="help-modal-subtitle">
                  Follow these steps to set up your campaign and send emails safely.
                </p>
              </div>

              <button
                type="button"
                className="help-close"
                aria-label="Close help"
                onClick={() => setIsHelpOpen(false)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="help-steps">
              <div className="help-step">
                <span className="help-step-number">1</span>
                <div>
                  <h3>Configure SMTP</h3>
                  <p>Enter your SMTP login email or username, the SMTP password or app password, the sender name recipients should see, and the sender email address your provider allows you to send from.</p>
                </div>
              </div>

              <div className="help-step">
                <span className="help-step-number">2</span>
                <div>
                  <h3>Test Connection</h3>
                  <p>Use the Test Connection button to confirm your SMTP settings before starting a campaign.</p>
                </div>
              </div>

              <div className="help-step">
                <span className="help-step-number">3</span>
                <div>
                  <h3>Add Recipients</h3>
                  <p>Upload or parse your recipient list, then verify the imported email addresses.</p>
                </div>
              </div>

              <div className="help-step">
                <span className="help-step-number">4</span>
                <div>
                  <h3>Compose The Email</h3>
                  <p>Write the subject and body, choose plain text or HTML mode, and attach files if needed.</p>
                </div>
              </div>

              <div className="help-step">
                <span className="help-step-number">5</span>
                <div>
                  <h3>Set Delay And Start</h3>
                  <p>Choose the delay between emails, then click Start to begin the bulk sending campaign.</p>
                </div>
              </div>

              <div className="help-step">
                <span className="help-step-number">6</span>
                <div>
                  <h3>Monitor Progress</h3>
                  <p>Track sent, failed, and pending emails in the dashboard and logs. You can pause, resume, or stop anytime.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="dashboard-grid">
        {/* Left Column: Config Panel & Recipient Excel Parsing */}
        <div className="sidebar-col">
          <fieldset disabled={isSendingOrPaused} style={{ border: 'none', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            <SmtpConfig
              smtpConfig={smtpConfig}
              setSmtpConfig={setSmtpConfig}
              onTestConnection={handleTestConnection}
              isTesting={isTesting}
              testResult={testResult}
            />
            
            <RecipientsParser
              recipients={recipients}
              setRecipients={setRecipients}
            />
          </fieldset>
        </div>

        {/* Right Column: Email Composition, Attachments & Sending Pacing dashboard */}
        <div className="main-col">
          <fieldset disabled={isSendingOrPaused} style={{ border: 'none' }}>
            <EmailComposer
              subject={subject}
              setSubject={setSubject}
              body={body}
              setBody={setBody}
              isHtml={isHtml}
              setIsHtml={setIsHtml}
              attachments={attachments}
              setAttachments={setAttachments}
            />
          </fieldset>

          <ProgressDashboard
            status={status}
            total={recipients.length}
            successCount={successCount}
            failCount={failCount}
            currentIndex={currentIndex}
            delay={delay}
            setDelay={setDelay}
            onStart={handleStartCampaign}
            onPause={handlePauseCampaign}
            onResume={handleResumeCampaign}
            onStop={handleStopCampaign}
            timeElapsed={timeElapsed}
            estTimeRemaining={estTimeRemaining}
          />
        </div>

        {/* Dispatch Logs History */}
        <LogsTable logs={logs} />
      </div>
    </div>
  );
}
