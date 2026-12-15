/* login.js - checks the Login ID and password on the login page */
if (SB.isLoggedIn()) location.replace('index.html');                    // already logged in -> go to home
document.getElementById('shopName').textContent = SB.settings().shop;  // show the shop name on the login box

document.getElementById('loginForm').addEventListener('submit', e => {
  e.preventDefault();                                                   // stop the page from reloading
  const id = document.getElementById('lid').value.trim();               // typed Login ID
  const pw = document.getElementById('lpw').value;                      // typed password
  if (SB.tryLogin(id, pw)) {
    location.href = 'index.html';                                       // correct -> open the home page
  } else {
    document.getElementById('lerr').textContent = 'Wrong login ID or password.';   // wrong -> show message
    document.getElementById('lpw').select();
  }
});
