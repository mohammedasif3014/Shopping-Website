/* =====================================================================
   config.js  -  YOUR PRIVATE SETTINGS
   ---------------------------------------------------------------------
   This is the ONLY file you edit to change the login ID and passwords.
   Open it in Notepad or VS Code, change the text between the quotes,
   save the file, then refresh the website in the browser.

   NOTE: anyone who can open the website files on this computer can read
   this file. It keeps customers and casual staff out. It is not bank-level
   security, so keep the folder on a computer only you and your staff use.
   ===================================================================== */
const SB_CONFIG = {

  // 1) LOGIN PAGE: the ID and password typed on login.html to open the application
  LOGIN_ID: 'admin',
  LOGIN_PASSWORD: 'shop@123',

  // 2) OWNER PASSWORD: asked again on the "Add dishes" and "History of sale" pages
  //    (so staff who can bill cannot change rates or see the sales history)
  OWNER_PASSWORD: 'owner@123',

  // 3) PAYMENT TYPES: shown as check boxes on the Create bill page.
  //    Add or remove names here, for example ['Cash', 'UPI', 'Card', 'Zomato'].
  PAYMENT_TYPES: ['Cash', 'UPI', 'Card']
};
