/* create-bill.js - the Create bill page.
   Flow: tap dishes -> enter customer name -> tick payment type -> Print bills
         -> bill is SAVED -> customer bill + kitchen bill are printed -> screen clears for the next customer */
if (SB.requireLogin() && SB.requireDate()) {      // must be logged in and have chosen a date

  SB.nav('bill');                                 // draw the green menu bar
  const $ = id => document.getElementById(id);    // shortcut: $('total') = the element with id="total"
  const date = SB.workDate();                     // the billing date chosen on the home page
  const M = SB.menu();                            // dishes saved from the Add dishes page
  let bill = [];                                  // the bill being made: [{id,name,rate,qty}]

  // nextNo(): the next bill number for this date (1, 2, 3 ... restarts each date)
  const nextNo = () => SB.sales().filter(x => x.date === date).reduce((a, x) => Math.max(a, x.no), 0) + 1;
  // total(): adds up rate x quantity of every line
  const total = () => bill.reduce((a, b) => a + b.rate * b.qty, 0);

  /* ---- Left side: draw the dish buttons (filtered by the search box) ---- */
  function dishes() {
    const q = $('find').value.trim().toLowerCase(), l = M.filter(m => m.name.toLowerCase().includes(q));
    $('dishes').innerHTML = l.length
      ? l.map(m => `<button class="dish" data-id="${m.id}">${m.img ? `<img src="${m.img}" alt="">` : `<div class="ph">${SB.esc(m.name.charAt(0).toUpperCase())}</div>`}<b>${SB.esc(m.name)}</b><span>${SB.money(m.rate)}</span></button>`).join('')
      : `<div class="empty">${M.length ? 'No dish matches your search.' : 'No dishes yet. The owner can add them in Add dishes.'}</div>`;
  }

  /* ---- Right side: draw the bill lines and total ---- */
  function render() {
    $('billNo').textContent = '· Bill #' + nextNo();
    $('billBox').innerHTML = bill.length
      ? `<table><thead><tr><th>Dish</th><th>Qty</th><th class="r">Amount</th><th></th></tr></thead><tbody>` +
        bill.map((b, i) => `<tr><td>${SB.esc(b.name)}<div class="mut">${SB.money(b.rate)} each</div></td>
          <td><span class="qty"><button data-q="${i}" data-d="-1" aria-label="Less">−</button><b>${b.qty}</b><button data-q="${i}" data-d="1" aria-label="More">+</button></span></td>
          <td class="r">${SB.money(b.rate * b.qty)}</td><td><button class="x" data-rm="${i}" aria-label="Remove">✕</button></td></tr>`).join('') + `</tbody></table>`
      : '<div class="empty">Tap a dish to add it.</div>';
    $('total').textContent = SB.money(total());
  }

  /* ---- Payment type check boxes ---- */
  // Draw one check box for each name in PAYMENT_TYPES (config.js). The first one is ticked by default.
  function drawPayments() {
    $('pay').innerHTML = SB_CONFIG.PAYMENT_TYPES.map((t, i) =>
      `<label class="payopt"><input type="checkbox" value="${SB.esc(t)}" ${i === 0 ? 'checked' : ''}> ${SB.esc(t)}</label>`).join('');
  }
  // A bill has ONE payment type, so ticking one box un-ticks the others.
  $('pay').onchange = e => { if (e.target.checked) $('pay').querySelectorAll('input').forEach(c => { if (c !== e.target) c.checked = false; }); };
  // chosenPayment(): the ticked payment type ('' if none is ticked)
  const chosenPayment = () => { const c = $('pay').querySelector('input:checked'); return c ? c.value : ''; };

  /* ---- Clicks ---- */
  $('find').oninput = dishes;                                       // typing in search box
  $('dishes').onclick = e => {                                      // tapping a dish adds it (or adds 1 more)
    const b = e.target.closest('[data-id]'); if (!b) return;
    const m = M.find(x => x.id == b.dataset.id), f = bill.find(x => x.id === m.id);
    if (f) f.qty++; else bill.push({ id: m.id, name: m.name, rate: m.rate, qty: 1 });
    render();
  };
  $('billBox').onclick = e => {                                     // + / - / remove buttons on the bill
    const q = e.target.closest('[data-q]'), rm = e.target.closest('[data-rm]');
    if (q) { const i = +q.dataset.q; bill[i].qty += +q.dataset.d; if (bill[i].qty < 1) bill.splice(i, 1); }
    if (rm) bill.splice(+rm.dataset.rm, 1);
    render();
  };
  // reset(): empty bill, empty customer name, payment back to the first type
  function reset() { bill = []; $('cust').value = ''; drawPayments(); render(); }
  $('clear').onclick = () => { if (!bill.length || confirm('Clear this bill?')) reset(); };

  /* ---- BILL 1: customer bill (items, quantity, rate, amount, total, payment type) ---- */
  function customerBill(sale) {
    const s = SB.settings();
    return `<div class="shop">${SB.esc(s.shop)}</div>${s.addr ? `<div class="c">${SB.esc(s.addr)}</div>` : ''}<div class="dash"></div>
      <div>Bill #${sale.no} &nbsp; ${SB.esc(SB.fmtDate(sale.date))} ${sale.time}</div>
      <div>Customer: ${SB.esc(sale.customer)}</div><div>Payment: ${SB.esc(sale.payment)}</div><div class="dash"></div>
      <table><thead><tr><th style="text-align:left">Item</th><th>Qty</th><th style="text-align:right">Amt</th></tr></thead><tbody>` +
      sale.items.map(i => `<tr><td>${SB.esc(i.name)}<br>@${i.rate}</td><td style="text-align:center">${i.qty}</td><td style="text-align:right">${(i.rate * i.qty).toFixed(2)}</td></tr>`).join('') +
      `</tbody></table><div class="dash"></div><div class="tt"><span>TOTAL</span><span>${SB.money(sale.total)}</span></div><div class="dash"></div>
      <div class="c">Thank you, visit again!</div>`;
  }
  /* ---- BILL 2: kitchen order slip (dish names and quantity only, NO prices) ---- */
  function kitchenBill(sale) {
    return `<div class="shop">KITCHEN ORDER</div><div class="dash"></div>
      <div>Bill #${sale.no} &nbsp; ${sale.time}</div><div>Customer: ${SB.esc(sale.customer)}</div><div class="dash"></div>` +
      sale.items.map(i => `<div class="kitem">${i.qty} × ${SB.esc(i.name)}</div>`).join('') +
      `<div class="dash"></div><div class="c">--- end of order ---</div>`;
  }

  /* ---- PRINT BILLS button ---- */
  $('print').onclick = () => {
    if (!bill.length) { alert('Add at least one dish first.'); return; }
    const payment = chosenPayment();
    if (!payment) { alert('Please tick a payment type.'); return; }

    // 1) Build the sale record that will be stored forever in the history
    const now = new Date();
    const sale = {
      id: Date.now(),                                                     // unique id
      no: nextNo(),                                                       // bill number for this date
      date,                                                               // billing date
      time: String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0'),
      customer: $('cust').value.trim() || 'Walk-in',                      // blank name becomes Walk-in
      payment,                                                            // Cash / UPI / Card ...
      items: bill.map(b => ({ name: b.name, rate: b.rate, qty: b.qty })), // copy of dish name+rate at the time of sale
      total: total(),
      synced: false                                                       // not yet sent to Google Sheets
    };
    if (!SB.addSale(sale)) return;          // 2) SAVE FIRST, so a bill is never lost even if printing fails

    // 3) Set the paper size (80mm or 58mm) from Shop settings
    const p = SB.settings().paper === '58' ? 58 : 80;
    let st = document.getElementById('pageSize');
    if (!st) { st = document.createElement('style'); st.id = 'pageSize'; document.head.appendChild(st); }
    st.textContent = `@page{size:${p}mm auto;margin:0}#receipt,#kitchen{width:${p - 4}mm}`;

    // 4) Fill both bills and print them together (customer bill first, then kitchen bill)
    $('receipt').innerHTML = customerBill(sale);
    $('kitchen').innerHTML = kitchenBill(sale);
    SB.sync();                              // copy to Google Sheets if linked
    window.print();                         // opens the print dialog with both bills
    reset();                                // ready for the next customer
  };

  // Start the page
  drawPayments(); dishes(); render(); SB.sync();
}
