// Google Apps Script: Save About page demo form submissions to Google Sheet
// Hardened version: LockService + Formula Injection Sanitization + Input Validation + Minimal doGet()
// 1) Create/choose a Google Sheet and note its ID below (recommended).
// 2) Open Extensions > Apps Script and paste this file.
// 3) Deploy > New deployment > Web app
//    - Execute as: Me
//    - Who has access: Anyone
// 4) Copy Web App URL and paste it in components/about.js (DEMO_SHEET_WEB_APP_URL).

const SPREADSHEET_ID = '1ZY3URfI9WyK4yPQqrAzWvSKRFuAv-khWn7_vkatkog8';
const SHEET_NAME = 'Demo Booking Data';

function sanitizeCell_(value, maxLen) {
  const limit = maxLen || 300;
  let str = String(value == null ? '' : value).replace(/\r\n/g, ' ').replace(/[\r\n]+/g, ' ').trim();
  if (str.length > limit) {
    str = str.slice(0, limit);
  }
  // Prevent CSV / spreadsheet formula injection (=, +, -, @, tab)
  if (/^[=+\-@\t]/.test(str)) {
    str = "'" + str;
  }
  return str;
}

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  // Minimal health check — do not leak sheet names or row counts publicly
  return jsonResponse_({ ok: true, service: 'SSSAM Demo Form Endpoint' });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const p = (e && e.parameter) ? e.parameter : {};

    // Honeypot check (if bots fill the hidden "website" field, silently accept & drop)
    if (p.website && String(p.website).trim() !== '') {
      return jsonResponse_({ ok: true });
    }

    const name = sanitizeCell_(p.name, 120);
    const phone = sanitizeCell_(p.phone, 20).replace(/\D/g, '');
    const email = sanitizeCell_(p.email, 160);

    if (!name || name.length < 2) {
      return jsonResponse_({ ok: false, error: 'Valid name is required.' });
    }
    if (phone && !/^\d{10,12}$/.test(phone)) {
      return jsonResponse_({ ok: false, error: 'Invalid mobile number.' });
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return jsonResponse_({ ok: false, error: 'Invalid email address.' });
    }

    // Acquire script lock to prevent concurrent row overwrite / loss
    lock.waitLock(10000);

    const sheet = getOrCreateSheet_(SHEET_NAME);

    if (sheet.getLastRow() === 0) {
      sheet.appendRow([
        'Submitted At',
        'Page',
        'Full Name',
        'Mobile Number',
        'Email Address',
        'Course Interested In',
        'Preferred Demo Date',
        'Preferred Demo Time',
        'Mode of Learning',
        'Message / Questions'
      ]);
    }

    sheet.appendRow([
      sanitizeCell_(p.submitted_at || new Date().toISOString(), 40),
      sanitizeCell_(p.page || 'about.html', 80),
      name,
      phone ? "'" + phone : '',
      email,
      sanitizeCell_(p.course, 150),
      sanitizeCell_(p.demo_date, 40),
      sanitizeCell_(p.demo_time, 40),
      sanitizeCell_(p.mode, 40),
      sanitizeCell_(p.message, 500)
    ]);

    return jsonResponse_({ ok: true });
  } catch (err) {
    console.error('demo-form-to-sheet error:', err);
    return jsonResponse_({ ok: false, error: 'Submission could not be saved. Please try again.' });
  } finally {
    try {
      if (lock.hasLock()) lock.releaseLock();
    } catch (releaseErr) {
      // ignore
    }
  }
}

function getOrCreateSheet_(sheetName) {
  const spreadsheet = SPREADSHEET_ID
    ? SpreadsheetApp.openById(SPREADSHEET_ID)
    : SpreadsheetApp.getActiveSpreadsheet();

  if (!spreadsheet) {
    throw new Error('Spreadsheet not found. Set SPREADSHEET_ID or use a bound script from the target Sheet.');
  }

  let sheet = spreadsheet.getSheetByName(sheetName);
  if (!sheet) {
    sheet = spreadsheet.insertSheet(sheetName);
  }
  return sheet;
}
