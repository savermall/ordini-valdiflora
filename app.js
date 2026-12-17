/* Ordini Nuova Valdiflora: catalogo crisantemi 2027 → ordine (settimana + quantità di talee) → Excel / PDF / invio. */
(function(){
'use strict';
var CAT=window.VF_CAT, RIS=window.VF_RIS||{clienti:[],precedenti:{},invio:null};
var D=window.VFDoc;
function $(s,r){ return (r||document).querySelector(s); }
function $$(s,r){ return Array.prototype.slice.call((r||document).querySelectorAll(s)); }
function esc(s){ return D.esc(s); }
function num(n){ return D.num(n); }
function norm(s){ return String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9 ]+/g,' ').replace(/\s+/g,' ').trim(); }

var K={ord:'valdiflora_ordine_v1',cli:'valdiflora_clienti_v1',inv:'valdiflora_inviati_v1',passo:'valdiflora_passo'};
function leggi(k,def){ try{ var v=JSON.parse(localStorage.getItem(k)); return v==null?def:v; }catch(e){ return def; } }
function scrivi(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} }

/* ---------- catalogo ---------- */
var perId={}, ixCat={}, nomeCat={}, gruppoCat={};
CAT.varieta.forEach(function(v,i){ perId[v.id]=v; ixCat[v.id]=i; v._q=norm(v.n+' '+v.col+' '+(v.d||'')); });
CAT.categorie.forEach(function(c){ nomeCat[c.id]=c.nome; gruppoCat[c.id]=c.gruppo; });
var COLORI={bianco:'#ffffff',giallo:'#f6d200',arancio:'#f28a1c',rosso:'#d0201b',rosa:'#ee86b6',viola:'#8e4aa8',verde:'#8cc63f',bronzo:'#9a5a2a',bicolore:'conic-gradient(#fff 0 50%,#d0201b 0 100%)',altro:'#bbb'};
var SFONDI={bianco:['#f4f4f0','#e3e3dc'],giallo:['#fff3b0','#f6d200'],arancio:['#ffd9b0','#f28a1c'],rosso:['#ffc9c6','#d0201b'],rosa:['#ffd6e8','#ee86b6'],viola:['#e5d0f0','#8e4aa8'],verde:['#e0f1c5','#8cc63f'],bronzo:['#e8cdb3','#9a5a2a'],bicolore:['#fff','#f0b0ac'],altro:['#eee','#ddd']};
var NOMI_COL={bianco:'Bianco',giallo:'Giallo',arancio:'Arancio',rosso:'Rosso',rosa:'Rosa',viola:'Viola / lilla',verde:'Verde',bronzo:'Bronzo',bicolore:'Bicolore',altro:'Altro'};

/* ---------- stato ---------- */
function nuovoOrdine(){ return {id:'o'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),cliente:null,sett:'',conf:'',pagamento:'',note:'',righe:{}}; }
var S={cat:'tutte',col:'',solo:false,q:'',passo:+localStorage.getItem(K.passo)||100,ord:leggi(K.ord,null)||nuovoOrdine()};
if(!S.ord.righe) S.ord=nuovoOrdine();
function salva(){ scrivi(K.ord,S.ord); }

/* ---------- settimane ---------- */
var ANNO=(function(){ var d=new Date(); return d.getMonth()>=6?d.getFullYear()+1:d.getFullYear(); })();
var MESI=['gen','feb','mar','apr','mag','giu','lug','ago','set','ott','nov','dic'];
function lunedi(anno,sett){ var j4=new Date(Date.UTC(anno,0,4)); var g=j4.getUTCDay()||7; var l=new Date(j4); l.setUTCDate(j4.getUTCDate()-g+1+(sett-1)*7); return l; }
function etSett(s){ var l=lunedi(ANNO,+s); return 'Sett. '+s+' · dal '+l.getUTCDate()+' '+MESI[l.getUTCMonth()]; }
function opzioniSett(sel,vuota){ var h=vuota?'<option value="">'+vuota+'</option>':''; for(var s=1;s<=52;s++) h+='<option value="'+s+'"'+(String(sel)===String(s)?' selected':'')+'>'+etSett(s)+'</option>'; return h; }

/* ---------- ordine: accesso alle righe ---------- */
function chiave(id,sett){ return id+'@'+sett; }
function qtaCorrente(id){ var r=S.ord.righe[chiave(id,S.ord.sett)]; return r?r.qta:0; }
function imposta(id,sett,qta){
  var k=chiave(id,sett);
  if(qta>0) S.ord.righe[k]={id:id,sett:+sett,qta:qta}; else delete S.ord.righe[k];
  salva();
}
function conteggi(){
  var n=0,v={}; Object.keys(S.ord.righe).forEach(function(k){ var r=S.ord.righe[k]; if(perId[r.id]){ n+=r.qta; v[r.id]=1; } });
  return {talee:n,varieta:Object.keys(v).length};
}
function inOrdine(id){ return Object.keys(S.ord.righe).some(function(k){ return S.ord.righe[k].id===id; }); }

var toastT;
function toast(t){ var e=$('#toast'); e.textContent=t; e.hidden=false; clearTimeout(toastT); toastT=setTimeout(function(){ e.hidden=true; },2600); }

/* ---------- clienti ---------- */
function clientiTutti(){
  var loc=leggi(K.cli,[]), per={};
  (RIS.clienti||[]).concat(loc).forEach(function(c){ per[c.id]=Object.assign({},per[c.id]||{},c); });
  return Object.keys(per).map(function(k){ return per[k]; }).sort(function(a,b){ return a.nome.localeCompare(b.nome,'it'); });
}
function idCliente(nome){ return 'c-'+norm(nome).replace(/ /g,'-').slice(0,40); }
function salvaCliente(c){ var l=leggi(K.cli,[]).filter(function(x){ return x.id!==c.id; }); l.push(c); scrivi(K.cli,l); }
function sceglieCliente(c){
  S.ord.cliente=c; if(c.pagamento&&!S.ord.pagamento) S.ord.pagamento=c.pagamento;
  salva(); aggiornaTestata(); $('#dlgCliente').close(); toast('Cliente: '+c.nome);
  if($('#dlgOrdine').open) apriOrdine();
}
function righeCliente(){
  var q=norm($('#cercaCliente').value), ul=$('#listaClienti'), cur=S.ord.cliente&&S.ord.cliente.id;
  var l=clientiTutti().filter(function(c){ return !q||norm(c.nome+' '+(c.loc||'')).indexOf(q)>=0; });
  ul.innerHTML=l.length?l.map(function(c){
    return '<li data-id="'+esc(c.id)+'" class="'+(c.id===cur?'on':'')+'"><div><b>'+esc(c.nome)+'</b><small>'+esc([c.loc,c.prov&&('('+c.prov+')'),c.codice&&('cod. '+c.codice)].filter(Boolean).join(' · ')||'dati da completare')+'</small></div><button type="button" class="mod" data-mod="'+esc(c.id)+'">Modifica</button></li>';
  }).join(''):'<li style="cursor:default">Nessun cliente con questo nome.</li>';
}
function apriFormCliente(c){
  var f=$('#formCliente'); f.reset(); f.dataset.id=c?c.id:'';
  $('#titoloCliente').textContent=c?'Modifica cliente':'Nuovo cliente';
  if(c) Object.keys(c).forEach(function(k){ if(f.elements[k]) f.elements[k].value=c[k]; });
  $('#dlgNuovo').showModal();
}

/* ---------- testata ---------- */
function aggiornaTestata(){
  var c=conteggi(), cl=S.ord.cliente;
  $('#nomeCliente').textContent=cl?cl.nome:'Scegli…';
  $('#btnCliente').classList.toggle('manca',!cl);
  $('#badge').textContent=c.varieta;
  $('#bTalee').textContent=num(c.talee); $('#bVarieta').textContent=c.varieta;
  $('#barraOrdine').hidden=!c.varieta;
  $('#settimana').value=S.ord.sett||'';
  $$('.passo button').forEach(function(b){ b.classList.toggle('on',+b.dataset.passo===S.passo); });
}

/* ---------- catalogo a video ---------- */
function ricerca(){
  var toks=norm(S.q).split(' ').filter(Boolean);
  return CAT.varieta.filter(function(v){
    if(S.cat!=='tutte'&&v.c!==S.cat) return false;
    if(S.col&&v.f!==S.col) return false;
    if(S.solo&&!inOrdine(v.id)) return false;
    for(var i=0;i<toks.length;i++) if(v._q.indexOf(toks[i])<0) return false;
    return true;
  });
}
function disegnaCategorie(){
  var tot=CAT.varieta.length;
  var h='<button class="cat'+(S.cat==='tutte'?' on':'')+'" data-cat="tutte">Tutte <span class="n">'+tot+'</span></button>';
  CAT.categorie.forEach(function(c){
    var n=CAT.varieta.filter(function(v){ return v.c===c.id; }).length;
    h+='<button class="cat'+(S.cat===c.id?' on':'')+'" data-cat="'+c.id+'" title="'+esc(c.nota)+' · catalogo pag. '+c.pag+'">'+esc(c.nome)+' <span class="gr">'+(c.gruppo==='vaso'?'vaso':'reciso')+'</span> <span class="n">'+n+'</span></button>';
  });
  $('#categorie').innerHTML=h;
}
function disegnaFiltri(){
  var presenti={}; CAT.varieta.forEach(function(v){ if(S.cat==='tutte'||v.c===S.cat) presenti[v.f]=(presenti[v.f]||0)+1; });
  var h=Object.keys(COLORI).filter(function(f){ return presenti[f]; }).map(function(f){
    return '<button class="fcol'+(S.col===f?' on':'')+'" data-col="'+f+'"><i style="background:'+COLORI[f]+'"></i>'+NOMI_COL[f]+'</button>';
  }).join('');
  h+='<span class="fsolo"><button class="chip-f'+(S.solo?' on':'')+'" data-solo="1">Solo nell’ordine</button></span>';
  $('#filtri').innerHTML=h;
}
function specifiche(v){
  var a=[];
  if(v.t) a.push(v.t); if(v.g) a.push(String(v.g).replace('-',' ')); if(v.po) a.push(v.c==='vaso-grande'?'port. '+v.po:v.po);
  if(v.fi) a.push('fior. '+v.fi); if(v.ci) a.push('ult. cim. '+v.ci);
  if(v.re) a.push('reaz. '+String(v.re).replace('.',',')+' sett.'); if(v.pi) a.push('piant. '+v.pi);
  if(v.ru===1) a.push('res. ruggine'); if(v.al===1) a.push('ALAR');
  return a;
}
function scheda(v){
  var q=qtaCorrente(v.id), dentro=inOrdine(v.id), sf=SFONDI[v.f]||SFONDI.altro;
  var foto=v.img?'<img src="foto/'+v.img+'" alt="'+esc(v.n)+'" loading="lazy" decoding="async">':
    '<div class="senza" style="--sf1:'+sf[0]+';--sf2:'+sf[1]+'"><div><b>'+esc(v.n.charAt(0))+'</b>foto sul catalogo<br>pag. '+v.pg+'</div></div>';
  return '<article class="var'+(dentro?' dentro':'')+'" data-id="'+v.id+'">'+
    '<div class="v-foto">'+foto+(v.p?'<span class="v-pat" title="Varietà protetta da brevetto">P</span>':'')+'<span class="v-pg">cat. p.'+v.pg+'</span></div>'+
    '<div class="v-corpo"><div class="v-nome">'+esc(D.titolo(v.n))+'</div>'+
    '<div class="v-col"><i style="background:'+(COLORI[v.f]||'#bbb')+'"></i>'+esc(v.col||NOMI_COL[v.f])+'</div>'+
    '<div class="v-dati">'+specifiche(v).map(function(t){ return '<span>'+esc(t)+'</span>'; }).join('')+'</div>'+
    (v.d?'<div class="v-desc">'+esc(v.d)+'</div>':'')+'</div>'+
    '<div class="v-ctrl"><div class="qta"><button type="button" data-az="meno" aria-label="Meno">−</button>'+
    '<input type="number" inputmode="numeric" min="0" step="1" value="'+(q||'')+'" placeholder="0" aria-label="Quantità di talee per '+esc(v.n)+'" data-qta="1">'+
    '<button type="button" data-az="piu" aria-label="Più">+</button></div>'+
    '<div class="v-sett">'+(dentro?altreSett(v.id):'talee · '+(S.ord.sett?etSett(S.ord.sett):'scegli la settimana'))+'</div></div></article>';
}
function altreSett(id){
  var s=Object.keys(S.ord.righe).map(function(k){ return S.ord.righe[k]; }).filter(function(r){ return r.id===id; }).sort(function(a,b){ return a.sett-b.sett; });
  return 'in ordine: '+s.map(function(r){ return num(r.qta)+' · sett. '+r.sett; }).join(' | ');
}
function disegna(){
  var l=ricerca(), cat=CAT.categorie.filter(function(c){ return c.id===S.cat; })[0];
  $('#titoloSez').innerHTML='<h2>'+(cat?esc(cat.nome):'Tutto il catalogo')+'</h2><span>'+l.length+' varietà'+(cat?' · '+esc(cat.nota)+' · catalogo pag. '+cat.pag:' · catalogo 2027')+'</span>';
  $('#griglia').innerHTML=l.map(scheda).join('');
  $('#vuoto').hidden=l.length>0;
  disegnaCategorie(); disegnaFiltri();
}
function aggiornaScheda(id){
  var el=$('.var[data-id="'+id+'"]'); if(!el) return;
  var q=qtaCorrente(id), dentro=inOrdine(id), inp=$('[data-qta]',el);
  if(document.activeElement!==inp) inp.value=q||'';
  el.classList.toggle('dentro',dentro);
  $('.v-sett',el).textContent=dentro?altreSett(id):'talee · '+(S.ord.sett?etSett(S.ord.sett):'scegli la settimana');
  if(dentro) $('.v-sett',el).textContent=altreSett(id);
}
function serveSett(){
  if(S.ord.sett) return false;
  var s=$('#settimana'); toast('Scegli prima la settimana di consegna'); s.focus(); s.parentNode.animate([{transform:'scale(1)'},{transform:'scale(1.07)'},{transform:'scale(1)'}],{duration:350});
  return true;
}
function cambia(id,qta){
  if(serveSett()){ aggiornaScheda(id); return; }
  imposta(id,S.ord.sett,Math.max(0,Math.round(qta)||0)); aggiornaScheda(id); aggiornaTestata();
  if(S.solo) disegna();
}

/* ---------- finestra ordine ---------- */
function gruppi(){ return D.righe(S.ord,perId,ixCat); }
function riassunto(R){ return R.tutte.length+' varietà · '+num(R.talee)+' talee · '+D.testoSett(R); }
function apriOrdine(){
  var R=gruppi(), o=S.ord, c=o.cliente||{};
  var h='<div class="ord-intest">'+
    '<label>Cliente<div style="display:flex;gap:8px"><input class="campo" value="'+esc(c.nome||'')+'" placeholder="Nessun cliente scelto" readonly style="flex:1"><button type="button" class="btn chiaro" id="ordCambiaCli">'+(c.nome?'Cambia':'Scegli')+'</button></div></label>'+
    '<label>Confezione<select class="campo" id="ordConf"><option value="">— da definire —</option><option value="radicato"'+(o.conf==='radicato'?' selected':'')+'>Radicato</option><option value="alveolato"'+(o.conf==='alveolato'?' selected':'')+'>Alveolato</option></select></label>'+
    '<label>Pagamento<input class="campo" id="ordPag" list="elPag" value="'+esc(o.pagamento||'')+'" placeholder="es. Contrassegno"><datalist id="elPag"><option value="Contrassegno"><option value="Bonifico 60 gg d.f."><option value="R.D. 60 gg d.f."><option value="Ricevuta bancaria al "></datalist></label>'+
    '<label>Note<input class="campo" id="ordNote" value="'+esc(o.note||'')+'" placeholder="Note per l’azienda"></label></div>';
  var prec=precedentiCliente();
  if(prec.length) h+='<details class="prec"><summary>Ordini precedenti di questo cliente ('+prec.length+')</summary><ul>'+prec.map(function(p,i){
    return '<li><span><b>'+esc(p.titolo)+'</b><br><small>'+p.n+' varietà · '+num(p.talee)+' talee</small></span><button type="button" class="btn chiaro" data-ripeti="'+i+'">Ripeti</button></li>'; }).join('')+'</ul></details>';
  function blocco(tit,l,tot){
    if(!l.length) return '';
    return '<div class="ord-blocco"><h3><span>'+tit+'</span><span>'+num(tot)+' talee</span></h3>'+l.map(function(r){
      return '<div class="ord-riga" data-k="'+esc(r.id+'@'+r.sett)+'"><div class="nome">'+esc(r.nome)+'<small>'+esc(nomeCat[r.cat]||'')+'</small></div>'+
        '<input type="number" inputmode="numeric" min="0" value="'+r.qta+'" data-rq="1" aria-label="Quantità">'+
        '<select class="riga-sett" data-rs="1" aria-label="Settimana">'+opzioniSett(r.sett)+'</select>'+
        '<button type="button" class="tolgo" data-tolgo="1" aria-label="Togli">×</button></div>'; }).join('')+'</div>';
  }
  if(!R.tutte.length) h+='<p class="ord-vuoto">L’ordine è vuoto. Scegli le varietà dal catalogo.</p>';
  else h+=blocco('VASO',R.vaso,R.vasoTalee)+blocco('RECISO',R.reciso,R.recisoTalee)+
    '<div class="ord-tot"><div><small>Totale</small><br><b>'+num(R.talee)+' talee</b> · '+R.tutte.length+' varietà · '+esc(D.testoSett(R))+'</div></div>';
  h+='<div id="ordStato"></div><div class="ord-azioni">'+
    '<button class="btn primario" type="button" id="ordInvia"'+(R.tutte.length?'':' disabled')+'>Invia all’azienda</button>'+
    '<button class="btn chiaro" type="button" id="ordExcel"'+(R.tutte.length?'':' disabled')+'>Excel</button>'+
    '<button class="btn chiaro" type="button" id="ordPdf"'+(R.tutte.length?'':' disabled')+'>PDF</button>'+
    '<button class="btn chiaro" type="button" id="ordStampa"'+(R.tutte.length?'':' disabled')+'>Stampa</button>'+
    '<button class="btn chiaro" type="button" id="ordSvuota" style="margin-left:auto"'+(R.tutte.length?'':' disabled')+'>Svuota</button></div>';
  $('#ordineCorpo').innerHTML=h;
  if(!$('#dlgOrdine').open) $('#dlgOrdine').showModal();
}
function stato(t,tipo){ var e=$('#ordStato'); if(e) e.innerHTML=t?'<div class="avviso '+(tipo||'')+'">'+t+'</div>':''; }

function precedentiCliente(){
  var c=S.ord.cliente; if(!c) return [];
  var l=[];
  (RIS.precedenti&&RIS.precedenti[c.id]||[]).forEach(function(p){
    l.push({titolo:p.titolo||('Ordine del '+p.data),righe:p.righe.map(function(r){ return {id:r.id,n:r.n,qta:r.q,sett:r.s}; }),conf:p.conf,fonte:p.fonte});
  });
  leggi(K.inv,[]).filter(function(x){ return x.clienteId===c.id; }).forEach(function(x){
    l.push({titolo:'Inviato il '+x.data+' · '+x.nomeFile,righe:x.righe,conf:x.conf,fonte:'inviato'});
  });
  l.forEach(function(p){ p.n=p.righe.length; p.talee=p.righe.reduce(function(s,r){ return s+(r.qta||0); },0); });
  return l;
}
function ripeti(i){
  var p=precedentiCliente()[i]; if(!p) return;
  var mancanti=[], n=0;
  p.righe.forEach(function(r){
    var v=r.id&&perId[r.id]; if(!v){ mancanti.push(r.n||r.id); return; }
    imposta(v.id,r.sett||S.ord.sett||'',r.qta); n++;
  });
  if(!S.ord.sett&&p.righe[0]&&p.righe[0].sett){ S.ord.sett=String(p.righe[0].sett); salva(); }
  if(p.conf&&!S.ord.conf){ S.ord.conf=p.conf; salva(); }
  aggiornaTestata(); disegna(); apriOrdine();
  stato('Caricate '+n+' varietà.'+(mancanti.length?' Non trovate nel catalogo 2027 (saltate): <b>'+esc(mancanti.join(', '))+'</b>.':''),mancanti.length?'':'ok');
}

/* ---------- documenti ---------- */
var CDN='https://cdn.jsdelivr.net/npm/', scripts={}, logoBytes=null, logoUrl=null;
function carica(url){
  if(!scripts[url]) scripts[url]=new Promise(function(ok,no){
    var s=document.createElement('script'); s.src=CDN+url; s.onload=ok; s.onerror=function(){ delete scripts[url]; s.remove(); no(new Error(url)); }; document.head.appendChild(s);
  });
  return scripts[url];
}
function leggiLogo(){
  if(logoBytes) return Promise.resolve();
  return fetch('img/modulo-logo.png').then(function(r){ return r.arrayBuffer(); }).then(function(b){
    logoBytes=new Uint8Array(b); var s=''; for(var i=0;i<logoBytes.length;i+=32768) s+=String.fromCharCode.apply(null,logoBytes.subarray(i,i+32768)); logoUrl='data:image/png;base64,'+btoa(s);
  }).catch(function(){});
}
function creaExcel(){ return Promise.all([carica('jszip@3.10.1/dist/jszip.min.js'),leggiLogo()]).then(function(){ return D.creaExcel(window.JSZip,S.ord,gruppi(),logoBytes); }); }
function creaPdf(){
  return Promise.all([carica('jspdf@2.5.1/dist/jspdf.umd.min.js').then(function(){ return carica('jspdf-autotable@3.8.2/dist/jspdf.plugin.autotable.min.js'); }),leggiLogo()])
    .then(function(){ return D.creaPdf(window.jspdf,S.ord,gruppi(),logoUrl); });
}
function scarica(blob,nome){
  var a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=nome; document.body.appendChild(a); a.click();
  setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); },1500);
}
function conControllo(){
  var R=gruppi();
  if(!R.tutte.length){ stato('L’ordine è vuoto.','err'); return null; }
  return R;
}
function nomeDoc(ext){ return D.nomeFile(S.ord,ext); }

/* ---------- eventi ---------- */
function collega(){
  $('#categorie').addEventListener('click',function(e){ var b=e.target.closest('[data-cat]'); if(!b) return; S.cat=b.dataset.cat; S.col=''; disegna(); window.scrollTo({top:0,behavior:'smooth'}); });
  $('#filtri').addEventListener('click',function(e){
    var c=e.target.closest('[data-col]'), s=e.target.closest('[data-solo]');
    if(c){ S.col=S.col===c.dataset.col?'':c.dataset.col; disegna(); } else if(s){ S.solo=!S.solo; disegna(); }
  });
  var t; $('#cerca').addEventListener('input',function(){ clearTimeout(t); var v=this.value; t=setTimeout(function(){ S.q=v; disegna(); },180); });
  $('#settimana').addEventListener('change',function(){ S.ord.sett=this.value; salva(); disegna(); aggiornaTestata(); });
  $$('.passo button').forEach(function(b){ b.addEventListener('click',function(){ S.passo=+b.dataset.passo; localStorage.setItem(K.passo,S.passo); aggiornaTestata(); }); });
  $('#griglia').addEventListener('click',function(e){
    var b=e.target.closest('[data-az]'); if(!b) return; var id=b.closest('.var').dataset.id, q=qtaCorrente(id);
    cambia(id,b.dataset.az==='piu'?q+S.passo:q-S.passo);
  });
  $('#griglia').addEventListener('change',function(e){ if(e.target.matches('[data-qta]')) cambia(e.target.closest('.var').dataset.id,+e.target.value); });
  $('#griglia').addEventListener('keydown',function(e){ if(e.key==='Enter'&&e.target.matches('[data-qta]')) e.target.blur(); });
  /* cliente */
  $('#btnCliente').addEventListener('click',function(){ $('#cercaCliente').value=''; righeCliente(); $('#dlgCliente').showModal(); });
  $('#cercaCliente').addEventListener('input',righeCliente);
  $('#listaClienti').addEventListener('click',function(e){
    var m=e.target.closest('[data-mod]'); if(m){ e.stopPropagation(); var c=clientiTutti().filter(function(x){ return x.id===m.dataset.mod; })[0]; $('#dlgCliente').close(); apriFormCliente(c); return; }
    var li=e.target.closest('li[data-id]'); if(!li) return;
    sceglieCliente(clientiTutti().filter(function(x){ return x.id===li.dataset.id; })[0]);
  });
  $('#btnNuovoCliente').addEventListener('click',function(){ $('#dlgCliente').close(); apriFormCliente(null); });
  $('#formCliente').addEventListener('submit',function(e){
    e.preventDefault(); var f=e.target, c={};
    $$('input',f).forEach(function(i){ c[i.name]=i.value.trim(); });
    c.id=f.dataset.id||idCliente(c.nome); salvaCliente(c); $('#dlgNuovo').close(); sceglieCliente(c);
  });
  document.addEventListener('click',function(e){ var x=e.target.closest('[data-chiudi]'); if(x){ var d=x.closest('dialog'); if(d) d.close(); } });
  /* ordine */
  $('#btnOrdine').addEventListener('click',apriOrdine); $('#btnApriOrdine').addEventListener('click',apriOrdine);
  var oc=$('#ordineCorpo');
  oc.addEventListener('click',function(e){
    var t=e.target;
    if(t.id==='ordCambiaCli'){ $('#cercaCliente').value=''; righeCliente(); $('#dlgCliente').showModal(); }
    else if(t.closest('[data-tolgo]')){ var k=t.closest('.ord-riga').dataset.k.split('@'); imposta(k[0],k[1],0); aggiornaScheda(k[0]); aggiornaTestata(); apriOrdine(); }
    else if(t.closest('[data-ripeti]')) ripeti(+t.closest('[data-ripeti]').dataset.ripeti);
    else if(t.id==='ordSvuota'){ if(confirm('Svuoto tutto l’ordine?')){ S.ord.righe={}; salva(); disegna(); aggiornaTestata(); apriOrdine(); } }
    else if(t.id==='ordExcel'){ if(!conControllo()) return; stato('Preparo l’Excel…'); creaExcel().then(function(b){ scarica(new Blob([b],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),nomeDoc('xlsx')); stato('Excel scaricato: <b>'+esc(nomeDoc('xlsx'))+'</b>','ok'); }).catch(function(){ stato('Non riesco a creare l’Excel (serve la rete per caricare il programma). Riprova.','err'); }); }
    else if(t.id==='ordPdf'){ if(!conControllo()) return; stato('Preparo il PDF…'); creaPdf().then(function(b){ scarica(b,nomeDoc('pdf')); stato('PDF scaricato: <b>'+esc(nomeDoc('pdf'))+'</b>','ok'); }).catch(function(){ stato('Non riesco a creare il PDF (serve la rete per caricare il programma). Riprova.','err'); }); }
    else if(t.id==='ordStampa'){ var R=conControllo(); if(!R) return; var p=$('#stampa'); if(!p){ p=document.createElement('div'); p.id='stampa'; document.body.appendChild(p); } p.innerHTML=D.htmlStampa(S.ord,R); window.print(); }
    else if(t.id==='ordInvia') invia();
  });
  oc.addEventListener('change',function(e){
    var t=e.target;
    if(t.id==='ordConf'){ S.ord.conf=t.value; salva(); }
    else if(t.id==='ordPag'){ S.ord.pagamento=t.value; salva(); }
    else if(t.id==='ordNote'){ S.ord.note=t.value; salva(); }
    else if(t.matches('[data-rq]')){ var k=t.closest('.ord-riga').dataset.k.split('@'); imposta(k[0],k[1],Math.max(0,Math.round(+t.value)||0)); aggiornaScheda(k[0]); aggiornaTestata(); apriOrdine(); }
    else if(t.matches('[data-rs]')){
      var kk=t.closest('.ord-riga').dataset.k.split('@'), r=S.ord.righe[kk[0]+'@'+kk[1]]; if(!r) return;
      var altra=S.ord.righe[kk[0]+'@'+t.value]; imposta(kk[0],kk[1],0); imposta(kk[0],t.value,r.qta+(altra?altra.qta:0));
      aggiornaScheda(kk[0]); aggiornaTestata(); apriOrdine();
    }
  });
}

function invia(){
  var R=conControllo(); if(!R) return;
  if(!S.ord.cliente){ stato('Scegli prima il cliente.','err'); return; }
  if(!S.ord.conf&&!confirm('La confezione (radicato / alveolato) non è indicata. Invio lo stesso?')) return;
  var o={id:S.ord.id,cliente:S.ord.cliente.nome,riassunto:riassunto(R),
    oggetto:'Copia commissione '+D.nomeBreve(S.ord.cliente.nome)+' – '+D.testoSett(R)+' – '+num(R.talee)+' talee',
    nomeFile:nomeDoc('xlsx'),excel:creaExcel,
    dopo:function(){
      var l=leggi(K.inv,[]); l.unshift({data:D.dataIt().replace(/-/g,'/'),clienteId:S.ord.cliente.id,cliente:S.ord.cliente.nome,nomeFile:nomeDoc('xlsx'),conf:S.ord.conf,
        righe:R.tutte.map(function(r){ return {id:r.id,n:r.nome,qta:r.qta,sett:r.sett}; })}); scrivi(K.inv,l.slice(0,60));
      S.ord=nuovoOrdine(); salva(); disegna(); aggiornaTestata(); $('#dlgOrdine').close(); toast('Ordine inviato ✔');
    }};
  window.VFInvio.apri(o);
}

function avvio(){
  $('#testata').hidden=false; $('#corpo').hidden=false;
  $('#settimana').innerHTML=opzioniSett(S.ord.sett,'Scegli…');
  collega(); aggiornaTestata(); disegna();
  window.VFApp={S:S,perId:perId,cambia:cambia,apriOrdine:apriOrdine,gruppi:gruppi,ANNO:ANNO};
}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',avvio); else avvio();
})();
