/* home.js - the entrance page: shows shop name, asks the date once, shows the 3 menu tiles */
if (SB.requireLogin()) {                                   // not logged in -> sent to login.html

  sessionStorage.removeItem('sb.unlocked');                // coming Home locks the owner pages again

  const s = SB.settings();
  document.getElementById('shopName').textContent = s.shop;                 // shop name in the banner
  document.getElementById('shopAddr').textContent = s.addr || 'Billing desk';
  document.title = s.shop;                                                  // browser tab title
  document.getElementById('logout').onclick = SB.logout;                    // Log out button

  // showMenu(): hide the date box and show the three tiles
  function showMenu() {
    document.getElementById('dateCard').hidden = true;
    document.getElementById('tiles').hidden = false;
    document.getElementById('today').textContent = SB.fmtDate(SB.workDate());
  }

  if (SB.workDate()) {
    showMenu();                                            // date already chosen in this session
  } else {
    const inp = document.getElementById('workDate');
    document.getElementById('dateCard').hidden = false;    // first time: ask for the date
    inp.value = SB.today();                                // pre-fill with the computer's date
    document.getElementById('start').onclick = () => {
      if (!inp.value) { inp.focus(); return; }             // a date is required
      SB.setWorkDate(inp.value);                           // remember it for this session
      showMenu();
    };
  }
  SB.sync();                                               // send any unsent bills to Google Sheets (if linked)
}
