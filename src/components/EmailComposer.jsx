import React, { useState, useRef } from 'react';
import { Edit, Paperclip, Eye, Trash2, FileText, Code } from 'lucide-react';

export default function EmailComposer({
  subject,
  setSubject,
  body,
  setBody,
  isHtml,
  setIsHtml,
  attachments,
  setAttachments
}) {
  const [activeTab, setActiveTab] = useState('write'); // 'write' or 'preview'
  const fileInputRef = useRef(null);

  // Format file size nicely
  const formatSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // Process selected files and convert to base64
  const processFiles = (files) => {
    Array.from(files).forEach((file) => {
      // Check file size (e.g. limit to 10MB per file for local memory safety)
      if (file.size > 10 * 1024 * 1024) {
        alert(`File ${file.name} is too large. Max size is 10MB.`);
        return;
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        setAttachments((prev) => {
          // Avoid duplicate attachments
          if (prev.some((item) => item.filename === file.name && item.size === file.size)) {
            return prev;
          }
          return [
            ...prev,
            {
              id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
              filename: file.name,
              contentType: file.type || 'application/octet-stream',
              size: file.size,
              content: e.target.result // contains base64 string
            }
          ];
        });
      };
      reader.readAsDataURL(file);
    });
  };

  const handleFileChange = (e) => {
    if (e.target.files) {
      processFiles(e.target.files);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    if (e.dataTransfer.files) {
      processFiles(e.dataTransfer.files);
    }
  };

  const removeAttachment = (id) => {
    setAttachments((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <div className="card">
      <h2 className="card-title">
        <Edit size={20} />
        Compose Email
      </h2>

      <div className="form-group">
        <label htmlFor="subject">Subject</label>
        <input
          type="text"
          id="subject"
          placeholder="Enter email subject"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          required
        />
      </div>

      <div className="form-group">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
          <label style={{ margin: 0 }}>Message Body</label>
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
            {/* Plain text vs HTML Toggle */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ fontSize: '0.8rem', color: isHtml ? 'var(--text-muted)' : 'var(--primary)' }}>Text</span>
              <label className="switch">
                <input
                  type="checkbox"
                  checked={isHtml}
                  onChange={(e) => {
                    setIsHtml(e.target.checked);
                    if (!e.target.checked) setActiveTab('write');
                  }}
                />
                <span className="slider"></span>
              </label>
              <span style={{ fontSize: '0.8rem', color: isHtml ? 'var(--accent-cyan)' : 'var(--text-muted)' }}>HTML</span>
            </div>
          </div>
        </div>

        {isHtml && (
          <div className="composer-tabs">
            <button
              type="button"
              className={`tab-btn ${activeTab === 'write' ? 'active' : ''}`}
              onClick={() => setActiveTab('write')}
            >
              <Code size={14} style={{ marginRight: '4px', verticalAlign: 'middle' }} />
              Write HTML
            </button>
            <button
              type="button"
              className={`tab-btn ${activeTab === 'preview' ? 'active' : ''}`}
              onClick={() => setActiveTab('preview')}
            >
              <Eye size={14} style={{ marginRight: '4px', verticalAlign: 'middle' }} />
              Live Preview
            </button>
          </div>
        )}

        {isHtml && activeTab === 'preview' ? (
          <div className="html-preview-pane" dangerouslySetInnerHTML={{ __html: body || '<p style="color:#666;text-align:center;padding:2rem;">No HTML content to preview.</p>' }} />
        ) : (
          <textarea
            rows={8}
            placeholder={
              isHtml
                ? "<h1>Hello!</h1>\n<p>This is a <strong>styled</strong> HTML bulk email.</p>"
                : "Enter your plain text email message here."
            }
            value={body}
            onChange={(e) => setBody(e.target.value)}
            style={{ fontFamily: isHtml ? 'monospace' : 'inherit' }}
            required
          />
        )}
      </div>

      <div className="form-group">
        <label>Attachments</label>
        <div
          className="dropzone"
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current.click()}
        >
          <Paperclip size={24} />
          <p className="dropzone-text">
            Drag & drop attachments or <span>browse files</span>
          </p>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            Multiple attachments supported (max 10MB per file)
          </p>
          <input
            type="file"
            multiple
            ref={fileInputRef}
            onChange={handleFileChange}
            style={{ display: 'none' }}
          />
        </div>

        {attachments.length > 0 && (
          <div className="attachment-list">
            {attachments.map((file) => (
              <div key={file.id} className="attachment-item">
                <span>
                  <FileText size={16} />
                  {file.filename} ({formatSize(file.size)})
                </span>
                <button
                  type="button"
                  className="attachment-remove"
                  onClick={() => removeAttachment(file.id)}
                  title="Remove file"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
