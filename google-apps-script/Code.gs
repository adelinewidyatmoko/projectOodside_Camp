/**
 * Paste this into the Apps Script editor (Extensions > Apps Script) of the
 * Google Sheet that collects campaign entries, then deploy as a Web App.
 *
 * Columns (created automatically on first run if the sheet is empty):
 * Date Time | Ip Address | Id Participants | Full Name | Instagram User | Whatsapp Number | Status | Winners
 *
 * The Next.js app determines win/lose via instant RNG on submit and sends
 * `won` (boolean) and `code` (string) in the POST body — this script just
 * persists them into the Status/Winners columns, it does not decide them.
 */

const SCRIPT_VERSION = "v9-timestamp-24h"; // bump this string whenever you redeploy, to confirm the live code matches

const SHEET_NAME = "Participants"; // change to match your tab name
const HEADERS = ["Date Time", "Ip Address", "Id Participants ", "Full Name", "Instagram User", "Whatsapp Number", "Status", "Winners"];
const WHATSAPP_COLUMN = 6; // 1-based column number for Whatsapp Number, used for text-format + dedupe

function getSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
  }
  return sheet;
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// One-time cleanup for rows written before the date+time format fix shipped —
// those cells still carry Sheets' default date-only display even though the
// underlying value always had a time component. Not called by the webhook;
// run it manually from the Apps Script editor (select it in the function
// dropdown, then click Run) whenever you need to reformat existing rows.
function backfillDateTimeFormat() {
  const sheet = getSheet();
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return;
  sheet.getRange(2, 1, lastRow - 1, 1).setNumberFormat("dd/mm/yyyy HH:mm:ss");
}

// Called by GET /api/sheets — returns how many people have registered so far.
function doGet(e) {
  const sheet = getSheet();
  const count = Math.max(sheet.getLastRow() - 1, 0); // minus header row
  return jsonResponse({ count: count, version: SCRIPT_VERSION });
}

// Called by POST /api/submit — appends a new participant row.
function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);

  try {
    const body = JSON.parse(e.postData.contents);
    const fullName = (body.full_name || "").toString().trim();
    const instagramUser = (body.instragram_user || "").toString().trim();
    const whatsappNumber = (body.whatsapp_number || "").toString().trim();
    const ipAddress = (body.ip_address || "unknown").toString().trim();
    const won = body.won === true;
    const code = (body.code || "").toString().trim();

    if (!fullName || !instagramUser || !whatsappNumber) {
      return jsonResponse({ error: "Semua data wajib diisi." });
    }

    const sheet = getSheet();
    const data = sheet.getDataRange().getValues();

    // Dedupe by WhatsApp number (digits only) so each person can only enter once.
    const normalizedPhone = whatsappNumber.replace(/\D/g, "");
    for (let i = 1; i < data.length; i++) {
      const existingPhone = (data[i][WHATSAPP_COLUMN - 1] || "").toString().replace(/\D/g, "");
      if (existingPhone && existingPhone === normalizedPhone) {
        return jsonResponse({ alreadyPlayed: true });
      }
    }

    const newId = sheet.getLastRow(); // header occupies row 1, so this becomes the new serial id
    const targetRow = newId + 1;
    const timestamp = new Date();

    // Force the whatsapp_number cell to plain text *before* writing, otherwise
    // Sheets auto-converts numeric-looking strings to a Number and silently
    // drops the leading zero (e.g. "081234..." becomes 81234...), which both
    // corrupts the phone number and breaks the dedupe check above.
    sheet.getRange(targetRow, WHATSAPP_COLUMN).setNumberFormat("@");
    // Explicit date+time format so the column reads clearly (e.g. 02/07/2026 14:35:22).
    // Uses 24-hour "HH" (not "hh") since there's no AM/PM indicator here —
    // "hh" alone would silently mislabel afternoon times as their AM equivalent.
    sheet.getRange(targetRow, 1).setNumberFormat("dd/mm/yyyy HH:mm:ss");
    sheet.getRange(targetRow, 1, 1, HEADERS.length)
      .setValues([[timestamp, ipAddress, newId, fullName, instagramUser, whatsappNumber, won ? "✅ Won" : "Lost", (won && code) ? code : ""]]);

    return jsonResponse({ success: true, scanOrder: newId });
  } catch (err) {
    return jsonResponse({ error: "Server error: " + err.message });
  } finally {
    lock.releaseLock();
  }
}
