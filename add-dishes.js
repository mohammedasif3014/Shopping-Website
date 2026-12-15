/* add-dishes.js - the Add dishes page (owner only).
   Handles: owner password, adding/editing/deleting dishes, images, and shop settings. */
if (SB.requireLogin() && SB.requireDate()) { SB.nav('dishes', true); SB.gate(init); }   // gate() asks the owner password, then runs init()

function init() {
  const $ = id => document.getElementById(id);
  $('app').hidden = false;                  // password accepted -> show the page
  let menu = SB.menu();                     // dishes saved so far
  let pending = '';                         // image chosen for the dish being added

  // render(): draws the menu table (image, name, rate, buttons)
  function render() {
    $('menuBox').innerHTML = menu.length
      ? `<table><thead><tr><th>Image</th><th>Dish</th><th class="r">Rate (₹)</th><th></th></tr></thead><tbody>` +
        menu.map(m => `<tr>
          <td style="width:66px"><label title="Change image"><input type="file" accept="image/*" hidden data-img="${m.id}">${m.img ? `<img class="thumb" src="${m.img}" alt="">` : '<div class="ph thumbph">Add image</div>'}</label></td>
          <td><input type="text" value="${SB.esc(m.name)}" data-n="${m.id}" aria-label="Dish name"></td>
          <td class="r"><input class="rate" type="number" min="0" step="0.01" value="${m.rate}" data-r="${m.id}" aria-label="Rate"></td>
          <td class="r">${m.img ? `<button data-rmimg="${m.id}">Remove image</button> ` : ''}<button class="x" data-del="${m.id}">Delete</button></td></tr>`).join('') + `</tbody></table>`
      : '<div class="empty">No dishes yet. Add your first dish above.</div>';
  }
  const save = () => SB.saveMenu(menu);     // save the menu to the browser
  // pick(): reads a chosen image file, shrinks it, then calls cb with the result
  const pick = async (f, cb) => { if (!f) return; try { cb(await SB.readImg(f)); } catch (e) { alert('That file could not be read as a picture.'); } };

  /* ---- Add a new dish ---- */
  $('mImg').onchange = e => { pick(e.target.files[0], v => { pending = v; $('mImgTxt').textContent = 'Image added ✓'; }); e.target.value = ''; };
  $('mAdd').onclick = () => {
    const n = $('mName').value.trim(), r = parseFloat($('mRate').value);
    if (!n || isNaN(r) || r < 0) { $('mName').focus(); return; }                       // name and rate are required
    menu.push({ id: Math.max(0, ...menu.map(x => x.id)) + 1, name: n, rate: r, img: pending });
    if (!save()) return;
    pending = ''; $('mImgTxt').textContent = 'Add image'; $('mName').value = ''; $('mRate').value = ''; $('mName').focus(); render();
  };

  /* ---- Edit name / rate / image directly in the table ---- */
  $('menuBox').onchange = e => {
    const t = e.target, d = t.dataset;
    if (d.n) { const m = menu.find(x => x.id == d.n); if (t.value.trim()) m.name = t.value.trim(); else t.value = m.name; save(); }   // edit name
    if (d.r) { const m = menu.find(x => x.id == d.r); m.rate = Math.max(0, parseFloat(t.value) || 0); save(); t.value = m.rate; }      // edit rate (fixed here only)
    if (d.img) pick(t.files[0], v => { menu.find(x => x.id == d.img).img = v; save(); render(); });                                     // change image
  };
  /* ---- Remove image / Delete dish ---- */
  $('menuBox').onclick = e => {
    const rm = e.target.closest('[data-rmimg]'), del = e.target.closest('[data-del]');
    if (rm) { menu.find(x => x.id == rm.dataset.rmimg).img = ''; save(); render(); }
    if (del) {
      if (!del.dataset.sure) { del.dataset.sure = 1; del.textContent = 'Sure?'; setTimeout(() => { del.textContent = 'Delete'; delete del.dataset.sure; }, 2500); return; }  // first click asks "Sure?"
      menu = menu.filter(x => x.id != del.dataset.del); save(); render();   // past bills keep their own copy of name and rate
    }
  };

  /* ---- Shop settings ---- */
  const s = SB.settings();
  $('sShop').value = s.shop; $('sAddr').value = s.addr; $('sPaper').value = s.paper; $('sUrl').value = s.sheetUrl;
  $('sSave').onclick = () => {
    if (SB.saveSettings({ shop: $('sShop').value.trim() || 'My Shop', addr: $('sAddr').value.trim(), paper: $('sPaper').value, sheetUrl: $('sUrl').value.trim() })) {
      $('sMsg').textContent = 'Saved.'; SB.sync(); setTimeout(() => location.reload(), 600);   // reload so the new shop name shows in the menu bar
    }
  };
  render();
}
