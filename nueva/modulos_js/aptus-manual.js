(function(root,factory){'use strict';if(typeof module==='object'&&module.exports)module.exports=factory();else root.AptusManual=factory();})(typeof window!=='undefined'?window:this,function(){
'use strict';
const normalizar=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
function coincide(texto,consulta){const palabras=normalizar(consulta).split(/\s+/).filter(Boolean),t=normalizar(texto);return palabras.every(p=>t.includes(p));}
function destinoVertical(rect,superior,inferior){
 const espacio=inferior-superior;if(espacio<=0)return 0;
 const deseado=rect.height<=espacio*.8?superior+(espacio-rect.height)/2:superior+Math.min(28,espacio*.08);
 return rect.top-deseado;
}
function animarDesplazamiento({frame,desde,hasta,escribir,vigente=()=>true,duracion=850}){
 let inicio=null,cancelado=false;
 function cuadro(t){if(cancelado||!vigente())return;if(inicio===null)inicio=t;
  const p=Math.max(0,Math.min(1,(t-inicio)/duracion)),suave=(1-Math.cos(Math.PI*p))/2;
  escribir(desde+(hasta-desde)*suave);if(p<1)frame(cuadro);
 }
 frame(cuadro);return ()=>{cancelado=true;};
}
function desplazarTema(n,doc,win,vigente=()=>true){
 const vv=win.visualViewport;let superior=(vv?.offsetTop||0)+18,inferior=(vv?.offsetTop||0)+(vv?.height||win.innerHeight)-18;
 const h=doc.querySelector('header.topbar')?.getBoundingClientRect();if(h)superior=Math.max(superior,h.bottom+18);
 let scroll=null;
 for(let a=n.parentElement||n.parentNode;a&&a!==doc.body&&a!==doc.documentElement;a=a.parentElement||a.parentNode){
  const estilo=win.getComputedStyle?.(a);if(estilo&&/auto|scroll/.test(estilo.overflowY)&&a.scrollHeight>a.clientHeight+2){scroll=a;break;}
 }
 let factor=1;
 if(scroll){const r=scroll.getBoundingClientRect();superior=Math.max(superior,r.top+18);inferior=Math.min(inferior,r.bottom-18);factor=scroll.offsetHeight?r.height/scroll.offsetHeight:1;}
 const diferencia=destinoVertical(n.getBoundingClientRect(),superior,inferior)/(factor||1);if(Math.abs(diferencia)<2)return;
 const desde=scroll?scroll.scrollTop:(win.scrollY||0),left=scroll?scroll.scrollLeft:(win.scrollX||0);
 const hasta=scroll?Math.max(0,Math.min(scroll.scrollHeight-scroll.clientHeight,desde+diferencia)):Math.max(0,desde+diferencia);
 const escribir=top=>(scroll||win).scrollTo({top,left,behavior:'instant'});
 if(win.matchMedia?.('(prefers-reduced-motion: reduce)').matches){escribir(hasta);return ()=>{};}
 return animarDesplazamiento({frame:fn=>win.requestAnimationFrame(fn),desde,hasta,escribir,vigente,duracion:Math.min(1100,800+Math.abs(hasta-desde)*.12)});

}
function iniciar(doc,win){const box=doc.getElementById('aptusManualSearch'),topics=doc.getElementById('aptusManualTopics');if(!box||!topics)return null;
 const detalles=[...topics.querySelectorAll('[data-manual-topic]')],count=doc.getElementById('aptusManualCount'),empty=doc.getElementById('aptusManualEmpty'),clear=doc.getElementById('aptusManualClear');let anteriores=null,version=0,cancelarMovimiento=()=>{};
 const datos=detalles.map(n=>({n,texto:n.textContent}));
 function filtrar(){version++;cancelarMovimiento();const consulta=normalizar(box.value);if(consulta&&anteriores===null)anteriores=detalles.map(n=>n.open);const encontrados=datos.filter(d=>coincide(d.texto,consulta));for(const d of datos)d.n.hidden=!encontrados.includes(d);clear.hidden=!consulta;empty.hidden=encontrados.length!==0;
 if(!consulta){const prev=anteriores;anteriores=null;if(prev)detalles.forEach((n,i)=>n.open=prev[i]);count.textContent=detalles.length+' temas disponibles';}
 else{count.textContent=encontrados.length+' '+(encontrados.length===1?'tema encontrado':'temas encontrados');for(const d of datos)d.n.open=encontrados.length===1&&encontrados[0]===d;}
 }
 box.addEventListener('input',filtrar);clear.addEventListener('click',()=>{box.value='';filtrar();box.focus();});
 for(const n of detalles){
  n.addEventListener('toggle',()=>{if(!n.open||box.value.trim())return;for(const otro of detalles)if(otro!==n)otro.open=false;});
  n.querySelector('summary')?.addEventListener('click',async()=>{
   cancelarMovimiento();const actual=++version;
   await new Promise(resolve=>win.requestAnimationFrame(()=>win.requestAnimationFrame(resolve)));
   if(actual!==version||!n.open||n.hidden||doc.activeElement===box)return;
   const vista=win.APTUS_NAV_P1451?.vista;if(vista&&vista!=='ayuda')return;
   cancelarMovimiento=desplazarTema(n,doc,win,()=>actual===version&&n.open&&!n.hidden&&(!win.APTUS_NAV_P1451?.vista||win.APTUS_NAV_P1451.vista==='ayuda'))||(()=>{});
  });
 }
 function interrumpir(){version++;cancelarMovimiento();}
 win.addEventListener?.('wheel',interrumpir,{passive:true});win.addEventListener?.('touchstart',interrumpir,{passive:true});win.addEventListener?.('pointerdown',interrumpir,{passive:true});
 win.addEventListener?.('keydown',e=>{if(['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(e.key))interrumpir();});
 filtrar();return {filtrar};
}
if(typeof window!=='undefined'&&typeof document!=='undefined'){const init=()=>iniciar(document,window);if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();}
return {normalizar,coincide,destinoVertical,animarDesplazamiento,desplazarTema,iniciar};
});
