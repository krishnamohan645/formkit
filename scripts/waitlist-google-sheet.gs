// Paste into Google Sheets > Extensions > Apps Script, then deploy as a Web app
// (Execute as: Me, Who has access: Anyone). Put its /exec URL in VITE_WAITLIST_URL.
function doPost(e) {
  var ok = false;
  try {
    var email = String(JSON.parse(e.postData.contents).email || "").trim().toLowerCase();
    // Must start with a letter or number, so a value can never run as a sheet formula.
    if (email.length <= 254 && /^[a-z0-9][^\s@]*@[^\s@]+\.[^\s@]+$/.test(email)) {
      SpreadsheetApp.getActiveSpreadsheet().getSheets()[0].appendRow([new Date(), email]);
      ok = true;
    }
  } catch (err) {
    console.error(err);
  }
  return ContentService.createTextOutput(JSON.stringify({ ok: ok })).setMimeType(
    ContentService.MimeType.JSON
  );
}
