/* Accesso: i dati riservati (clienti, ordini precedenti, collegamento di invio) sono cifrati in riservato.js.
   Si aprono con la chiave che il portale Green World scrive dopo il login (gw_valdiflora),
   oppure scrivendo qui la password (stessa del portale). Poi parte l'app. */
(function(){
'use strict';
var AVVIA=document.currentScript.dataset.avvia, enc=new TextEncoder();
var CHIAVE_PORTALE='gw_valdiflora', CHIAVE_MIA='vf_accesso';
function da64(s){ return Uint8Array.from(atob(s),function(c){ return c.charCodeAt(0); }); }
function in64(b){ return btoa(String.fromCharCode.apply(null,new Uint8Array(b))); }
function apri(bit,r){
  return crypto.subtle.importKey('raw',bit,'AES-GCM',false,['decrypt'])
    .then(function(k){ return crypto.subtle.decrypt({name:'AES-GCM',iv:da64(r.iv)},k,da64(r.data)); })
    .then(function(t){ return JSON.parse(new TextDecoder().decode(t)); });
}
function deriva(password,r){
  return crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveBits'])
    .then(function(b){ return crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:da64(r.salt),iterations:150000},b,256); });
}
function leggi(nome){ try{ return JSON.parse(sessionStorage.getItem(nome)||localStorage.getItem(nome)||'null'); }catch(e){ return null; } }
function togli(){ [CHIAVE_PORTALE,CHIAVE_MIA].forEach(function(n){ try{ sessionStorage.removeItem(n); localStorage.removeItem(n); }catch(e){} }); }

function avvia(dati){
  window.VF_RIS=dati;
  document.body.classList.remove('bloccato');
  var s=document.createElement('script'); s.src=AVVIA; document.body.appendChild(s);
  document.addEventListener('click',function(e){
    if(!e.target.closest('#btnEsci')) return;
    togli(); location.href='index.html';
  });
}

function modulo(riservato,messaggio){
  var el=document.createElement('div'); el.className='accesso';
  el.innerHTML='<form novalidate><img src="img/logo.png" alt="Nuova Valdiflora"><h1>Ordini crisantemi</h1><p>Area riservata: inserisci la password.</p>'+
    '<label>Password<input name="password" type="password" class="campo" autocomplete="current-password" required></label>'+
    '<label class="spunta" style="display:flex;gap:8px;align-items:center;font-weight:500"><input name="resta" type="checkbox"> Resta collegato su questo dispositivo</label>'+
    '<p class="errore" role="alert">'+(messaggio||'')+'</p><button class="btn primario" style="width:100%">Entra</button></form>';
  document.body.appendChild(el);
  var f=el.querySelector('form'), err=el.querySelector('.errore'), b=f.querySelector('button');
  f.password.focus();
  f.addEventListener('submit',function(e){
    e.preventDefault(); err.textContent=''; b.disabled=true; b.textContent='Controllo…';
    if(!window.crypto||!crypto.subtle){ err.textContent='Per accedere serve un collegamento sicuro (https).'; b.disabled=false; b.textContent='Entra'; return; }
    deriva(f.password.value,riservato).then(function(bit){
      return apri(bit,riservato).then(function(d){ return {d:d,k:in64(bit)}; });
    }).then(function(r){
      (f.resta.checked?localStorage:sessionStorage).setItem(CHIAVE_MIA,JSON.stringify({k:r.k}));
      el.remove(); avvia(r.d);
    }).catch(function(){ err.textContent='Password non corretta.'; b.disabled=false; b.textContent='Entra'; });
  });
}

function carica(cache){
  return fetch('riservato.js',{cache:cache}).then(function(r){ if(!r.ok) throw new Error(r.status); return r.text(); })
    .then(function(t){ return JSON.parse(t.slice(t.indexOf('=')+1,t.lastIndexOf(';'))); });
}
/* dati cifrati sempre ricontrollati sul server (password cambiata); senza rete si usa la copia salvata */
carica('no-cache').catch(function(){ return carica('force-cache'); }).then(function(R){
  var s=leggi(CHIAVE_PORTALE)||leggi(CHIAVE_MIA);
  if(s&&s.k) apri(da64(s.k),R).then(avvia,function(){ togli(); modulo(R); }); else modulo(R);
}).catch(function(){ modulo({salt:'AAAAAAAAAAAAAAAAAAAAAA==',iv:'AAAAAAAAAAAAAAAA',data:''},'Non riesco a collegarmi: controlla la rete e ricarica la pagina.'); });
})();
