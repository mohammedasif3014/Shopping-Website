// =====================================================================
// google-apps-script.gs  (OPTIONAL: keeps a second copy of every bill in Google Sheets)
// HOW TO USE:
//  1. Open a new Google Sheet > Extensions > Apps Script > paste this whole file > Save.
//  2. Deploy > New deployment > type "Web app" > Execute as: Me > Who has access: Anyone > Deploy.
//  3. Copy the "Web app URL" and paste it in the website: Add dishes > Shop settings > Google Sheets link.
// If you used an older version of this file, deploy again (New deployment) so the Payment column is added.
// =====================================================================
function doPost(e) {
  const d = JSON.parse(e.postData.contents);                 // the bill sent by the website
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  // One sheet per date. It is created automatically the first time a bill of that date arrives.
  let sh = ss.getSheetByName(d.date);
  if (!sh) {
    sh = ss.insertSheet(d.date);
    sh.appendRow(['Bill No', 'Time', 'Customer', 'Payment', 'Items (qty × rate)', 'Total', 'ID']);
    sh.setFrozenRows(1);
  }

  // If this bill was already saved (same ID), skip it so there are no duplicates.
  if (sh.createTextFinder(String(d.id)).matchEntireCell(true).findNext()) {
    return ContentService.createTextOutput('duplicate');
  }

  // One new row for each customer bill.
  sh.appendRow([d.no, d.time, d.customer, d.payment, d.items, d.total, d.id]);

  // "Revenue" sheet: one row per date with number of bills and total revenue.
  let rv = ss.getSheetByName('Revenue') || ss.insertSheet('Revenue', 0);
  if (rv.getLastRow() === 0) { rv.getRange('A:A').setNumberFormat('@'); rv.appendRow(['Date', 'Bills', 'Revenue']); }
  const f = rv.createTextFinder(d.date).matchEntireCell(true).findNext();
  if (f) {
    const r = f.getRow();
    rv.getRange(r, 2).setValue(rv.getRange(r, 2).getValue() + 1);
    rv.getRange(r, 3).setValue(rv.getRange(r, 3).getValue() + d.total);
  } else {
    rv.appendRow([d.date, 1, d.total]);
  }
  return ContentService.createTextOutput('ok');
}
