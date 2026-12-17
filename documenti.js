/* Copia commissione Nuova Valdiflora: Excel (stesso schema del loro modulo: VASO a sinistra, RECISO a destra),
   PDF e stampa. Funziona nel browser e in Node (per le prove). */
(function(radice){
'use strict';

var VASO=['vaso-grande','vaso-medio','precoci'];
function gruppoDi(cat){ return VASO.indexOf(cat)>=0?'vaso':'reciso'; }
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function titolo(n){ return String(n||'').toLowerCase().replace(/(^|[\s\-\.'’])([a-zà-ÿ])/g,function(m,a,b){ return a+b.toUpperCase(); }); }
function num(n){ return (n||0).toLocaleString('it-IT'); }
function dataIt(d){ d=d||new Date(); return ('0'+d.getDate()).slice(-2)+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+d.getFullYear(); }

/* regola di Saverio per i file d'ordine: "<nome breve cliente> gg-mm-aaaa" */
function nomeBreve(nome){
  var n=String(nome||'')
    .replace(/\b(Az\.?\s?Agr(icola)?|Soc\.?\s?(Semp\.?\s?)?Agr(icola)?|Soc\.?\s?Coop\.?\s?Agr(icola)?|S\.?r\.?l|s\.a\.s|s\.s|Unipersonale|di|DI)(\.|(?![A-Za-zÀ-ÿ]))/g,' ')
    .replace(/[\\\/:*?"<>|]/g,' ').replace(/\s+/g,' ').trim();
  var p=n.split(' ').filter(Boolean);
  return titolo(p.slice(0,3).join(' ')) || 'Ordine';
}
function nomeFile(ord,ext,d){ return nomeBreve(ord.cliente&&ord.cliente.nome)+' '+dataIt(d)+'.'+ext; }

/* righe ordinate: per gruppo, settimana, ordine di catalogo */
function righe(ord,perId,ordineCat){
  var out=[];
  Object.keys(ord.righe||{}).forEach(function(k){
    var r=ord.righe[k], v=perId[r.id]; if(!v||!(r.qta>0)) return;
    out.push({id:v.id,nome:titolo(v.n),cat:v.c,gruppo:gruppoDi(v.c),sett:String(r.sett),qta:r.qta,p:!!v.p,ix:ordineCat[v.id]||0});
  });
  out.sort(function(a,b){ return (+a.sett)-(+b.sett) || a.ix-b.ix; });
  return {vaso:out.filter(function(r){ return r.gruppo==='vaso'; }), reciso:out.filter(function(r){ return r.gruppo==='reciso'; }), tutte:out,
    talee:out.reduce(function(s,r){ return s+r.qta; },0),
    vasoTalee:out.filter(function(r){ return r.gruppo==='vaso'; }).reduce(function(s,r){ return s+r.qta; },0),
    recisoTalee:out.filter(function(r){ return r.gruppo==='reciso'; }).reduce(function(s,r){ return s+r.qta; },0)};
}
function settimane(R){ var s={}; R.tutte.forEach(function(r){ s[r.sett]=1; }); return Object.keys(s).sort(function(a,b){ return a-b; }); }
function testoSett(R){ var s=settimane(R); return s.length?(s.length===1?'Sett. ':'Sett. ')+s.join(', '):''; }
function testoConf(c){ return (c==='radicato'?'☒':'☐')+' Radicato     '+(c==='alveolato'?'☒':'☐')+' Alveolato'; }

/* ---------------------------------- EXCEL ---------------------------------- */
function xml(s){ return String(s==null?'':s).replace(/[&<>]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;'}[c]; }).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,''); }
function lett(i){ return String.fromCharCode(64+i); }
var STILI='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+
'<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'+
'<fonts count="6">'+
 '<font><sz val="11"/><name val="Calibri"/></font>'+                                           /*0 normale*/
 '<font><b/><sz val="10"/><color rgb="FF3A4A40"/><name val="Calibri"/></font>'+               /*1 etichetta*/
 '<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>'+               /*2 testata tabella*/
 '<font><b/><sz val="13"/><color rgb="FF064B29"/><name val="Calibri"/></font>'+               /*3 titolo*/
 '<font><i/><sz val="9"/><color rgb="FF667068"/><name val="Calibri"/></font>'+                /*4 nota*/
 '<font><b/><sz val="11"/><name val="Calibri"/></font>'+                                      /*5 grassetto*/
'</fonts>'+
'<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>'+
 '<fill><patternFill patternType="solid"><fgColor rgb="FFE4F3EA"/><bgColor indexed="64"/></patternFill></fill>'+
 '<fill><patternFill patternType="solid"><fgColor rgb="FF0B6B3A"/><bgColor indexed="64"/></patternFill></fill></fills>'+
'<borders count="3"><border><left/><right/><top/><bottom/><diagonal/></border>'+
 '<border><left style="thin"><color rgb="FF8A948C"/></left><right style="thin"><color rgb="FF8A948C"/></right><top style="thin"><color rgb="FF8A948C"/></top><bottom style="thin"><color rgb="FF8A948C"/></bottom><diagonal/></border>'+
 '<border><left/><right/><top/><bottom style="thin"><color rgb="FF8A948C"/></bottom><diagonal/></border></borders>'+
'<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'+
'<cellXfs count="11">'+
 '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'+                                                                                                  /*0*/
 '<xf numFmtId="0" fontId="0" fillId="0" borderId="2" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf>'+                         /*1 campo con riga sotto*/
 '<xf numFmtId="0" fontId="2" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>'+  /*2 testata*/
 '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf>'+                         /*3 cella testo*/
 '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>'+       /*4 cella centrata*/
 '<xf numFmtId="3" fontId="5" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>'+ /*5 quantità*/
 '<xf numFmtId="0" fontId="3" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>'+   /*6 titolo*/
 '<xf numFmtId="0" fontId="5" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>'+   /*7 gruppo*/
 '<xf numFmtId="0" fontId="4" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>'+                /*8 nota*/
 '<xf numFmtId="0" fontId="0" fillId="0" borderId="2" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>'+                /*9 campo a capo*/
 '<xf numFmtId="3" fontId="5" fillId="2" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>'+ /*10 totale*/
'</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';

/* campo "Etichetta: valore" con l'etichetta in grassetto */
function campo(ref,etichetta,valore,stile){
  return '<c r="'+ref+'" s="'+(stile||1)+'" t="inlineStr"><is><r><rPr><b/><sz val="10"/><color rgb="FF3A4A40"/><rFont val="Calibri"/></rPr><t xml:space="preserve">'+xml(etichetta)+' </t></r>'+
    '<r><rPr><sz val="11"/><rFont val="Calibri"/></rPr><t xml:space="preserve">'+xml(valore||'')+'</t></r></is></c>';
}
function testo(ref,t,s){ return '<c r="'+ref+'" s="'+s+'" t="inlineStr"><is><t xml:space="preserve">'+xml(t)+'</t></is></c>'; }
function numero(ref,n,s){ return '<c r="'+ref+'" s="'+s+'"><v>'+n+'</v></c>'; }
function vuota(ref,s){ return '<c r="'+ref+'" s="'+s+'"/>'; }

function foglioXml(ord,R,pag,tot,drawingRid){
  var C=ord.cliente||{}, righe={}, merge=[], ALTE={};
  function poni(r,col,x){ (righe[r]=righe[r]||{})[col]=x; }
  function unisci(r,c1,c2,x,stile){ poni(r,c1,x); for(var c=c1+1;c<=c2;c++) poni(r,c,vuota(lett(c)+r,stile||1)); merge.push(lett(c1)+r+':'+lett(c2)+r); }
  var loc=[C.cap,C.loc,C.prov&&('('+C.prov+')')].filter(Boolean).join(' ');
  var P=function(c,r){ return lett(c)+r; };
  /* intestazione */
  unisci(1,4,5,campo('D1','N° ordine:','')); unisci(1,6,7,campo('F1','Cod. cliente:',C.codice)); unisci(1,8,9,campo('H1','Cod. zona:',''));
  unisci(2,4,9,campo('D2','Azienda:',C.nome));
  unisci(3,4,9,campo('D3','Via:',C.via));
  unisci(4,4,5,campo('D4','CAP:',C.cap)); unisci(4,6,9,campo('F4','Località:',[C.loc,C.prov&&('('+C.prov+')')].filter(Boolean).join(' ')));
  unisci(5,4,5,campo('D5','Tel.:',C.tel)); unisci(5,6,9,campo('F5','E-mail:',C.email));
  unisci(6,4,5,campo('D6','P. IVA:',C.piva)); unisci(6,6,9,campo('F6','Cod. fisc.:',C.cf));
  unisci(7,4,9,campo('D7','Destinazione:',C.destinazione));
  unisci(8,4,9,campo('D8','Confezione:',testoConf(ord.conf)));
  unisci(9,1,3,campo('A9','Consegna:',testoSett(R))); unisci(9,4,9,campo('D9','Banca / IBAN:',C.banca));
  unisci(10,1,3,campo('A10','N° talee:',num(R.talee))); unisci(10,4,9,campo('D10','Codice univoco:',C.univoco));
  unisci(11,1,9,campo('A11','Pagamento:',ord.pagamento||C.pagamento||''));
  unisci(12,1,9,campo('A12','Note:',ord.note||''));
  ALTE[12]=ord.note&&ord.note.length>110?30:null;
  /* tabella */
  unisci(14,1,9,testo('A14','VARIETÀ DI CRISANTEMO'+(tot>1?'   ·   pagina '+pag+' di '+tot:''),6),6);
  unisci(15,1,3,testo('A15','VASO',7),7); unisci(15,4,6,testo('D15',(R.vasoPag.length>28?'VASO (segue)':''),7),7); unisci(15,7,9,testo('G15','RECISO',7),7);
  [1,4,7].forEach(function(c){ poni(16,c,testo(P(c,16),'Sett.',2)); poni(16,c+1,testo(P(c+1,16),'Varietà',2)); poni(16,c+2,testo(P(c+2,16),'Q.tà',2)); });
  var FINE=16+28;
  for(var k=0;k<28;k++){
    var r=17+k;
    [[1,R.vasoPag[k]],[4,R.vasoPag[28+k]],[7,R.recisoPag[k]]].forEach(function(g){
      var c=g[0], x=g[1];
      poni(r,c,x?testo(P(c,r),x.sett,4):vuota(P(c,r),4));
      poni(r,c+1,x?testo(P(c+1,r),x.nome+(x.p?'  (P)':''),3):vuota(P(c+1,r),3));
      poni(r,c+2,x?numero(P(c+2,r),x.qta,5):vuota(P(c+2,r),5));
    });
  }
  var rt=FINE+1;
  unisci(rt,1,2,testo('A'+rt,'Totale vaso',7),7); poni(rt,3,numero('C'+rt,R.vasoTalee,10));
  unisci(rt,4,5,testo('D'+rt,'TOTALE ORDINE',7),7); poni(rt,6,numero('F'+rt,R.talee,10));
  unisci(rt,7,8,testo('G'+rt,'Totale reciso',7),7); poni(rt,9,numero('I'+rt,R.recisoTalee,10));
  unisci(rt+2,1,9,testo('A'+(rt+2),'P = varietà protetta.   Ordine compilato dal portale Green World di Mallamaci il '+dataIt()+'.   Data ____________________      Firma del cliente ____________________________',8),8);
  /* serializza */
  var rows=Object.keys(righe).map(Number).sort(function(a,b){ return a-b; }).map(function(r){
    var cs=Object.keys(righe[r]).map(Number).sort(function(a,b){ return a-b; }).map(function(c){ return righe[r][c]; }).join('');
    var h=ALTE[r]||(r>=17&&r<=FINE?19:(r<=13?19:20));
    return '<row r="'+r+'" ht="'+h+'" customHeight="1">'+cs+'</row>';
  }).join('');
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'+
    '<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:I'+(rt+2)+'"/>'+
    '<sheetViews><sheetView workbookViewId="0" showGridLines="0"'+(pag===1?' tabSelected="1"':'')+'/></sheetViews><sheetFormatPr defaultRowHeight="18"/>'+
    '<cols><col min="1" max="1" width="7" customWidth="1"/><col min="2" max="2" width="27" customWidth="1"/><col min="3" max="3" width="9" customWidth="1"/>'+
    '<col min="4" max="4" width="7" customWidth="1"/><col min="5" max="5" width="27" customWidth="1"/><col min="6" max="6" width="9" customWidth="1"/>'+
    '<col min="7" max="7" width="7" customWidth="1"/><col min="8" max="8" width="27" customWidth="1"/><col min="9" max="9" width="9" customWidth="1"/></cols>'+
    '<sheetData>'+rows+'</sheetData><mergeCells count="'+merge.length+'">'+merge.map(function(m){ return '<mergeCell ref="'+m+'"/>'; }).join('')+'</mergeCells>'+
    '<pageMargins left="0.4" right="0.4" top="0.4" bottom="0.4" header="0.2" footer="0.2"/>'+
    '<pageSetup paperSize="9" orientation="portrait" fitToWidth="1" fitToHeight="1"/>'+
    (drawingRid?'<drawing r:id="'+drawingRid+'"/>':'')+'</worksheet>';
}
var DRAWING='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+
'<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'+
'<xdr:oneCellAnchor><xdr:from><xdr:col>0</xdr:col><xdr:colOff>60000</xdr:colOff><xdr:row>0</xdr:row><xdr:rowOff>60000</xdr:rowOff></xdr:from><xdr:ext cx="2500000" cy="1905700"/>'+
'<xdr:pic><xdr:nvPicPr><xdr:cNvPr id="2" name="Logo" descr="Nuova Valdiflora"/><xdr:cNvPicPr/></xdr:nvPicPr><xdr:blipFill><a:blip r:embed="rId1"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill>'+
'<xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="2500000" cy="1905700"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor></xdr:wsDr>';

function creaExcel(JSZip,ord,R,logo){
  var zip=new JSZip();
  var pagine=Math.max(1,Math.ceil(R.vaso.length/56),Math.ceil(R.reciso.length/28));
  var ct='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/>'+
    '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>';
  var wb='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView/></bookViews><sheets>';
  var wbr='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">';
  for(var p=1;p<=pagine;p++){
    var RP=Object.assign({},R,{vasoPag:R.vaso.slice((p-1)*56,p*56),recisoPag:R.reciso.slice((p-1)*28,p*28)});
    zip.file('xl/worksheets/sheet'+p+'.xml',foglioXml(ord,RP,p,pagine,logo?'rId1':null));
    if(logo){
      zip.file('xl/worksheets/_rels/sheet'+p+'.xml.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" Target="../drawings/drawing'+p+'.xml"/></Relationships>');
      zip.file('xl/drawings/drawing'+p+'.xml',DRAWING);
      zip.file('xl/drawings/_rels/drawing'+p+'.xml.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/image1.png"/></Relationships>');
      ct+='<Override PartName="/xl/drawings/drawing'+p+'.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>';
    }
    ct+='<Override PartName="/xl/worksheets/sheet'+p+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>';
    wb+='<sheet name="'+(p===1?'Ordine':'Ordine ('+p+')')+'" sheetId="'+p+'" r:id="rId'+p+'"/>';
    wbr+='<Relationship Id="rId'+p+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet'+p+'.xml"/>';
  }
  wbr+='<Relationship Id="rId'+(pagine+1)+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>';
  if(logo) zip.file('xl/media/image1.png',logo);
  zip.file('[Content_Types].xml',ct+'</Types>');
  zip.file('_rels/.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>');
  zip.file('xl/workbook.xml',wb+'</sheets></workbook>');
  zip.file('xl/_rels/workbook.xml.rels',wbr);
  zip.file('xl/styles.xml',STILI);
  return zip.generateAsync({type:'uint8array',compression:'DEFLATE'});
}

/* ---------------------------------- PDF ---------------------------------- */
function creaPdf(jspdf,ord,R,logoDataUrl){
  var doc=new jspdf.jsPDF({orientation:'portrait',unit:'mm',format:'a4'}), C=ord.cliente||{};
  var W=210, M=12;
  if(logoDataUrl){ try{ doc.addImage(logoDataUrl,'PNG',M,10,34,26); }catch(e){} }
  doc.setFont('helvetica','bold'); doc.setFontSize(17); doc.setTextColor(6,75,41); doc.text('Copia commissione',W-M,16,{align:'right'});
  doc.setFont('helvetica','normal'); doc.setFontSize(10); doc.setTextColor(60,70,64);
  doc.text('Nuova Valdiflora · Talee di crisantemo · Catalogo 2027',W-M,22,{align:'right'});
  doc.text('Data ordine: '+dataIt().replace(/-/g,'/'),W-M,27,{align:'right'});
  var loc=[C.cap,C.loc,C.prov&&('('+C.prov+')')].filter(Boolean).join(' ');
  var campi=[['Azienda',C.nome||''],['Via',C.via||''],['CAP / Località',loc],['Tel.',C.tel||''],['E-mail',C.email||''],['P. IVA',C.piva||''],['Cod. fiscale',C.cf||''],['Cod. cliente',C.codice||''],
    ['Cod. univoco',C.univoco||''],['Destinazione',C.destinazione||''],['Banca / IBAN',C.banca||''],['Confezione',ord.conf==='radicato'?'Radicato':(ord.conf==='alveolato'?'Alveolato':'')],
    ['Consegna',testoSett(R)],['Pagamento',ord.pagamento||C.pagamento||''],['N° talee',num(R.talee)]];
  var corpo=[]; for(var i=0;i<campi.length;i+=2) corpo.push([campi[i][0],campi[i][1],campi[i+1]?campi[i+1][0]:'',campi[i+1]?campi[i+1][1]:'']);
  doc.autoTable({startY:40,body:corpo,theme:'grid',styles:{fontSize:9,cellPadding:1.6,lineColor:[170,178,172],lineWidth:.2},
    columnStyles:{0:{fontStyle:'bold',fillColor:[228,243,234],cellWidth:28},1:{cellWidth:67},2:{fontStyle:'bold',fillColor:[228,243,234],cellWidth:28},3:{cellWidth:'auto'}},margin:{left:M,right:M}});
  if(ord.note){ doc.autoTable({startY:doc.lastAutoTable.finalY+2,body:[['Note',ord.note]],theme:'grid',styles:{fontSize:9,cellPadding:1.6,lineColor:[170,178,172],lineWidth:.2},columnStyles:{0:{fontStyle:'bold',fillColor:[228,243,234],cellWidth:28}},margin:{left:M,right:M}}); }
  function tabella(titoloG,lista,totale){
    if(!lista.length) return;
    var y=doc.lastAutoTable.finalY+7; if(y>260){ doc.addPage(); y=14; }
    doc.setFont('helvetica','bold'); doc.setFontSize(12); doc.setTextColor(6,75,41); doc.text(titoloG,M,y);
    doc.autoTable({startY:y+2,head:[['Sett.','Varietà','Q.tà (talee)']],body:lista.map(function(r){ return [r.sett,r.nome+(r.p?'  (P)':''),num(r.qta)]; }),
      foot:[['','Totale '+titoloG.toLowerCase(),num(totale)]],showFoot:'lastPage',theme:'grid',
      headStyles:{fillColor:[11,107,58],textColor:255,fontSize:9.5},footStyles:{fillColor:[228,243,234],textColor:[6,75,41],fontStyle:'bold'},
      styles:{fontSize:9.5,cellPadding:1.5,lineColor:[170,178,172],lineWidth:.2},columnStyles:{0:{cellWidth:18,halign:'center'},1:{cellWidth:'auto'},2:{cellWidth:34,halign:'right'}},margin:{left:M,right:M}});
  }
  tabella('VASO',R.vaso,R.vasoTalee); tabella('RECISO',R.reciso,R.recisoTalee);
  var y=doc.lastAutoTable.finalY+8; if(y>270){ doc.addPage(); y=20; }
  doc.setFont('helvetica','bold'); doc.setFontSize(11); doc.setTextColor(20,30,24); doc.text('TOTALE ORDINE: '+num(R.talee)+' talee',M,y);
  doc.setFont('helvetica','normal'); doc.setFontSize(8.5); doc.setTextColor(100,110,104);
  doc.text('P = varietà protetta.  Ordine compilato dal portale Green World di Mallamaci.',M,y+6);
  doc.text('Data ______________________          Firma del cliente ______________________________',M,y+16);
  return doc.output('blob');
}

/* ---------------------------------- STAMPA ---------------------------------- */
function htmlStampa(ord,R){
  var C=ord.cliente||{};
  function tab(t,l,tot){ if(!l.length) return ''; return '<h2>'+t+'</h2><table><tr><th style="width:60px">Sett.</th><th>Varietà</th><th style="width:100px">Q.tà (talee)</th></tr>'+
    l.map(function(r){ return '<tr><td>'+esc(r.sett)+'</td><td>'+esc(r.nome)+(r.p?' (P)':'')+'</td><td style="text-align:right">'+num(r.qta)+'</td></tr>'; }).join('')+
    '<tr><th></th><th>Totale '+t.toLowerCase()+'</th><th style="text-align:right">'+num(tot)+'</th></tr></table>'; }
  return '<h1>Copia commissione · Nuova Valdiflora</h1><p><b>'+esc(C.nome||'')+'</b><br>'+esc([C.via,[C.cap,C.loc,C.prov&&('('+C.prov+')')].filter(Boolean).join(' ')].filter(Boolean).join(' · '))+
    '<br>Tel. '+esc(C.tel||'')+' · P. IVA '+esc(C.piva||'')+' · Cod. cliente '+esc(C.codice||'')+'</p>'+
    '<p>Consegna: <b>'+esc(testoSett(R))+'</b> · Confezione: <b>'+esc(ord.conf||'—')+'</b> · Pagamento: <b>'+esc(ord.pagamento||C.pagamento||'—')+'</b></p>'+(ord.note?'<p>Note: '+esc(ord.note)+'</p>':'')+
    tab('VASO',R.vaso,R.vasoTalee)+tab('RECISO',R.reciso,R.recisoTalee)+'<p><b>Totale ordine: '+num(R.talee)+' talee</b></p>';
}

var API={gruppoDi:gruppoDi,titolo:titolo,nomeBreve:nomeBreve,nomeFile:nomeFile,righe:righe,settimane:settimane,testoSett:testoSett,creaExcel:creaExcel,creaPdf:creaPdf,htmlStampa:htmlStampa,num:num,dataIt:dataIt,esc:esc};
if(typeof module!=='undefined'&&module.exports) module.exports=API; else radice.VFDoc=API;
})(typeof window!=='undefined'?window:globalThis);
