(function(root){
 'use strict';
 root.AptusAutoRenewal={iniciar:function(api){
  const doc=api.document,el=id=>doc.getElementById(id);let busy=false,generation=0;
  function texto(parent,tag,text,cls){const n=doc.createElement(tag);n.textContent=text;if(cls)n.className=cls;parent.appendChild(n);return n;}
  async function request(body,user){
   const token=await user.getIdToken();if(api.usuario()?.uid!==user.uid)throw Error('La sesión cambió.');
   const url=location.protocol+'//'+location.hostname+':5001/demo-aptus-preop/us-central1/renovacionAutomatica';
   const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify(body),signal:AbortSignal.timeout(60000)});
   const d=await r.json();if(api.usuario()?.uid!==user.uid)throw Error('La sesión cambió.');
   if(!r.ok)throw Error(d.error||'No se pudo consultar la autorización.');return d;
  }
  function remember(d,user){root.APTUS_AUTO_ESTADO={...d,uid:user.uid};api.actualizarCuenta();}
  function dibujar(d,user,seq){
   const box=el('aptusAutoPanel');if(!box||seq!==generation||api.usuario()?.uid!==user.uid)return;
   box.hidden=false;box.replaceChildren();box.style.cssText='margin:24px 0 12px;padding:18px;border:1px solid var(--line);border-radius:10px;background:#f7fafb';
   texto(box,'h3','Renovación automática · TEST').style.marginTop='0';
   const msg=texto(box,'p','', 'hint');msg.setAttribute('role','status');
   const manual=doc.querySelectorAll('#paywallPlanes .plan-btn');manual.forEach(b=>b.disabled=!!(d.estado==='autorizada'||d.periodoPendiente));
   if(d.estado==='autorizada'){
    msg.textContent='Autorización TEST registrada. Los cobros programados todavía están en validación y no están habilitados.';
    if(d.siguienteCobro)texto(box,'p','Primer cobro autorizado: '+api.fecha(d.siguienteCobro),'hint');
    texto(box,'p','Tarjeta terminada en '+(d.ultimosCuatro||'—'),'hint');
    const cancel=texto(box,'button','Desactivar autorización TEST','btn btn-ghost dark');cancel.type='button';
    cancel.onclick=()=>operar({accion:'desactivar'},cancel,user,seq,msg);
   }else if(d.periodoPendiente){msg.textContent='Hay un período pendiente de resolver. No active otra vía de cobro.';}
   else if(d.oferta){
    const q=d.oferta;msg.textContent='USD 10 por mes · Individual. No se cobra al autorizar. La programación sigue en validación.';
    texto(box,'p','Primer cobro autorizado: '+api.fecha(q.primerCobro),'hint');
    texto(box,'p','Tarjeta '+(q.red||'')+' ···· '+q.ultimosCuatro,'hint');
    const terms=doc.createElement('details');box.appendChild(terms);texto(terms,'summary','Condiciones de los cargos futuros');texto(terms,'p',q.texto,'hint');
    const label=doc.createElement('label');label.style.cssText='display:flex;gap:8px;margin:16px 0;align-items:flex-start';box.appendChild(label);
    const check=doc.createElement('input');check.type='checkbox';check.checked=false;label.appendChild(check);texto(label,'span','Autorizo cargos TEST de USD 10 por mes desde la fecha indicada, hasta desactivar esta autorización.');
    const accept=texto(box,'button','Autorizar renovación automática TEST','btn btn-pdf');accept.type='button';accept.disabled=true;
    check.onchange=()=>accept.disabled=!check.checked||busy;
    accept.onclick=()=>{if(check.checked)operar({accion:'autorizar',ofertaId:q.ofertaId,acepto:true,version:q.version},accept,user,seq,msg);};
   }else{msg.textContent='La autorización está desactivada.';const refresh=texto(box,'button','Consultar opción','btn btn-ghost dark');refresh.type='button';refresh.onclick=cargar;}
  }
  async function operar(body,button,user,seq,msg){
   if(busy||seq!==generation)return;busy=true;button.disabled=true;msg.textContent='Consultando autorización…';
   try{const d=await request(body,user);if(seq!==generation)return;remember(d,user);dibujar(d,user,seq);}
   catch(e){if(seq===generation&&api.usuario()?.uid===user.uid)msg.textContent=e.message;}
   finally{busy=false;if(seq===generation&&button.isConnected)button.disabled=false;}
  }
  async function cargar(){
   const user=api.usuario();if(!user)return;const seq=++generation;const box=el('aptusAutoPanel');box.hidden=false;box.replaceChildren();texto(box,'p','Consultando la opción de renovación automática…','hint');
   try{const d=await request({accion:'consultar'},user);if(seq!==generation)return;remember(d,user);dibujar(d,user,seq);}
   catch(e){if(seq===generation&&api.usuario()?.uid===user.uid){box.replaceChildren();texto(box,'p',e.message,'hint');}}
  }
  async function actualizarEstado(){const user=api.usuario();if(!user)return;try{const d=await request({accion:'estado'},user);if(api.usuario()?.uid===user.uid)remember(d,user);}catch{/* No modificar autorización ni acceso por fallo de consulta. */}}
  return {cargar,actualizarEstado};
 }};
})(window);
