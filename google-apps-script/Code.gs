/**
 * Paste this into the Apps Script editor (Extensions > Apps Script) of the
 * Google Sheet that collects campaign entries, then deploy as a Web App.
 *
 * Columns (created automatically on first run if the sheet is empty):
 * id_participants | full_name | instragram_user | whatsapp_number | status | winners
 */

const SCRIPT_VERSION = "v2-textfix"; // bump this string whenever you redeploy, to confirm the live code matches

const SHEET_NAME = "Participants"; // change to match your tab name
const HEADERS = ["id_participants", "full_name", "instragram_user", "whatsapp_number", "status", "winners"];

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

    if (!fullName || !instagramUser || !whatsappNumber) {
      return jsonResponse({ error: "Semua data wajib diisi." });
    }

    const sheet = getSheet();
    const data = sheet.getDataRange().getValues();

    // Dedupe by WhatsApp number (digits only) so each person can only enter once.
    const normalizedPhone = whatsappNumber.replace(/\D/g, "");
    for (let i = 1; i < data.length; i++) {
      const existingPhone = (data[i][3] || "").toString().replace(/\D/g, "");
      if (existingPhone && existingPhone === normalizedPhone) {
        return jsonResponse({ alreadyPlayed: true });
      }
    }

    const newId = sheet.getLastRow(); // header occupies row 1, so this becomes the new serial id
    const targetRow = newId + 1;

    // Force the whatsapp_number cell to plain text *before* writing, otherwise
    // Sheets auto-converts numeric-looking strings to a Number and silently
    // drops the leading zero (e.g. "081234..." becomes 81234...), which both
    // corrupts the phone number and breaks the dedupe check above.
    sheet.getRange(targetRow, 4).setNumberFormat("@");
    sheet.getRange(targetRow, 1, 1, HEADERS.length)
      .setValues([[newId, fullName, instagramUser, whatsappNumber, "registered", ""]]);

    return jsonResponse({ success: true, scanOrder: newId });
  } catch (err) {
    return jsonResponse({ error: "Server error: " + err.message });
  } finally {
    lock.releaseLock();
  }
}
