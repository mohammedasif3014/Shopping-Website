/* =====================================================================
   common.js - code shared by ALL pages. Everything is inside one object called SB.
   Other files call it like:  SB.money(50)  or  SB.sales()
   Sections:  1 Helpers | 2 Saving data | 3 Date | 4 Login | 5 Owner password | 6 Menu bar | 7 Images/Files | 8 Google Sheets
   ===================================================================== */
const SB = (() => {

  /* ---------- 1. SMALL HELPERS ---------- */
  // esc(): makes text safe to show in HTML (so a customer name like <b> cannot break the page)
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  // money(): turns 50 into ₹50.00
  const money = n => '₹' + (Math.round(n * 100) / 100).toFixed(2);
  // itemsText(): turns the items list into one line of text, e.g. "Tea × 2 @ 15, Meals × 1 @ 80"
  const itemsText = items => items.map(i => i.name + ' × ' + i.qty + ' @ ' + i.rate).join(', ');

  /* ---------- 2. SAVING DATA (browser localStorage) ----------
     All shop data is saved in the browser under names starting with "sb."
       sb.menu      = list of dishes (name, rate, image)
       sb.sales     = every bill ever printed  <-- YOUR SALES HISTORY
       sb.settings  = shop name, address, paper width, Google Sheets link  */
  const get = (k, d) => {                       // read a saved value (d = value to use if nothing saved yet)
    try { const v = localStorage.getItem('sb.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; }
  };
  const set = (k, v) => {                       // save a value; shows a warning if the browser storage is full
    try { localStorage.setItem('sb.' + k, JSON.stringify(v)); return true; }
    catch (e) { alert('Could not save: browser storage is full. Download a backup from History of sale, then use smaller or fewer dish photos.'); return false; }
  };
  const settings = () => Object.assign({ shop: 'My Shop', addr: '', sheetUrl: '', paper: '80' }, get('settings', {}));
  const saveSettings = p => set('settings', Object.assign(settings(), p));
  const menu = () => get('menu', []);
  const saveMenu = m => set('menu', m);
  const sales = () => get('sales', []);
  // addSale(): the ONLY way sales are written. There is no delete function, so bills can never be removed from the software.
  const addSale = s => { const a = sales(); a.push(s); return set('sales', a); };
  // storageInfo(): used by the "Where is my data stored" box on the History page
  const storageInfo = () => {
    let chars = 0;
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('sb.')) chars += k.length + localStorage.getItem(k).length; }
    return { bills: sales().length, kb: Math.round(chars * 2 / 1024) };   // browsers keep 2 bytes per character
  };

  /* ---------- 3. BILLING DATE ----------
     The date is asked once on the home page and kept for this session (sessionStorage). */
  const today = () => { const n = new Date(); return n.getFullYear() + '-' + String(n.getMonth() + 1).padStart(2, '0') + '-' + String(n.getDate()).padStart(2, '0'); };
  const workDate = () => sessionStorage.getItem('sb.date');
  const setWorkDate = d => sessionStorage.setItem('sb.date', d);
  const fmtDate = d => d ? new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
  // requireDate(): if no date was chosen yet, send the user back to the home page
  const requireDate = () => { if (!workDate()) { location.replace('index.html'); return false; } return true; };

  /* ---------- 4. LOGIN (ID and password come from config.js) ---------- */
  const isLoggedIn = () => sessionStorage.getItem('sb.login') === '1';
  // requireLogin(): called at the top of every page. Not logged in -> go to login.html
  const requireLogin = () => { if (!isLoggedIn()) { location.replace('login.html'); return false; } return true; };
  // tryLogin(): checks the typed ID and password against config.js
  const tryLogin = (id, pw) => {
    if (id === SB_CONFIG.LOGIN_ID && pw === SB_CONFIG.LOGIN_PASSWORD) { sessionStorage.setItem('sb.login', '1'); return true; }
    return false;
  };
  // logout(): forgets login, owner unlock and billing date, then shows the login page
  const logout = () => { sessionStorage.clear(); location.href = 'login.html'; };

  /* ---------- 5. OWNER PASSWORD (Add dishes and History pages) ---------- */
  // gate(cb): shows a password box. If the owner password (config.js) is right, it runs cb() to show the page.
  function gate(cb) {
    if (sessionStorage.getItem('sb.unlocked') === '1') { cb(); return; }   // already unlocked in this session
    const o = document.createElement('div'); o.className = 'gate';
    o.innerHTML = `<div class="gate-box"><h2>Owner password</h2><p class="mut">This page is for the shop owner.</p>
      <input type="password" id="gp1" placeholder="Owner password" autocomplete="off"><div class="err" id="gerr"></div>
      <button class="pri" id="gok">Open</button><a class="mut" href="index.html">Back to home</a></div>`;
    document.body.appendChild(o);
    const p = o.querySelector('#gp1'), err = o.querySelector('#gerr'); p.focus();
    const go = () => {
      if (p.value === SB_CONFIG.OWNER_PASSWORD) { sessionStorage.setItem('sb.unlocked', '1'); o.remove(); cb(); }
      else { err.textContent = 'Wrong password. Try again.'; p.select(); }
    };
    o.querySelector('#gok').onclick = go;
    o.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
  }

  /* ---------- 6. TOP MENU BAR ---------- */
  // nav(active, locked): draws the green bar. "active" highlights the current page; locked=true adds a Lock button.
  function nav(active, locked) {
    const links = [['bill', 'create-bill.html', 'Create bill'], ['dishes', 'add-dishes.html', 'Add dishes'], ['history', 'history.html', 'History of sale']];
    const n = document.createElement('nav'); n.className = 'top';
    n.innerHTML = `<a class="brand" href="index.html">${esc(settings().shop)}</a>` +
      links.map(l => `<a href="${l[1]}" class="${l[0] === active ? 'on' : ''}">${l[2]}</a>`).join('') +
      `<span class="pill">${esc(fmtDate(workDate()))}</span>` +
      (locked ? '<button id="lockBtn">Lock</button>' : '') + '<button id="outBtn">Log out</button>';
    document.body.prepend(n);
    const lb = n.querySelector('#lockBtn');
    if (lb) lb.onclick = () => { sessionStorage.removeItem('sb.unlocked'); location.href = 'index.html'; };
    n.querySelector('#outBtn').onclick = logout;
  }

  /* ---------- 7. IMAGES AND FILES ---------- */
  // readImg(): shrinks a chosen picture to max 320px so it is small enough to save, returns it as text
  function readImg(file) {
    return new Promise((res, rej) => {
      const r = new FileReader();
      r.onload = () => {
        const im = new Image();
        im.onload = () => {
          const k = Math.min(1, 320 / Math.max(im.width, im.height)), c = document.createElement('canvas');
          c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
          c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
          res(c.toDataURL('image/jpeg', .8));
        };
        im.onerror = rej; im.src = r.result;
      };
      r.onerror = rej; r.readAsDataURL(file);
    });
  }
  // download(): saves a file to the computer's Downloads folder
  function download(name, blob) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  /* ---------- 8. GOOGLE SHEETS (optional copy of every bill) ---------- */
  // sync(): sends bills not yet sent to your Google Sheet. Does nothing if no link is saved in Shop settings.
  let syncing = false;
  async function sync() {
    const url = settings().sheetUrl; if (!url || syncing) return 0;
    syncing = true; const done = [];
    try {
      for (const s of sales().filter(x => !x.synced)) {
        await fetch(url, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ id: s.id, date: s.date, time: s.time, no: s.no, customer: s.customer, payment: s.payment || '', items: itemsText(s.items), total: s.total }) });
        done.push(s.id);                                   // remember which bills were sent
      }
    } catch (e) { /* no internet: try again next time */ }
    if (done.length) { const cur = sales(); cur.forEach(s => { if (done.includes(s.id)) s.synced = true; }); set('sales', cur); }
    syncing = false; return done.length;
  }

  // Everything other files are allowed to use:
  return { esc, money, itemsText, get, set, settings, saveSettings, menu, saveMenu, sales, addSale, storageInfo,
           today, workDate, setWorkDate, fmtDate, requireDate, isLoggedIn, requireLogin, tryLogin, logout, gate, nav, readImg, download, sync };
})();
