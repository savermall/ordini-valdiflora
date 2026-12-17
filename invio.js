/* "Invia all'azienda": anteprima e spedizione della copia commissione (Excel) a Nuova Valdiflora tramite lo script Google di Saverio.
   Il collegamento (indirizzo + codice) arriva con l'accesso cifrato; in mancanza si inserisce a mano una volta.
   SICUREZZA: lo script è lo stesso di Red Fox. Prima di spedire si chiede "info" con azienda=valdiflora e si controlla
   che lo script risponda proprio come Valdiflora (campo azienda): una versione vecchia ignorerebbe la richiesta e
   manderebbe l'ordine a Red Fox, quindi in quel caso NON si spedisce niente. */
(function(){
'use strict';
var AZIENDA='valdiflora';
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function base64(b){ var s=''; for(var i=0;i<b.length;i+=32768) s+=String.fromCharCode.apply(null,b.subarray(i,i+32768)); return btoa(s); }
var dlg,corpo,o,info;
function collegamento(){
  var dentro=window.VF_RIS&&window.VF_RIS.invio; if(dentro&&dentro.url) return dentro;
  try{ return JSON.parse(localStorage.getItem('valdiflora_invio')||'null'); }catch(e){ return null; }
}
function chiama(dati){
  var c=collegamento(); dati.codice=c.codice; dati.azienda=AZIENDA;
  return fetch(c.url,{method:'POST',body:JSON.stringify(dati)}).then(function(r){ return r.json(); });
}
function avviso(testo,errore){ var a=corpo.querySelector('.invio-stato'); if(a) a.innerHTML=testo?'<div class="avviso'+(errore?' err':'')+'">'+testo+'</div>':''; }

function modulo(messaggio){
  var c=collegamento()||{url:'',codice:''};
  corpo.innerHTML='<form class="invio" novalidate><p>Si fa una volta sola su questo dispositivo.</p>'+
    '<label>Indirizzo dello script (finisce con /exec)<input class="campo" name="url" autocomplete="off" value="'+esc(c.url)+'"></label>'+
    '<label>Codice di invio<input class="campo" name="codice" autocomplete="off" value="'+esc(c.codice)+'"></label>'+
    '<div class="invio-stato">'+(messaggio?'<div class="avviso err">'+esc(messaggio)+'</div>':'')+'</div>'+
    '<button class="btn primario" type="submit">Salva collegamento</button></form>';
  corpo.querySelector('form').addEventListener('submit',function(e){
    e.preventDefault();
    var url=this.url.value.trim(), codice=this.codice.value.trim();
    if(!/^https:\/\/script\.google\.com\/(a\/[^\/]+\/)?macros\/s\/[\w-]+\/exec$/.test(url)) return avviso('L’indirizzo deve iniziare con https://script.google.com/ e finire con /exec.',true);
    if(!codice) return avviso('Scrivi il codice di invio.',true);
    localStorage.setItem('valdiflora_invio',JSON.stringify({url:url,codice:codice}));
    anteprima();
  });
}

function anteprima(){
  info=null;
  corpo.innerHTML='<div class="invio"><p>Mi collego alla posta…</p></div>';
  chiama({azione:'info'}).then(function(r){
    if(!r||!r.ok) return modulo(r&&r.errore);
    if(r.azienda!==AZIENDA){
      corpo.innerHTML='<div class="invio"><div class="avviso err"><b>Non ho inviato niente.</b><br>Lo script di invio non è ancora aggiornato per Valdiflora: risponde con i destinatari di un’altra azienda. '+
        'Va installata la versione nuova dello script (si fa una volta sola) e poi si riprova. Nel frattempo puoi scaricare l’Excel e il PDF e mandarli a mano.</div>'+
        '<div class="invio-bottoni" style="margin-top:12px"><button class="btn chiaro" type="button" data-i="annulla">Chiudi</button></div></div>';
      return;
    }
    info=r;
    corpo.innerHTML='<div class="invio"><div class="invio-cliente"><b>'+esc(o.cliente)+'</b><br><span>'+esc(o.riassunto)+'</span></div>'+
      '<div class="invio-stato"></div>'+
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin:12px 0"><button class="btn primario" type="button" data-i="invia">Invia all’azienda</button><button class="btn chiaro" type="button" data-i="annulla">Annulla</button></div>'+
      '<details class="invio-email"><summary>Vedi l’email</summary><dl style="margin-top:10px">'+
      '<div><dt>A</dt><dd>'+r.destinatari.map(esc).join('<br>')+'</dd></div>'+
      '<div><dt><label for="invioOggetto">Oggetto</label></dt><dd><input class="campo" id="invioOggetto" value="'+esc(o.oggetto)+'"></dd></div>'+
      '<div><dt>Testo</dt><dd class="invio-testo">'+esc(r.testo)+'</dd></div>'+
      '<div><dt>Allegato</dt><dd><b>'+esc(o.nomeFile)+'</b></dd></div></dl>'+
      '<button class="btn chiaro" type="button" data-i="prova" style="margin-top:10px">Prova: solo a '+esc(r.prova)+'</button></details></div>';
  }).catch(function(){ modulo('Non riesco a collegarmi allo script: controlla la rete e il collegamento.'); });
}

function spedisci(prova){
  var ogg=(corpo.querySelector('#invioOggetto')||{}).value||o.oggetto;
  avviso('Preparo e invio…');
  corpo.querySelectorAll('button').forEach(function(b){ b.disabled=true; });
  o.excel().then(function(bytes){
    return chiama({azione:'invia',id:o.id,oggetto:ogg,nomeFile:o.nomeFile,excel:base64(bytes),prova:!!prova});
  }).then(function(r){
    corpo.querySelectorAll('button').forEach(function(b){ b.disabled=false; });
    if(!r||!r.ok) return avviso(esc((r&&r.errore)||'Invio non riuscito.'),true);
    if(prova) return avviso('Prova inviata a '+esc(info.prova)+'. Controlla la posta.');
    corpo.innerHTML='<div class="invio"><div class="avviso ok"><b>Ordine inviato</b> a '+info.destinatari.map(esc).join(', ')+(r.giaInviata?' (era già partito poco fa)':'')+'.</div>'+
      '<div style="margin-top:12px"><button class="btn primario" type="button" data-i="fine">Chiudi</button></div></div>';
    if(o.dopo) o.dopo();
  }).catch(function(e){
    corpo.querySelectorAll('button').forEach(function(b){ b.disabled=false; });
    avviso('Invio non riuscito: '+esc(e&&e.message||e)+'. Controlla la rete e riprova: se l’ordine è partito, lo script non lo manda due volte.',true);
  });
}

function apri(ordineInvio){
  o=ordineInvio; dlg=document.getElementById('dlgInvio'); corpo=document.getElementById('invioCorpo');
  if(!dlg.dataset.pronto){
    dlg.dataset.pronto='1';
    dlg.addEventListener('click',function(e){
      var b=e.target.closest('[data-i]'); if(!b) return; var a=b.dataset.i;
      if(a==='annulla'||a==='fine') dlg.close();
      else if(a==='invia') spedisci(false);
      else if(a==='prova') spedisci(true);
    });
  }
  dlg.showModal();
  if(!collegamento()) modulo(); else anteprima();
}
window.VFInvio={apri:apri};
})();
