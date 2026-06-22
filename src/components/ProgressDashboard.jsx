import React from 'react';
import { Activity, Play, Pause, Square, SkipForward, Clock } from 'lucide-react';

export default function ProgressDashboard({
  status,
  total,
  successCount,
  failCount,
  currentIndex,
  delay,
  setDelay,
  onStart,
  onPause,
  onResume,
  onStop,
  timeElapsed,
  estTimeRemaining
}) {
  // Compute pending emails
  const pendingCount = Math.max(0, total - (successCount + failCount));

  // Compute percentage completion
  const percentComplete = total > 0 ? Math.round(((successCount + failCount) / total) * 100) : 0;

  // Format seconds into HH:MM:SS or MM:SS
  const formatTime = (seconds) => {
    if (isNaN(seconds) || seconds === Infinity || seconds < 0) return '--:--';
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);

    const parts = [];
    if (h > 0) parts.push(String(h).padStart(2, '0'));
    parts.push(String(m).padStart(2, '0'));
    parts.push(String(s).padStart(2, '0'));

    return parts.join(':');
  };

  return (
    <div className="card">
      <h2 className="card-title">
        <Activity size={20} />
        Sending Control & Stats
      </h2>

      {/* Campaign Statistics Dashboard */}
      <div className="progress-grid">
        <div className="stat-box">
          <div className="stat-label">Total List</div>
          <div className="stat-value">{total}</div>
        </div>
        <div className="stat-box">
          <div className="stat-label">Sent (Success)</div>
          <div className="stat-value stat-success">{successCount}</div>
        </div>
        <div className="stat-box">
          <div className="stat-label">Failed</div>
          <div className="stat-value stat-failed">{failCount}</div>
        </div>
        <div className="stat-box">
          <div className="stat-label">Pending</div>
          <div className="stat-value stat-pending">{pendingCount}</div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="progressbar-container">
        <div className="progressbar-fill" style={{ width: `${percentComplete}%` }}></div>
      </div>

      <div className="progress-info">
        <span>Progress: {percentComplete}%</span>
        <span>
          {successCount + failCount} of {total} processed
        </span>
      </div>

      {/* Timing Stats */}
      <div className="progress-grid" style={{ gridTemplateColumns: '1fr 1fr', marginBottom: '1.25rem' }}>
        <div className="stat-box" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', padding: '0.75rem' }}>
          <Clock size={16} style={{ color: 'var(--text-muted)' }} />
          <div>
            <div className="stat-label" style={{ fontSize: '0.65rem' }}>Elapsed Time</div>
            <div style={{ fontFamily: 'var(--font-header)', fontSize: '1.1rem', fontWeight: 600 }}>
              {formatTime(timeElapsed)}
            </div>
          </div>
        </div>
        
        <div className="stat-box" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', padding: '0.75rem' }}>
          <Clock size={16} style={{ color: 'var(--accent-cyan)' }} />
          <div>
            <div className="stat-label" style={{ fontSize: '0.65rem' }}>Est. Time Left</div>
            <div style={{ fontFamily: 'var(--font-header)', fontSize: '1.1rem', fontWeight: 600, color: 'var(--accent-cyan)' }}>
              {formatTime(estTimeRemaining)}
            </div>
          </div>
        </div>
      </div>

      {/* Configurable pacing delay */}
      <div className="form-group" style={{ maxWidth: '300px', margin: '0 auto 1.5rem auto' }}>
        <label htmlFor="pacingDelay" style={{ textAlign: 'center' }}>
          Delay Between Emails (Seconds)
        </label>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <input
            type="number"
            id="pacingDelay"
            min={0.5}
            step={0.5}
            value={delay}
            onChange={(e) => setDelay(Math.max(0.1, parseFloat(e.target.value) || 1))}
            disabled={status === 'sending'}
          />
          <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>sec</span>
        </div>
        <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textAlign: 'center', marginTop: '0.25rem' }}>
          Pacing avoids rate limits or spam blocks. Recommendation: 2+ seconds.
        </p>
      </div>

      {/* Control Buttons */}
      <div className="control-buttons">
        {status === 'idle' || status === 'stopped' || status === 'completed' ? (
          <button
            type="button"
            className="btn btn-primary btn-block"
            onClick={onStart}
            disabled={total === 0}
          >
            <Play size={16} />
            Start Email Campaign
          </button>
        ) : null}

        {status === 'sending' ? (
          <>
            <button type="button" className="btn btn-outline" onClick={onPause}>
              <Pause size={16} />
              Pause
            </button>
            <button type="button" className="btn btn-danger" onClick={onStop}>
              <Square size={16} />
              Stop
            </button>
          </>
        ) : null}

        {status === 'paused' ? (
          <>
            <button type="button" className="btn btn-success" onClick={onResume}>
              <Play size={16} />
              Resume
            </button>
            <button type="button" className="btn btn-danger" onClick={onStop}>
              <Square size={16} />
              Stop
            </button>
          </>
        ) : null}
      </div>

      {/* Campaign Status Banner */}
      {status !== 'idle' && (
        <div 
          className="alert-box info" 
          style={{ 
            marginTop: '1.25rem', 
            marginBottom: 0, 
            justifyContent: 'center',
            borderColor: 
              status === 'sending' ? 'var(--primary)' : 
              status === 'completed' ? 'var(--success)' : 
              status === 'paused' ? 'var(--warning)' : 'var(--danger)',
            color: 
              status === 'sending' ? 'var(--text-main)' : 
              status === 'completed' ? 'var(--success)' : 
              status === 'paused' ? 'var(--warning)' : 'var(--danger)'
          }}
        >
          <span>
            {status === 'sending' && '⚡ Sending campaign in progress. Keep this tab open...'}
            {status === 'paused' && '⏸ Campaign sending is paused.'}
            {status === 'stopped' && '⏹ Campaign stopped. Send progress was canceled.'}
            {status === 'completed' && '🎉 Success! All emails in the campaign have been dispatched.'}
          </span>
        </div>
      )}
    </div>
  );
}
