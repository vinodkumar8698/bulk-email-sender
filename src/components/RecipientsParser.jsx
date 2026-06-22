import React, { useState, useEffect, useRef } from 'react';
import { Users, FileSpreadsheet, AlertTriangle, Upload, Check } from 'lucide-react';
import * as XLSX from 'xlsx';

export default function RecipientsParser({ recipients, setRecipients }) {
  const [textInput, setTextInput] = useState('');
  const [excelFile, setExcelFile] = useState(null);
  const [uploadedEmails, setUploadedEmails] = useState([]);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef(null);

  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

  // Handle updates whenever excel uploads or text inputs change
  useEffect(() => {
    // 1. Parse emails from text input (split by space, comma, semicolon, newline)
    const textEmails = textInput
      .split(/[\s,;]+/)
      .map(email => email.trim())
      .filter(email => emailRegex.test(email))
      .map(email => email.toLowerCase());

    // 2. Combine with Excel uploaded emails
    const combined = [...uploadedEmails, ...textEmails];

    // 3. Deduplicate
    const uniqueEmails = Array.from(new Set(combined));

    setRecipients(uniqueEmails);
  }, [textInput, uploadedEmails, setRecipients]);

  const processExcelFile = (file) => {
    setExcelFile(file);
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        
        // Convert sheet to a 2D array of cells
        const rows = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
        const foundEmails = [];

        // Scan every cell in the spreadsheet for email-like patterns
        rows.forEach(row => {
          if (Array.isArray(row)) {
            row.forEach(cell => {
              if (cell !== null && cell !== undefined) {
                const trimmedCell = String(cell).trim();
                if (emailRegex.test(trimmedCell)) {
                  foundEmails.push(trimmedCell.toLowerCase());
                }
              }
            });
          }
        });

        // Also fallback to sheet_to_json key scans in case of complex formats
        const objects = XLSX.utils.sheet_to_json(worksheet);
        objects.forEach(obj => {
          Object.values(obj).forEach(val => {
            if (val !== null && val !== undefined) {
              const trimmedVal = String(val).trim();
              if (emailRegex.test(trimmedVal)) {
                foundEmails.push(trimmedVal.toLowerCase());
              }
            }
          });
        });

        // Deduplicate the file elements
        const uniqueFromFile = Array.from(new Set(foundEmails));
        setUploadedEmails(uniqueFromFile);
      } catch (err) {
        console.error("Excel parsing error:", err);
        alert("Failed to parse Excel file. Please ensure it is a valid .xlsx, .xls or .csv file.");
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      processExcelFile(e.target.files[0]);
    }
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processExcelFile(e.dataTransfer.files[0]);
    }
  };

  const clearExcelFile = (e) => {
    e.stopPropagation();
    setExcelFile(null);
    setUploadedEmails([]);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="card">
      <h2 className="card-title">
        <Users size={20} />
        Recipients List
      </h2>

      {/* Excel Drag & Drop Upload Zone */}
      <div 
        className={`dropzone ${dragActive ? 'active' : ''}`}
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current.click()}
      >
        <FileSpreadsheet size={24} style={{ color: excelFile ? 'var(--success)' : 'inherit' }} />
        {excelFile ? (
          <div>
            <p style={{ color: 'var(--text-main)', fontWeight: 600 }}>{excelFile.name}</p>
            <p style={{ fontSize: '0.8rem', color: 'var(--success)', marginTop: '0.25rem' }}>
              ✓ Parsed {uploadedEmails.length} emails
            </p>
            <button 
              type="button" 
              className="btn btn-secondary" 
              onClick={clearExcelFile}
              style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem', marginTop: '0.5rem' }}
            >
              Clear file
            </button>
          </div>
        ) : (
          <>
            <p className="dropzone-text">
              Drag & drop Excel <span>(.xlsx, .xls, .csv)</span>
            </p>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              Automatically scans all columns for email addresses
            </p>
          </>
        )}
        <input 
          type="file" 
          ref={fileInputRef} 
          onChange={handleFileChange} 
          accept=".xlsx,.xls,.csv" 
          style={{ display: 'none' }}
        />
      </div>

      {/* Manual text input */}
      <div className="form-group">
        <label htmlFor="recipientsText">Or paste recipients text (separated by space, comma or newlines)</label>
        <textarea
          id="recipientsText"
          rows={4}
          placeholder="user1@example.com, user2@example.com user3@example.com..."
          value={textInput}
          onChange={(e) => setTextInput(e.target.value)}
        />
      </div>

      {/* Valid recipients counter and preview list */}
      {recipients.length > 0 ? (
        <div>
          <div className="parsed-badge">
            <Check size={14} />
            {recipients.length} Valid {recipients.length === 1 ? 'Recipient' : 'Recipients'} Parsed
          </div>
          
          <div className="recipients-preview">
            {recipients.map((email, idx) => (
              <span key={idx} className="recipient-tag">
                {email}
              </span>
            ))}
          </div>
        </div>
      ) : (
        <div className="alert-box info" style={{ marginBottom: 0 }}>
          <AlertTriangle size={18} />
          <span>Upload an Excel spreadsheet or enter email addresses to begin sending. Duplicate/invalid emails are automatically removed.</span>
        </div>
      )}
    </div>
  );
}
