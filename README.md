# Shop Billing - multi page website

## Start
Open `login.html` (or `index.html`) in Chrome or Edge. Keep every file and the `lib` folder together.
If pages do not share data, run `python -m http.server 8000` in this folder and open http://localhost:8000
(always open it the SAME way each day, see "Where is my data stored").

## Change login ID / password  (source code only)
Open `config.js` in Notepad or VS Code. Change LOGIN_ID, LOGIN_PASSWORD, OWNER_PASSWORD, save, refresh the browser.
Default values: ID `admin`, password `shop@123`, owner password `owner@123`.  CHANGE THEM before using the shop.

## Files (HTML = page, CSS = looks, JS = behaviour; every file has notes inside)
| Page | HTML | CSS | JS |
|---|---|---|---|
| Login | login.html | login.css | login.js |
| Home | index.html | home.css | home.js |
| Create bill | create-bill.html | create-bill.css | create-bill.js |
| Add dishes | add-dishes.html | add-dishes.css | add-dishes.js |
| History of sale | history.html | history.css | history.js |
| Shared | - | common.css | common.js |
| Your settings | - | - | config.js |
Other: `google-apps-script.gs` (optional Google Sheets copy), `lib/xlsx.full.min.js` (Excel maker).

## Where is my data stored?
* Sales: inside the web browser on this computer (localStorage, key `sb.sales`). The menu is `sb.menu`, shop settings `sb.settings`.
* It is tied to the browser AND the address. Opening the files directly (file://) and opening http://localhost:8000 are two different stores.
* It is not a file you can open. Use History of sale > Backup (JSON) and Download worksheet to get files.
* Optional second copy: Google Sheets (google-apps-script.gs).
* The software has no delete option for sales. They disappear only if the browser data is cleared.
