(function(root,factory){'use strict';if(typeof module==='object'&&module.exports)module.exports=factory();else root.AptusOutputGuard=factory();})(typeof window!=='undefined'?window:this,function(){
'use strict';
function restante(datos,inicio,ahora){
 if(!datos||datos.autorizado!==true||!['prueba','pagado'].includes(datos.modalidad)||!Number.isSafeInteger(datos.ahoraMs)||!Number.isFinite(inicio)||!Number.isFinite(ahora)||ahora<inicio)return 0;
 const fin=datos.modalidad==='pagado'?datos.venceEnMs:Date.parse(datos.venceEn);
 if(!Number.isSafeInteger(fin))return 0;
 if(datos.modalidad==='prueba'&&datos.activa!==true)return 0;
 return Math.max(0,fin-datos.ahoraMs-(ahora-inicio));
}
function crearControl(api){
 let permiso=null;
 function validoSesion(){const s=api.sesion();return s?.valida===true&&typeof s.uid==='string'?s:null;}
 function acceso(){const s=validoSesion(),r=api.acceso();return s&&r?.uid===s.uid?restante(r.datos,r.inicio,api.ahora()):0;}
 function limpiar(){permiso=null;}
 function autorizar(datos,modalidad,inicio){
  limpiar();const s=validoSesion(),n=api.ahora();if(!s||!['digital','manual'].includes(modalidad)||restante(datos,inicio,n)<=0)throw Error('El servidor no autorizó una impresión vigente.');
  if(modalidad==='digital'&&!api.firmada())throw Error('Debe autorizar la firma de esta valoración.');
  permiso={uid:s.uid,generacion:s.generacion,snapshot:api.snapshot(),modalidad,fin:n+Math.min(30000,restante(datos,inicio,n))};
 }
 function puedeImprimir(){const s=validoSesion();return !!(s&&permiso&&s.uid===permiso.uid&&s.generacion===permiso.generacion&&api.ahora()<permiso.fin&&api.snapshot()===permiso.snapshot&&(permiso.modalidad==='manual'||api.firmada()));}
 return {autorizar,puedeImprimir,puedeEditar:()=>acceso()>0,restante:acceso,limpiar};
}
function iniciar(api){
 const doc=api.document,win=api.window,control=crearControl(api),pane=doc.getElementById('formPane'),notice=doc.getElementById('aptusPrintDenied'),aviso=doc.getElementById('aptusExpiredNotice');
 let timer=null,identityMedia=null;
 function actualizar(){
  const puede=control.puedeEditar();if(pane){pane.inert=!puede;pane.setAttribute('aria-disabled',String(!puede));}
  if(aviso)aviso.hidden=puede||!api.sesion()?.uid;
  win.clearTimeout(timer);const left=control.restante();timer=win.setTimeout(actualizar,left>0?Math.min(left,15000):15000);
 }
 function antes(){
  const ok=control.puedeImprimir();doc.body.classList.toggle('aptus-print-authorized',ok);
  if(!ok){notice.textContent='Impresión no autorizada. Abra «Imprimir y firmar» en APTUS para verificar su acceso y autorizar esta valoración.';
   const identity=doc.getElementById('aptusPrintIdentityP1462A3');if(identity){identityMedia=identity.media;identity.media='not all';}
  }
 }
 function despues(){control.limpiar();doc.body.classList.remove('aptus-print-authorized');const identity=doc.getElementById('aptusPrintIdentityP1462A3');if(identity&&identityMedia!==null)identity.media=identityMedia;identityMedia=null;}
 win.addEventListener('beforeprint',antes);win.addEventListener('afterprint',despues);
 win.addEventListener('aptus-access-updated',actualizar);win.addEventListener('pageshow',actualizar);doc.addEventListener('visibilitychange',()=>{if(!doc.hidden)actualizar();});
 actualizar();
 return {...control,actualizar,autorizarImpresion:(datos,modalidad,inicio)=>{control.autorizar(datos,modalidad,inicio);}};
}
return {restante,crearControl,iniciar};
});
