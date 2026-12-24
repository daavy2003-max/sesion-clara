(function(){
var L=PDFLib,$=function(i){return document.getElementById(i)},logo=null,files=[];
var LS={get:function(k){try{return localStorage.getItem(k)}catch(e){return null}},set:function(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
function msg(t,bad){var m=$('msg');m.textContent=t||'';m.className=bad?'bad':''}
function nombre(){return $('nom').value.trim()}
function vista(){var a=$('pvl');a.hidden=!logo;if(logo)a.src=logo;$('pvn').textContent=nombre()||'Tu nombre y registro';$('pvn').className=nombre()?'':'off'}
// quita el borde vacío y reduce el tamaño, todo en este dispositivo
function prepara(img){var m=1000,k=Math.min(1,m/Math.max(img.naturalWidth||600,img.naturalHeight||600)),w=Math.max(1,Math.round((img.naturalWidth||600)*k)),h=Math.max(1,Math.round((img.naturalHeight||600)*k));
 var c=document.createElement('canvas');c.width=w;c.height=h;var x=c.getContext('2d');x.drawImage(img,0,0,w,h);var d=x.getImageData(0,0,w,h).data,r=[d[0],d[1],d[2],d[3]],x0=w,y0=h,x1=-1,y1=-1;
 for(var j=0;j<h;j++)for(var i=0;i<w;i++){var p=(j*w+i)*4,tr=d[p+3]<12,igual=r[3]>=12&&Math.abs(d[p]-r[0])+Math.abs(d[p+1]-r[1])+Math.abs(d[p+2]-r[2])<24&&d[p+3]>240;if(!tr&&!igual){if(i<x0)x0=i;if(i>x1)x1=i;if(j<y0)y0=j;if(j>y1)y1=j}}
 if(x1<x0){x0=0;y0=0;x1=w-1;y1=h-1}
 var o=document.createElement('canvas');o.width=x1-x0+1;o.height=y1-y0+1;o.getContext('2d').drawImage(c,x0,y0,o.width,o.height,0,0,o.width,o.height);return o.toDataURL('image/png')}
$('logo').addEventListener('change',function(){var f=this.files[0];if(!f)return;var u=URL.createObjectURL(f),i=new Image();
 i.onload=function(){try{logo=prepara(i);LS.set('sc_logo',logo);$('ln').textContent=f.name;msg('')}catch(e){msg('No pudimos leer esa imagen. Prueba con un archivo PNG o JPG.',1)}vista();URL.revokeObjectURL(u)};
 i.onerror=function(){msg('No pudimos leer esa imagen. Prueba con un archivo PNG o JPG.',1)};i.src=u});
$('ql').addEventListener('click',function(){logo=null;LS.set('sc_logo','');$('logo').value='';$('ln').textContent='PNG o JPG';vista()});
$('nom').addEventListener('input',function(){LS.set('sc_nom',nombre());vista()});
$('pdf').addEventListener('change',function(){files=[].slice.call(this.files);$('pn').textContent=files.length?(files.length==1?files[0].name:files.length+' archivos elegidos'):'Puedes elegir varios a la vez'});
async function uno(f){
 var doc=await L.PDFDocument.load(await f.arrayBuffer()),pages=doc.getPages(),form=doc.getForm(),png=logo?await doc.embedPng(logo):null,fld=null,n=0;
 try{fld=form.getTextField('profesional')}catch(e){}
 function pinta(p,x,y,w,h,right){var k=Math.min(w/png.width,h/png.height),a=png.width*k,b=png.height*k;p.drawImage(png,{x:right?x+w-a:x+(w-a)/2,y:y+(h-b)/2,width:a,height:b})}
 if(!fld)throw new Error('otro');
 // junta todos los espacios del nombre en una sola lista y mira en qué página está cada uno
 var N=L.PDFName.of,hojas=[],vistos={};
 (function baja(arr){for(var i=0;i<arr.size();i++){var r=arr.get(i),d=doc.context.lookup(r),k=d.lookup(N('Kids'));if(k)baja(k);else{hojas.push(r);vistos[r.toString()]=1;d.set(N('Parent'),fld.ref)}}})(fld.acroField.dict.lookup(N('Kids')));
 fld.acroField.dict.set(N('Kids'),doc.context.obj(hojas));
 pages.forEach(function(p){var an=p.node.Annots(),ok=false;if(an)for(var i=0;i<an.size();i++)if(vistos[an.get(i).toString()]){ok=true;break}
  if(ok){n++;if(png)pinta(p,484,p.getHeight()-228.5,72,27,true)}});
 if(nombre())fld.setText(nombre());
 return {bytes:await doc.save({updateFieldAppearances:true}),n:n}}
// zip sencillo, sin comprimir (los PDF ya vienen comprimidos)
var T=(function(){var t=[],c,n,k;for(n=0;n<256;n++){c=n;for(k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function crc(b){var c=0xFFFFFFFF;for(var i=0;i<b.length;i++)c=T[(c^b[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0}
function zip(L){var out=[],dir=[],pos=0,te=new TextEncoder();L.forEach(function(f){var nm=te.encode(f.n),c=crc(f.b),h=new DataView(new ArrayBuffer(30)),d=new DataView(new ArrayBuffer(46)),z=f.b.length;
 h.setUint32(0,0x04034b50,1);h.setUint16(4,20,1);h.setUint16(6,0x800,1);h.setUint16(12,33,1);h.setUint32(14,c,1);h.setUint32(18,z,1);h.setUint32(22,z,1);h.setUint16(26,nm.length,1);
 d.setUint32(0,0x02014b50,1);d.setUint16(4,20,1);d.setUint16(6,20,1);d.setUint16(8,0x800,1);d.setUint16(14,33,1);d.setUint32(16,c,1);d.setUint32(20,z,1);d.setUint32(24,z,1);d.setUint16(28,nm.length,1);d.setUint32(42,pos,1);
 out.push(h.buffer,nm,f.b);dir.push(d.buffer,nm);pos+=30+nm.length+z});
 var ds=0;dir.forEach(function(x){ds+=x.byteLength});var e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,1);e.setUint16(8,L.length,1);e.setUint16(10,L.length,1);e.setUint32(12,ds,1);e.setUint32(16,pos,1);
 return new Blob(out.concat(dir,[e.buffer]),{type:'application/zip'})}
$('go').addEventListener('click',async function(){
 var R=$('res');R.innerHTML='';
 if(!logo&&!nombre()){msg('Sube tu logo o escribe tu nombre para empezar.',1);return}
 if(!files.length){msg('Elige los PDF del Kit que descargaste de tu área de miembros.',1);return}
 this.disabled=true;var ok=0,todos=[];
 for(var i=0;i<files.length;i++){var f=files[i];msg('Preparando '+(i+1)+' de '+files.length+'…');await new Promise(function(r){setTimeout(r,30)});
  var li=document.createElement('li'),s=document.createElement('span');s.textContent=f.name;li.appendChild(s);
  try{var o=await uno(f),a=document.createElement('a');a.href=URL.createObjectURL(new Blob([o.bytes],{type:'application/pdf'}));a.download=f.name.replace(/\.pdf$/i,'')+' - mi consultorio.pdf';todos.push({n:a.download,b:o.bytes});a.textContent='Descargar';a.className='btn dl';li.appendChild(a);ok++}
  catch(e){var b=document.createElement('em');b.textContent=e.message=='otro'?'Este archivo no tiene fichas para personalizar.':/WinAnsi/.test(e.message)?'Tu nombre tiene un símbolo que el PDF no acepta. Quítalo y prueba de nuevo.':'No pudimos abrir este archivo.';li.appendChild(b)}
  R.appendChild(li)}
 if(todos.length>1){var l2=document.createElement('li'),s2=document.createElement('span'),a2=document.createElement('a');s2.innerHTML='<b>Todos juntos</b>, en un archivo .zip';a2.className='btn dl';a2.textContent='Descargar todo';a2.href=URL.createObjectURL(zip(todos));a2.download='Mis fichas - Sesion Clara.zip';l2.appendChild(s2);l2.appendChild(a2);R.insertBefore(l2,R.firstChild)}
 msg(ok?(ok==1?'Listo: 1 archivo preparado.':'Listo: '+ok+' archivos preparados.'):'',0);this.disabled=false});
logo=LS.get('sc_logo')||null;$('nom').value=LS.get('sc_nom')||'';if(logo)$('ln').textContent='Logo guardado en este dispositivo';vista();
})();
