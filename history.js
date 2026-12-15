/* history.js - History of sale page (owner only).
   Shows revenue, payment-type totals, product totals, every transaction, and downloads the Excel worksheet. */
if (SB.requireLogin() && SB.requireDate()) { SB.nav('history', true); SB.gate(init); }   // owner password, then init()

function init() {
  const $ = id => document.getElementById(id);
  $('app').hidden = false;
  $('from').value = $('to').value = SB.workDate();      // start by showing the billing date only

  /* ---- Calculation helpers ---- */
  // inRange(): all saved sales between the From and To dates, oldest first
  const inRange = () => {
    const f = $('from').value || '0000-00-00', t = $('to').value || '9999-99-99';
    return SB.sales().filter(s => s.date >= f && s.date <= t).sort((a, b) => a.date === b.date ? a.id - b.id : (a.date < b.date ? -1 : 1));
  };
  const sum = l => l.reduce((a, s) => a + s.total, 0);                  // total money of a list of bills
  const payOf = s => s.payment || 'Not recorded';                       // old bills made before payment types existed
  // products(): total quantity and amount sold for each dish
  function products(l) {
    const m = {};
    l.forEach(s => s.items.forEach(i => { const p = m[i.name] || (m[i.name] = { name: i.name, qty: 0, amount: 0 }); p.qty += i.qty; p.amount += i.rate * i.qty; }));
    return Object.values(m).sort((a, b) => b.amount - a.amount);
  }
  // payments(): number of bills and amount for each payment type
  function payments(l) {
    const m = {};
    l.forEach(s => { const p = m[payOf(s)] || (m[payOf(s)] = { type: payOf(s), bills: 0, amount: 0 }); p.bills++; p.amount += s.total; });
    return Object.values(m).sort((a, b) => b.amount - a.amount);
  }
  const dates = l => [...new Set(l.map(s => s.date))].sort();           // list of different dates

  /* ---- Draw everything on screen ---- */
  function render() {
    const l = inRange(), prod = products(l), days = dates(l), pays = payments(l);
    $('stats').innerHTML = `<div class="stat"><span>Total revenue</span><b>${SB.money(sum(l))}</b></div><div class="stat"><span>Bills</span><b>${l.length}</b></div><div class="stat"><span>Items sold</span><b>${prod.reduce((a, p) => a + p.qty, 0)}</b></div>`;
    $('pay').innerHTML = pays.length ? `<table><thead><tr><th>Payment type</th><th class="r">Bills</th><th class="r">Amount</th></tr></thead><tbody>` + pays.map(p => `<tr><td>${SB.esc(p.type)}</td><td class="r">${p.bills}</td><td class="r">${SB.money(p.amount)}</td></tr>`).join('') + `</tbody></table>` : '<div class="empty">No sales in these dates.</div>';
    $('prod').innerHTML = prod.length ? `<table><thead><tr><th>Product</th><th class="r">Qty sold</th><th class="r">Amount</th></tr></thead><tbody>` + prod.map(p => `<tr><td>${SB.esc(p.name)}</td><td class="r">${p.qty}</td><td class="r">${SB.money(p.amount)}</td></tr>`).join('') + `</tbody></table>` : '<div class="empty">No sales in these dates.</div>';
    $('days').innerHTML = days.length ? `<table><thead><tr><th>Date</th><th class="r">Bills</th><th class="r">Revenue</th></tr></thead><tbody>` + days.map(d => { const x = l.filter(s => s.date === d); return `<tr><td>${SB.esc(SB.fmtDate(d))}</td><td class="r">${x.length}</td><td class="r">${SB.money(sum(x))}</td></tr>`; }).join('') + `</tbody></table>` : '<div class="empty">No sales in these dates.</div>';
    $('tx').innerHTML = l.length ? `<table><thead><tr><th>Date</th><th>Time</th><th>Bill</th><th>Customer</th><th>Payment</th><th>Items</th><th class="r">Total</th></tr></thead><tbody>` +
      [...l].reverse().map(s => `<tr><td>${SB.esc(SB.fmtDate(s.date))}</td><td>${s.time}</td><td>#${s.no}</td><td>${SB.esc(s.customer)}</td><td>${SB.esc(payOf(s))}</td><td class="items">${SB.esc(SB.itemsText(s.items))}</td><td class="r">${SB.money(s.total)}</td></tr>`).join('') + `</tbody></table>` : '<div class="empty">No transactions in these dates.</div>';

    // Google Sheets status line and the "send pending" button
    const url = SB.settings().sheetUrl, pend = SB.sales().filter(s => !s.synced).length;
    $('sy').hidden = !(url && pend); $('sy').textContent = 'Send ' + pend + ' pending to Google Sheets';
    $('syInfo').textContent = url ? (pend ? '' : 'All bills are in Google Sheets.') : 'Google Sheets is not linked. You can link it in Add dishes > Shop settings.';

    // Where the data is stored
    const info = SB.storageInfo();
    $('store').innerHTML = `Your sales are saved <b>inside this web browser on this computer</b> (browser "local storage", key <code>sb.sales</code>), at the address <code>${SB.esc(location.origin === 'null' ? 'file:// (opened from a folder)' : location.origin)}</code>. ` +
      `Right now it holds <b>${info.bills} bills</b> (about ${info.kb} KB including the menu and images). They are never deleted by the software. ` +
      `They are lost only if the browser data is cleared or a different browser or address is used. Use <b>Backup (JSON)</b> regularly. ` +
      (url ? 'A second copy of every bill is also sent to your Google Sheet.' : 'You can also keep a second copy in Google Sheets (see Shop settings).');
  }

  /* ---- Buttons and date filter ---- */
  ['from', 'to'].forEach(i => $(i).onchange = render);                                   // changing a date refreshes the page
  $('fToday').onclick = () => { $('from').value = $('to').value = SB.workDate(); render(); };
  $('fAll').onclick = () => { $('from').value = $('to').value = ''; render(); };
  $('sy').onclick = async () => { $('sy').disabled = true; await SB.sync(); $('sy').disabled = false; render(); };

  /* ---- DOWNLOAD WORKSHEET: builds an Excel file for the selected dates ----
     Sheet 1 "Summary": revenue per day, payment totals, product totals.
     Then ONE SHEET PER DATE: one row for each customer bill, the day's total revenue, payment totals and product totals. */
  $('dl').onclick = () => {
    const l = inRange();
    if (!l.length) { alert('There are no sales in the selected dates.'); return; }
    if (typeof XLSX === 'undefined') { alert('The Excel library is missing. Keep the lib folder next to the HTML files.'); return; }
    const wb = XLSX.utils.book_new(), ds = dates(l);

    // --- Summary sheet ---
    const summary = [['Date', 'Bills', 'Revenue']];
    ds.forEach(d => { const x = l.filter(s => s.date === d); summary.push([d, x.length, sum(x)]); });
    summary.push([], ['Total', l.length, sum(l)], [], ['Payment type', 'Bills', 'Amount']);
    payments(l).forEach(p => summary.push([p.type, p.bills, p.amount]));
    summary.push([], ['Product', 'Qty sold', 'Amount']);
    products(l).forEach(p => summary.push([p.name, p.qty, p.amount]));
    const ws0 = XLSX.utils.aoa_to_sheet(summary); ws0['!cols'] = [{ wch: 26 }, { wch: 10 }, { wch: 14 }];
    XLSX.utils.book_append_sheet(wb, ws0, 'Summary');

    // --- One sheet for each date ---
    ds.forEach(d => {
      const x = l.filter(s => s.date === d);
      const rows = [['Bill No', 'Time', 'Customer', 'Payment', 'Items (qty × rate)', 'Total']];     // column headings
      x.forEach(s => rows.push([s.no, s.time, s.customer, payOf(s), SB.itemsText(s.items), s.total]));  // one row per customer
      rows.push([], ['', '', '', '', 'Total revenue', sum(x)], [], ['Payment type', 'Bills', 'Amount']);
      payments(x).forEach(p => rows.push([p.type, p.bills, p.amount]));
      rows.push([], ['Product', 'Qty sold', 'Amount']);
      products(x).forEach(p => rows.push([p.name, p.qty, p.amount]));
      const ws = XLSX.utils.aoa_to_sheet(rows); ws['!cols'] = [{ wch: 22 }, { wch: 10 }, { wch: 20 }, { wch: 14 }, { wch: 60 }, { wch: 14 }];
      XLSX.utils.book_append_sheet(wb, ws, d);                                                         // sheet is named with the date
    });
    const f = $('from').value || ds[0], t = $('to').value || ds[ds.length - 1];
    XLSX.writeFile(wb, 'sales_' + f + (t !== f ? '_to_' + t : '') + '.xlsx');                          // saves to Downloads folder
  };

  /* ---- BACKUP: saves every bill and dish into one JSON file you can keep safe ---- */
  $('bk').onclick = () => SB.download('billing-backup_' + SB.today() + '.json',
    new Blob([JSON.stringify({ saved: new Date().toISOString(), menu: SB.menu(), sales: SB.sales() }, null, 1)], { type: 'application/json' }));

  render();
}
