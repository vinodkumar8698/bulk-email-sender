import React, { useState } from 'react';
import { Download, Search, CheckCircle2, XCircle, Clock, ListFilter } from 'lucide-react';

export default function LogsTable({ logs }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all', 'success', 'failed'

  // Format timestamp into readable HH:MM:SS
  const formatTime = (dateObj) => {
    try {
      const date = new Date(dateObj);
      return date.toTimeString().split(' ')[0];
    } catch (e) {
      return '--:--:--';
    }
  };

  // Filter logs based on search and status filters
  const filteredLogs = logs.filter((log) => {
    const matchesSearch = log.email.toLowerCase().includes(searchTerm.toLowerCase());
    
    let matchesStatus = true;
    if (statusFilter === 'success') {
      matchesStatus = log.status === 'success';
    } else if (statusFilter === 'failed') {
      matchesStatus = log.status === 'failed';
    }

    return matchesSearch && matchesStatus;
  });

  // Export logs to CSV file using safe Blob URL
  const handleExportCSV = () => {
    if (logs.length === 0) return;

    const headers = ['Recipient Email', 'Status', 'Log Message', 'Timestamp'];
    const rows = logs.map((log) => [
      log.email,
      log.status.toUpperCase(),
      log.message,
      new Date(log.timestamp).toISOString()
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map((row) => row.map((val) => `"${String(val).replace(/"/g, '""')}"`).join(','))
    ].join('\r\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `email_campaign_log_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="card" style={{ gridColumn: '1 / -1' }}>
      <div className="logs-header">
        <h2 className="card-title" style={{ borderBottom: 'none', paddingBottom: 0, marginBottom: 0 }}>
          <ListFilter size={20} />
          Campaign Dispatch Logs
        </h2>

        {/* Filters and search controls */}
        <div className="logs-controls">
          <div className="password-container logs-search">
            <input
              type="text"
              placeholder="Search by email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ paddingRight: '2.5rem', paddingY: '0.5rem', fontSize: '0.85rem' }}
            />
            <div className="password-toggle" style={{ cursor: 'default' }}>
              <Search size={16} />
            </div>
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{ width: 'auto', paddingY: '0.5rem', fontSize: '0.85rem' }}
          >
            <option value="all">All Logs ({logs.length})</option>
            <option value="success">Success ({logs.filter(l => l.status === 'success').length})</option>
            <option value="failed">Failed ({logs.filter(l => l.status === 'failed').length})</option>
          </select>

          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleExportCSV}
            disabled={logs.length === 0}
            style={{ fontSize: '0.85rem', padding: '0.5rem 1rem' }}
          >
            <Download size={14} />
            Export CSV
          </button>
        </div>
      </div>

      {/* Logs Table */}
      <div className="table-container" style={{ marginTop: '1rem' }}>
        {filteredLogs.length > 0 ? (
          <table>
            <thead>
              <tr>
                <th>Recipient</th>
                <th>Status</th>
                <th>Details</th>
                <th>Time</th>
              </tr>
            </thead>
            <tbody>
              {filteredLogs.map((log, index) => (
                <tr key={index}>
                  <td style={{ fontWeight: 500 }}>{log.email}</td>
                  <td>
                    <span className={`status-badge ${log.status}`}>
                      {log.status === 'success' && <CheckCircle2 size={12} />}
                      {log.status === 'failed' && <XCircle size={12} />}
                      {log.status === 'pending' && <Clock size={12} />}
                      {log.status === 'sending' && (
                        <svg className="spinner" viewBox="0 0 50 50" style={{ width: '12px', height: '12px', marginRight: '2px' }}>
                          <circle className="path" cx="25" cy="25" r="20" fill="none" strokeWidth="5" stroke="currentColor"></circle>
                        </svg>
                      )}
                      {log.status}
                    </span>
                  </td>
                  <td style={{ color: log.status === 'failed' ? 'var(--danger)' : 'var(--text-muted)', fontSize: '0.8rem', whiteSpace: 'normal', maxWidth: '350px', wordBreak: 'break-word' }}>
                    {log.message}
                  </td>
                  <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    {formatTime(log.timestamp)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
            {logs.length === 0 ? 'No dispatch events logged yet.' : 'No log matches found for active filters.'}
          </div>
        )}
      </div>
    </div>
  );
}
