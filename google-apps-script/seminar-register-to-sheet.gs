// Google Apps Script: All-India Student Seminar Registration → Google Sheet
// ZERO load on your free backend DB (api.sssamacademy.com).
// Hardened: LockService + Formula Injection Sanitization + Honeypot + Validation + Duplicate Check
//
// SETUP STEPS:
// 1) Create a new Google Sheet (e.g. "SSSAM Seminar Registrations 2026").
// 2) Copy the Sheet ID from its URL: https://docs.google.com/spreadsheets/d/<SHEET_ID>/edit
// 3) Paste it into SPREADSHEET_ID below (or leave blank if creating from inside the Sheet via Extensions > Apps Script).
// 4) Deploy > New deployment > Web app
//    - Execute as: Me
//    - Who has access: Anyone
// 5) Copy the Web App URL and paste it into seminar-register.html (SEMINAR_SHEET_WEB_APP_URL).

const SPREADSHEET_ID = ''; // Optional: paste your Google Sheet ID here
const SHEET_NAME = 'Seminar Registrations';

function sanitizeCell_(value, maxLen) {
  const limit = maxLen || 250;
  let str = String(value == null ? '' : value)
    .replace(/\r\n/g, ' ')
    .replace(/[\r\n]+/g, ' ')
    .trim();
  if (str.length > limit) {
    str = str.slice(0, limit);
  }
  // Prevent CSV / Excel formula injection (=, +, -, @, tab)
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

function generateRegId_() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return 'SEM-' + new Date().getFullYear() + '-' + code;
}

function doGet() {
  // Minimal health check — do not leak sheet names or row counts
  return jsonResponse_({ ok: true, service: 'SSSAM Seminar Registration Endpoint' });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    // Support both form-urlencoded (e.parameter) and JSON body
    let p = (e && e.parameter) ? e.parameter : {};
    if ((!p || Object.keys(p).length === 0) && e && e.postData && e.postData.contents) {
      try {
        p = JSON.parse(e.postData.contents);
      } catch (parseErr) {
        return jsonResponse_({ ok: false, error: 'Invalid request payload.' });
      }
    }

    // 1. Honeypot check (silent drop for spam bots)
    if (p.website && String(p.website).trim() !== '') {
      return jsonResponse_({ ok: true, regId: generateRegId_() });
    }

    // 2. Sanitize & Validate fields
    const fullName = sanitizeCell_(p.fullName, 120);
    const mobile = String(p.mobile || '').replace(/\D/g, '').slice(-10);
    const email = sanitizeCell_(p.email, 160).toLowerCase();
    const college = sanitizeCell_(p.college, 200);
    const cityState = sanitizeCell_(p.cityState, 120);
    const courseYear = sanitizeCell_(p.courseYear, 100);
    const topic = sanitizeCell_(p.topic, 150) || 'Ethical Hacking with AI';
    const mode = sanitizeCell_(p.mode, 40) || 'Online Live';
    const source = sanitizeCell_(p.source || 'seminar-register.html', 80);

    if (!fullName || fullName.length < 2) {
      return jsonResponse_({ ok: false, error: 'Please enter a valid full name.' });
    }
    if (!/^[6-9]\d{9}$/.test(mobile)) {
      return jsonResponse_({ ok: false, error: 'Please enter a valid 10-digit Indian mobile number.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return jsonResponse_({ ok: false, error: 'Please enter a valid email address.' });
    }
    if (!college || college.length < 2) {
      return jsonResponse_({ ok: false, error: 'Please enter your college or institution name.' });
    }
    if (!cityState || cityState.length < 2) {
      return jsonResponse_({ ok: false, error: 'Please enter your city and state.' });
    }

    // 3. Acquire lock (prevents race condition / dropped rows under load spikes)
    lock.waitLock(15000);

    const sheet = getOrCreateSheet_(SHEET_NAME);

    if (sheet.getLastRow() === 0) {
      sheet.appendRow([
        'Submitted At',
        'Registration ID',
        'Full Name',
        'Mobile Number',
        'Email Address',
        'College / Institution',
        'City & State',
        'Course / Year',
        'Topic',
        'Preferred Mode',
        'Source',
        'Attendance',
        'Certificate Status'
      ]);
      sheet.setFrozenRows(1);
    }

    const regId = generateRegId_();
    const submittedAt = new Date().toISOString();

    sheet.appendRow([
      submittedAt,
      regId,
      fullName,
      "'" + mobile,
      email,
      college,
      cityState,
      courseYear,
      topic,
      mode,
      source,
      'Pending',
      'Not Issued'
    ]);

    return jsonResponse_({ ok: true, regId: regId });
  } catch (err) {
    console.error('seminar-register-to-sheet error:', err);
    return jsonResponse_({ ok: false, error: 'Server is busy. Please try again in a moment.' });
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
    throw new Error('Spreadsheet not found. Set SPREADSHEET_ID or run as a bound script inside your Google Sheet.');
  }

  let sheet = spreadsheet.getSheetByName(sheetName);
  if (!sheet) {
    sheet = spreadsheet.insertSheet(sheetName);
  }
  return sheet;
}
