# Bulk Email Sender Dashboard

A premium, high-performance web application that allows you to send bulk, unlimited emails using custom SMTP configurations. It supports uploading Excel sheets, pasting plain text lists, attaching files, pacing emails to avoid spam filters, and tracking live progress.

Built using a modern **ReactJS** frontend and a **Node.js/Express & Nodemailer** backend with an elegant dark glassmorphic design theme.

---

## Key Features

1. **Flexible Recipient Input**:
   - **Excel Sheet Upload**: Drag and drop `.xlsx`, `.xls`, or `.csv` files. The app automatically scans all cells in the sheet and extracts email addresses, meaning you don't have to name columns specifically.
   - **Manual Text Input**: Paste raw email lists separated by commas, semicolons, spaces, or newlines.
   - **Auto-deduplication**: Automatically merges lists, removes duplicate emails, and sanitizes invalid formats.

2. **Advanced Email Composer**:
   - Write custom email subjects.
   - Compose using **Plain Text** or **HTML** templates (featuring a live HTML rendering preview pane).
   - Supports **multiple file attachments** of any type (e.g. PDF, Image, Zip). Files are automatically read and encoded as base64, leaving the server completely stateless.

3. **Robust SMTP Configuration**:
   - Enter custom SMTP settings (Host, Port, Username, App Password, Sender Details).
   - Includes a **Test Connection** button that runs an immediate authentication handshake verify checks.
   - Safely preserves config settings in the browser's `localStorage` (except the password, which resets for security).

4. **Interactive Progress Control**:
   - **Campaign Controllers**: Play, Pause, Resume, and Stop controls to manage the dispatch loop in real-time.
   - **Dynamic Progress Bar**: Beautiful glowing progress bar with percentage tracking.
   - **Live Campaign Stats**: Displays total queue size, sent successes, failed errors, and pending counts.
   - **Pacing Interval**: Configurable delay (in seconds) between dispatches to dodge spam filters and rate limits.
   - **Timing Calculations**: Real-time timer and estimated time remaining calculator.

5. **Campaign Auditing Logs**:
   - Live event dispatch log table.
   - Search logs by email and filter by dispatch status.
   - **CSV Exporter**: Click to export full campaign log results to a CSV file.

---

## Installation & Set-Up

### Prerequisites
- [Node.js](https://nodejs.org/) (v18 or higher recommended)
- `npm` (installed automatically with Node.js)

### Setup Steps
1. Open your terminal in this project directory.
2. Install dependencies:
   ```bash
   npm install
   ```

3. Launch both the React client and Express server concurrently in development mode:
   ```bash
   npm run dev
   ```

4. Open your browser and navigate to:
   ```
   http://localhost:5173
   ```
   *(Note: The React client automatically proxies API requests to the backend server running on `http://localhost:5000`)*.

---

## SMTP Configuration Tips

### 📧 Gmail SMTP setup
For Gmail, you cannot use your regular password. Follow these steps:
1. Go to your Google Account Settings -> **Security**.
2. Under "How you sign in to Google," make sure **2-Step Verification** is turned ON.
3. Click on **2-Step Verification**, scroll to the bottom, and select **App passwords**.
4. Enter a name (e.g. "Bulk Email Sender") and click **Create**.
5. Copy the **16-character code** (e.g. `abcd efgh ijkl mnop`).
6. Paste this code into the SMTP Password field in the dashboard.
7. Use these settings:
   - **SMTP Host**: `smtp.gmail.com`
   - **SMTP Port**: `465` (SSL/TLS Checked) or `587` (SSL/TLS Unchecked)

### 📧 Outlook SMTP setup
- **SMTP Host**: `smtp.office365.com`
- **SMTP Port**: `587`
- **SSL/TLS**: Unchecked (Standard STARTTLS)
- **Password**: Your normal Outlook password (or App Password if 2FA is active)

---

## Production Deployment

To package the app for production, build the static React frontend so Express can serve it under a single process:

1. Compile the React build:
   ```bash
   npm run build
   ```

2. Start the Express server:
   ```bash
   npm start
   ```

3. The app will be available on:
   ```
   http://localhost:5000
   ```
