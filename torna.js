/* Striscia "← Aziende" in cima a ogni pagina: riporta alla scelta dell'azienda (Green World di Mallamaci).
   Stesso file in ogni app. Con data-solo-sso="1" compare solo se si arriva dal portale (serve a H&R,
   dove gli agenti hanno le loro credenziali e non devono vedere il portale Mallamaci). */
(function () {
  var me = document.currentScript;
  if (me && me.dataset.soloSso) {
    var ok = false;
    try { ok = !!(sessionStorage.getItem('gw_sso') || localStorage.getItem('gw_sso')); } catch (e) {}
    if (!ok) return;
  }
  var URL_PORTALE = location.origin + '/portale-mallamaci/';
  var css = '.gw-torna{box-sizing:border-box;display:flex;align-items:center;gap:10px;width:100%;min-height:38px;padding:6px 14px;' +
    'background:#12271c;color:#fff;font:600 14px/1.2 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;text-decoration:none;' +
    'border-bottom:2px solid #f2b21c;position:relative;z-index:1000;-webkit-tap-highlight-color:transparent}' +
    '.gw-torna:hover{background:#1f6b45}' +
    '.gw-torna .gw-fr{font-size:18px;line-height:1}' +
    '.gw-torna i{font:italic 400 13px Georgia,serif;opacity:.8;margin-left:auto}' +
    '@media(max-width:520px){.gw-torna i{display:none}}' +
    '@media print{.gw-torna{display:none!important}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  var a = document.createElement('a');
  a.className = 'gw-torna'; a.href = URL_PORTALE; a.setAttribute('aria-label', "Torna alla scelta dell'azienda");
  a.innerHTML = '<span class="gw-fr" aria-hidden="true">←</span><span>Aziende</span><i>Green World di Mallamaci</i>';
  function metti() { document.body.insertBefore(a, document.body.firstChild); }
  if (document.body) metti(); else document.addEventListener('DOMContentLoaded', metti);
})();
