(function(root,factory){'use strict';if(typeof module==='object'&&module.exports)module.exports=factory();else root.AptusTour=factory();})(typeof window!=='undefined'?window:this,function(){
'use strict';
const PASOS=Object.freeze([
 {vista:'perfil',objetivo:'#perfilModal .card',titulo:'Su perfil',texto:'Revise su nombre, colegiado y los datos de su clínica. Así aparecerán en sus informes.'},
 {vista:'valoracion',objetivo:'#formPane',titulo:'La valoración',texto:'Complete los datos del paciente y de la cirugía. La vista previa le muestra cómo va quedando el informe.'},
 {vista:'valoracion',objetivo:'#aptusSaveSlot',flecha:true,titulo:'Guarde su valoración',texto:'Pulse Guardar para encontrarla después en Pacientes. El borrador del navegador no sustituye una valoración guardada.'},
 {vista:'pacientes',objetivo:'#libModal .aptus-page-card',titulo:'Sus pacientes y respaldos',texto:'Abra sus valoraciones y descargue un respaldo de sus pacientes. Guarde una copia fuera de esta computadora; podrá recuperarla con Importar respaldo.'},
 {vista:'valoracion',objetivo:'#aptusDocumentActions',flecha:true,titulo:'Firme y descargue su informe',texto:'Cuando termine de revisar el informe, abra Imprimir y firmar. Allí puede firmarlo y guardarlo como PDF.'},
 {vista:'valoracion',objetivo:'#aptusNav_pagos',flecha:true,titulo:'Su acceso',texto:'En Planes y pagos verá cuándo vence su acceso. Puede comprar un mes o un año con tarjeta o PayPal, sin renovación automática.'},
 {vista:'referidos',objetivo:'#aptusReferidos .aptus-page-card',titulo:'Un mes para ambos',texto:'Comparta su código con un colega. Si lo usa en su primera compra anual, recibe 13 meses y a usted se le suma uno.'},
 {vista:'ayuda',objetivo:'#aptusAyudaGrupo > summary',flecha:true,titulo:'Estamos para ayudarle',texto:'Consulte el manual o envíenos una duda desde el buzón de Ayuda. Puede repetir este recorrido cuando lo necesite.'}
]);
function crearEstado(total=PASOS.length){let activo=false,indice=0;return {iniciar(){activo=true;indice=0;},siguiente(){if(activo&&indice<total-1)indice++;},anterior(){if(activo&&indice>0)indice--;},cerrar(){activo=false;},get activo(){return activo;},get indice(){return indice;},get ultimo(){return indice===total-1;}};}
function posicion(rect,ancho,alto,pw,ph){const margen=12,gap=14,w=Math.min(pw,Math.max(0,ancho-2*margen));let x=Math.max(margen,Math.min(rect.left,ancho-w-margen)),y;if(ancho<620)y=Math.max(margen,alto-ph-margen);else if(alto-rect.bottom>=ph+gap+margen)y=rect.bottom+gap;else if(rect.top>=ph+gap+margen)y=rect.top-ph-gap;else{x=Math.max(margen,ancho-w-margen);y=Math.max(margen,alto-ph-margen);}return {x,y,w};}
function encuadre(rect,limites,raiz,anchoLocal,altoLocal){
 const sx=raiz.width/anchoLocal||1,sy=raiz.height/altoLocal||1;
 const left=Math.max(limites.left,rect.left-4),top=Math.max(limites.top,rect.top-4),right=Math.min(limites.right,rect.right+4),bottom=Math.min(limites.bottom,rect.bottom+4);
 if(right<=left||bottom<=top)return null;
 return {left:(left-raiz.left)/sx,top:(top-raiz.top)/sy,width:(right-left)/sx,height:(bottom-top)/sy};
}
async function esperarEstable({frame,medir,vigente,animando=()=>false,maximo=90}){
 let ultimo=null,iguales=0;
 for(let i=0;i<maximo;i++){
  await frame();if(!vigente())return false;
  const actual=medir();const coincide=ultimo&&actual.length===ultimo.length&&actual.every((n,k)=>Math.abs(n-ultimo[k])<.5);
  iguales=coincide&&!animando()?iguales+1:0;ultimo=actual;
  if(iguales>=3)return true;
 }
 return false;
}
function enlace(objetivo,tarjeta,limites={left:8,top:8,right:10000,bottom:10000}){
 const cx=objetivo.left+objetivo.width/2,cy=objetivo.top+objetivo.height/2;
 const opciones=[
  {inicio:{x:cx-96,y:objetivo.top+objetivo.height+86},control:{x:cx-10,y:objetivo.top+objetivo.height+86},fin:{x:cx,y:objetivo.top+objetivo.height+7}},
  {inicio:{x:objetivo.left+objetivo.width+108,y:cy+44},control:{x:objetivo.left+objetivo.width+108,y:cy},fin:{x:objetivo.left+objetivo.width+7,y:cy}},
  {inicio:{x:cx+96,y:objetivo.top-86},control:{x:cx+10,y:objetivo.top-86},fin:{x:cx,y:objetivo.top-7}},
  {inicio:{x:objetivo.left-108,y:cy-44},control:{x:objetivo.left-108,y:cy},fin:{x:objetivo.left-7,y:cy}}
 ];
 for(const o of opciones){const ps=[o.inicio,o.control,o.fin];
  if(ps.some(p=>p.x<limites.left||p.x>limites.right||p.y<limites.top||p.y>limites.bottom))continue;
  const box={left:Math.min(...ps.map(p=>p.x))-6,right:Math.max(...ps.map(p=>p.x))+6,top:Math.min(...ps.map(p=>p.y))-6,bottom:Math.max(...ps.map(p=>p.y))+6};
  if(!(box.right<tarjeta.left-6||box.left>tarjeta.right+6||box.bottom<tarjeta.top-6||box.top>tarjeta.bottom+6))continue;
  const dx=o.fin.x-o.control.x,dy=o.fin.y-o.control.y,dist=Math.hypot(dx,dy)||1,ux=dx/dist,uy=dy/dist;
  const a={x:o.fin.x-14*ux+8*(-uy),y:o.fin.y-14*uy+8*ux},b={x:o.fin.x-14*ux-8*(-uy),y:o.fin.y-14*uy-8*ux};
  const puntaD='M '+a.x+' '+a.y+' L '+o.fin.x+' '+o.fin.y+' L '+b.x+' '+b.y;
  return {...o,puntaD,d:'M '+o.inicio.x+' '+o.inicio.y+' Q '+o.control.x+' '+o.control.y+' '+o.fin.x+' '+o.fin.y};
 }
 return null;
}
function crearFlecha(doc){
 const svg=n=>doc.createElementNS('http://www.w3.org/2000/svg',n),flecha=svg('svg');flecha.id='aptusTourArrow';flecha.setAttribute('aria-hidden','true');flecha.setAttribute('focusable','false');
 function path(color,ancho,id){const n=svg('path');if(id)n.id=id;n.setAttribute('fill','none');n.setAttribute('stroke',color);n.setAttribute('stroke-width',ancho);n.setAttribute('stroke-linecap','round');n.setAttribute('stroke-linejoin','round');return n;}
 const trazoFondo=path('#fff','9'),trazo=path('#0eaaae','5.5'),puntaFondo=path('#fff','9'),punta=path('#0eaaae','5.5','aptusTourArrowTip');
 for(const n of [trazoFondo,puntaFondo,trazo,punta])flecha.appendChild(n);
 return {flecha,trazo,trazoFondo,puntaFondo,punta};
}
function iniciar({document:doc,window:win,nav,sesion}){
 const boton=doc.getElementById('aptusTourStart');if(!boton||!nav)return null;
 const estado=crearEstado();let anterior=null,root=null,dialog=null,ring=null,objetivo=null,version=0,timer=null,inertes=[],animacion=null,preparando=false,flecha=null,trazo=null,trazoFondo=null,puntaFondo=null,punta=null;
 const el=(tag,id,text)=>{const n=doc.createElement(tag);if(id)n.id=id;if(text)n.textContent=text;return n;};
 function status(t){const s=doc.getElementById('aptusTourStatus');if(s)s.textContent=t;}
 function valido(){return estado.activo&&sesion()===anterior.sesion;}
 function pintar(){
  if(!valido()||!dialog||preparando)return;
  const rr=root.getBoundingClientRect(),vv=win.visualViewport;
  const left=vv?.offsetLeft||0,top=vv?.offsetTop||0,right=left+(vv?.width||win.innerWidth),bottom=top+(vv?.height||win.innerHeight);
  const cabecera=doc.querySelector('header.topbar')?.getBoundingClientRect();
  const enCabecera=objetivo?.closest?.('header.topbar');
  const limiteSuperior=!enCabecera&&cabecera?Math.max(top+8,cabecera.bottom+8):top+8;
  const r=objetivo?.getBoundingClientRect();
  const caja=r&&r.width>0&&r.height>0?encuadre(r,{left:left+8,top:limiteSuperior,right:right-8,bottom:bottom-8},rr,root.clientWidth||rr.width,root.clientHeight||rr.height):null;
  ring.hidden=!caja;
  if(caja)for(const k of ['left','top','width','height'])ring.style[k]=caja[k]+'px';
  if(flecha){
   const dr=dialog.getBoundingClientRect(),sx=rr.width/(root.clientWidth||rr.width)||1,sy=rr.height/(root.clientHeight||rr.height)||1;
   const local={left:(dr.left-rr.left)/sx,top:(dr.top-rr.top)/sy,right:(dr.right-rr.left)/sx,bottom:(dr.bottom-rr.top)/sy};
   const linea=caja&&PASOS[estado.indice].flecha?enlace(caja,local,{left:8,top:8,right:(root.clientWidth||rr.width)-8,bottom:(root.clientHeight||rr.height)-8}):null;flecha.style.display=linea?'block':'none';
   flecha.setAttribute('viewBox','0 0 '+(root.clientWidth||rr.width)+' '+(root.clientHeight||rr.height));
   if(linea){trazo.setAttribute('d',linea.d);trazoFondo.setAttribute('d',linea.d);puntaFondo.setAttribute('d',linea.puntaD);punta.setAttribute('d',linea.puntaD);}
  }
 }
 function restaurar(){
  nav.mostrar(anterior.vista,false);nav.menu(anterior.menu,false);
  for(const g of anterior.grupos){const n=doc.getElementById(g.id);if(!n)continue;n.open=g.open;const s=n.querySelector('summary');if(g.expanded===null)s?.removeAttribute('aria-expanded');else s?.setAttribute('aria-expanded',g.expanded);const contenido=n.querySelector('.aptus-account-submenu');if(contenido&&g.inert!==undefined)contenido.inert=g.inert;}
  for(const s of anterior.scrolls){s.n.scrollTop=s.top;s.n.scrollLeft=s.left;}
  win.scrollTo({left:anterior.x,top:anterior.y,behavior:'instant'});
 }
 function cerrar(completado=false,restaurarVista=true){if(!estado.activo)return;version++;preparando=false;estado.cerrar();animacion?.cancel();animacion=null;win.clearInterval(timer);doc.removeEventListener('keydown',teclado,true);doc.removeEventListener('focusin',foco,true);win.removeEventListener('resize',pintar);win.removeEventListener('scroll',pintar,true);root?.remove();for(const [n,v]of inertes)if(n.isConnected)n.inert=v;inertes=[];if(restaurarVista&&sesion()===anterior.sesion){restaurar();if(anterior.foco?.isConnected)anterior.foco.focus({preventScroll:true});status(completado?'Recorrido completado. Puede volver a iniciarlo cuando quiera.':'Recorrido cerrado. Puede continuarlo iniciándolo de nuevo.');}root=dialog=ring=objetivo=flecha=trazo=trazoFondo=puntaFondo=punta=null;}
 function foco(e){if(estado.activo&&root&&!root.contains(e.target))dialog.focus({preventScroll:true});}
 function teclado(e){if(!estado.activo)return;const atajo=(e.ctrlKey||e.metaKey)&&['s','p'].includes(e.key.toLowerCase());if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();cerrar();return;}if(atajo){e.preventDefault();e.stopImmediatePropagation();return;}if(e.key==='Tab'){const ns=[...dialog.querySelectorAll('button')].filter(n=>!n.disabled);const i=ns.indexOf(doc.activeElement),next=e.shiftKey?(i<=0?ns.length-1:i-1):(i<0||i===ns.length-1?0:i+1);e.preventDefault();e.stopImmediatePropagation();ns[next]?.focus();}}
 async function paso(){const v=++version;if(!valido()){cerrar(false,false);return;}preparando=true;root.setAttribute('data-preparando','true');dialog.setAttribute('aria-busy','true');animacion?.cancel();animacion=null;
  const p=PASOS[estado.indice];const cambia=nav.vista!==p.vista;nav.mostrar(p.vista,false);nav.menu(estado.indice===5||p.vista==='ayuda',false);
  if(cambia){const main=doc.getElementById('aptusMain');if(main)main.scrollTop=0;win.scrollTo({left:0,top:0,behavior:'instant'});}
  objetivo=doc.querySelector(p.objetivo)||doc.getElementById('aptusMain');
  doc.getElementById('aptusTourProgress').setAttribute('aria-valuenow',String(estado.indice+1));doc.getElementById('aptusTourFill').style.width=((estado.indice+1)/PASOS.length*100)+'%';
  doc.getElementById('aptusTourCount').textContent='Paso '+(estado.indice+1)+' de '+PASOS.length;
  doc.getElementById('aptusTourTitle').textContent=p.titulo;doc.getElementById('aptusTourText').textContent=p.texto;
  doc.getElementById('aptusTourPrev').disabled=estado.indice===0;doc.getElementById('aptusTourNext').textContent=estado.ultimo?'Listo':'Continuar';
  objetivo?.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
  const mismo=()=>v===version&&valido();
  const estable=await esperarEstable({frame:()=>new Promise(resolve=>win.requestAnimationFrame(resolve)),vigente:mismo,
   medir:()=>{const a=objetivo?.getBoundingClientRect(),b=root.getBoundingClientRect();return [a?.left||0,a?.top||0,a?.width||0,a?.height||0,b.left,b.top,b.width,b.height];},
   animando:()=>!!doc.getAnimations?.().some(a=>a.playState==='running'&&a.effect?.getComputedTiming?.().iterations!==Infinity)});
  if(!mismo())return;
  preparando=false;pintar();root.removeAttribute('data-preparando');dialog.removeAttribute('aria-busy');
  if(!estable)ring.hidden=true;
  if(!win.matchMedia('(prefers-reduced-motion: reduce)').matches)animacion=dialog.animate?.([{opacity:0},{opacity:1}],{duration:520,easing:'ease-in-out'});
  dialog.focus({preventScroll:true});

 }
 function abrir(){if(estado.activo)return;if(!sesion()){status('Inicie sesión para recorrer APTUS.');return;}if([...doc.querySelectorAll('.modal-bg.open,[role="dialog"][aria-modal="true"]')].some(n=>n.getClientRects().length)){status('Cierre el diálogo abierto antes de iniciar el recorrido.');return;}
  anterior={sesion:sesion(),vista:nav.vista||'recorrido',menu:doc.getElementById('aptusShell')?.classList.contains('aptus-menu-open')||false,foco:doc.activeElement,x:win.scrollX,y:win.scrollY,grupos:['aptusCuentaGrupo','aptusAyudaGrupo'].map(id=>{const n=doc.getElementById(id);return {id,open:n?.open||false,expanded:n?.querySelector('summary')?.getAttribute('aria-expanded')??null,inert:n?.querySelector('.aptus-account-submenu')?.inert};}),scrolls:[...doc.querySelectorAll('#aptusMain,#aptusSidebar,#aptusSidebar .aptus-sidebar-inner,.form-pane,.preview-pane')].map(n=>({n,top:n.scrollTop,left:n.scrollLeft}))};
  root=el('div','aptusTourOverlay');root.setAttribute('data-preparando','true');ring=el('div','aptusTourRing');ring.setAttribute('aria-hidden','true');root.appendChild(ring);
  if(doc.createElementNS){const dibujo=crearFlecha(doc);flecha=dibujo.flecha;trazo=dibujo.trazo;trazoFondo=dibujo.trazoFondo;puntaFondo=dibujo.puntaFondo;punta=dibujo.punta;root.appendChild(flecha);}
  dialog=el('section','aptusTourDialog');dialog.tabIndex=-1;dialog.setAttribute('role','dialog');dialog.setAttribute('aria-modal','true');dialog.setAttribute('aria-labelledby','aptusTourTitle');dialog.setAttribute('aria-describedby','aptusTourCount aptusTourText');
  const progress=el('div','aptusTourProgress');progress.setAttribute('role','progressbar');progress.setAttribute('aria-label','Avance del recorrido');progress.setAttribute('aria-valuemin','0');progress.setAttribute('aria-valuemax',String(PASOS.length));progress.appendChild(el('span','aptusTourFill'));
  const top=el('div');top.className='aptus-tour-top';const count=el('p','aptusTourCount');const exit=el('button',null,'Salir');exit.type='button';exit.className='aptus-tour-exit';exit.setAttribute('aria-label','Salir del recorrido');exit.onclick=()=>cerrar();top.append(count,exit);dialog.append(top,progress,el('h2','aptusTourTitle'),el('p','aptusTourText'));
  const actions=el('div');actions.className='aptus-tour-actions';const prev=el('button','aptusTourPrev','Anterior'),next=el('button','aptusTourNext','Continuar');for(const b of [prev,next])b.type='button';next.className='aptus-tour-primary';prev.onclick=()=>{estado.anterior();void paso();};next.onclick=()=>{if(estado.ultimo)cerrar(true);else{estado.siguiente();void paso();}};actions.append(prev,next);dialog.appendChild(actions);root.appendChild(dialog);
  inertes=[...doc.body.children].map(n=>[n,n.inert]);for(const [n]of inertes)n.inert=true;doc.body.appendChild(root);if(typeof root.showPopover==='function'){root.setAttribute('popover','manual');root.showPopover();}
  estado.iniciar();doc.addEventListener('keydown',teclado,true);doc.addEventListener('focusin',foco,true);win.addEventListener('resize',pintar);win.addEventListener('scroll',pintar,true);timer=win.setInterval(()=>{if(!valido())cerrar(false,false);else pintar();},500);status('');void paso();
 }
 boton.addEventListener('click',abrir);return {abrir,cerrar,destruir(){cerrar();boton.removeEventListener('click',abrir);},get activo(){return estado.activo;}};
}
function instalar(win,doc){if(win.APTUS_TOUR)return;win.APTUS_TOUR=iniciar({document:doc,window:win,nav:win.APTUS_NAV_P1451,sesion:()=>typeof FB!=='undefined'&&FB.user?FB.user.uid+':'+(typeof APTUS_SESSION_GENERATION!=='undefined'?APTUS_SESSION_GENERATION:0):null});}
if(typeof window!=='undefined'&&typeof document!=='undefined'){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>instalar(window,document));else instalar(window,document);}
return {PASOS,crearEstado,posicion,encuadre,esperarEstable,enlace,crearFlecha,iniciar};
});
