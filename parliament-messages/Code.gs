/**
 * Parliament Session – Teacher Messages
 * Paste this into Extensions > Apps Script of your Google Sheet.
 * Also add an HTML file named "Index" (paste Index.html into it).
 */

const MESSAGES_SHEET = 'Messages';
const TEACHERS_SHEET = 'Teachers';

// Serves the form page to teachers.
function doGet() {
  setup_();
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Parliament Session – Teacher Messages')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

// Creates the two tabs the first time, with headers.
function setup_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let t = ss.getSheetByName(TEACHERS_SHEET);
  if (!t) {
    t = ss.insertSheet(TEACHERS_SHEET);
    t.getRange('A1:B1').setValues([['Teacher Name', 'Subject / Class (optional)']]).setFontWeight('bold');
    t.getRange('A2').setValue('Type teacher names from row 2 downwards');
  }
  let m = ss.getSheetByName(MESSAGES_SHEET);
  if (!m) {
    m = ss.insertSheet(MESSAGES_SHEET);
    m.getRange('A1:F1')
      .setValues([['Submitted At', 'Session Date', 'Teacher', 'Message Type', 'Message', 'Read Out?']])
      .setFontWeight('bold');
    m.setFrozenRows(1);
    m.setColumnWidth(5, 450);
  }
}

// Called by the page to fill the dropdown.
function getTeachers() {
  setup_();
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(TEACHERS_SHEET);
  const last = sh.getLastRow();
  if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, 1).getValues()
    .map(r => String(r[0]).trim())
    .filter(n => n && !n.startsWith('Type teacher names'));
}

// Called by the page when a teacher presses Submit.
function submitMessage(data) {
  if (!data || !data.teacher || !data.message || !String(data.message).trim()) {
    throw new Error('Please choose your name and write a message.');
  }
  setup_();
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(MESSAGES_SHEET);
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    sh.appendRow([
      new Date(),
      data.sessionDate || '',
      data.teacher,
      data.type || 'General',
      String(data.message).trim(),
      false
    ]);
    sh.getRange(sh.getLastRow(), 6).insertCheckboxes();
  } finally {
    lock.releaseLock();
  }
  return 'ok';
}
