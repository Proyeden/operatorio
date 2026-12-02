(function(root,factory){'use strict';if(typeof module==='object'&&module.exports)module.exports=factory();else root.AptusAccesoVivo=factory();})(typeof window!=='undefined'?window:this,function(){
'use strict';
function crear({escuchar,verificar,actualizar,avisar,vigente}){
 let actual=null;
 function detener(){const a=actual;actual=null;if(a){a.cerrado=true;a.cancelar?.();}}
 function iniciar(contexto){detener();const a={contexto,cerrado:false,ocupado:false,pendiente:false,huella:null,cancelar:null};actual=a;
 const valido=()=>actual===a&&!a.cerrado&&vigente(contexto);
 async function procesar(){if(a.ocupado||!valido())return;a.ocupado=true;try{while(a.pendiente&&valido()){a.pendiente=false;avisar('Actualizando su acceso…');try{const ok=await verificar(contexto);if(!valido())return;if(!ok)throw Error('No verificado');actualizar(contexto);avisar('');}catch{if(valido())avisar('No pudimos actualizar la vigencia. Se reintentará al volver a esta ventana o recuperar la conexión.');}}}finally{a.ocupado=false;}}
 a.solicitar=()=>{if(!valido())return;a.pendiente=true;return procesar();};
 a.cancelar=escuchar(contexto,s=>{if(!valido())return;if(s.cache){avisar('Sin confirmación del servidor. La vigencia podría no estar actualizada.');return;}const h=JSON.stringify(s.datos);if(h===a.huella)return;a.huella=h;a.solicitar();},()=>{if(valido())avisar('No pudimos recibir cambios de acceso. Se reintentará al recuperar la conexión.');});
 return a.solicitar;
 }
 return {iniciar,detener,solicitar:()=>actual?.solicitar(),reconectar(){if(actual){const c=actual.contexto;iniciar(c);}}};
}
function instalar(win,doc){
 const status=texto=>{for(const [id,parent]of [['aptusSyncCuenta','authMembresia'],['aptusSyncPagos','aptusAccessCheckResult']]){let el=doc.getElementById(id);if(!el){const target=doc.getElementById(parent);if(!target)continue;el=doc.createElement('p');el.id=id;el.className='aptus-access-sync';el.setAttribute('role','status');target.insertAdjacentElement('afterend',el);}el.textContent=texto;el.hidden=!texto;}};
 const api=crear({
 vigente:c=>typeof FB!=='undefined'&&aptusSesionVigente(c.user,c.generacion)&&SESION_UID_INICIALIZADA===c.user.uid,
 escuchar:(c,ok,error)=>FB.db.collection('licencias').doc(c.user.uid).onSnapshot({includeMetadataChanges:true},s=>ok({cache:s.metadata.fromCache,datos:s.exists?s.data():null}),error),
 verificar:c=>checkLicense(c.user,c.generacion),
 actualizar:()=>{updateAccountBtn();actualizarVistaPrueba();win.APTUS_NAV_P1451?.cuenta();aptusActualizarFranjaAcceso();win.APTUS_WORKBENCH?.actualizar();win.APTUS_COMUNIDAD?.actualizarEstado?.().catch(()=>{});},avisar:status});
 win.APTUS_ACCESO_VIVO={iniciar:(user,generacion)=>api.iniciar({user,generacion}),detener:()=>{api.detener();status('');}};
 win.addEventListener('online',()=>api.reconectar());win.addEventListener('offline',()=>status('Sin conexión. La vigencia podría no estar actualizada.'));
 win.addEventListener('focus',()=>api.solicitar());doc.addEventListener('visibilitychange',()=>{if(!doc.hidden)api.solicitar();});
 if(typeof FB!=='undefined'&&FB.user&&typeof SESION_UID_INICIALIZADA!=='undefined'&&SESION_UID_INICIALIZADA===FB.user.uid)win.APTUS_ACCESO_VIVO.iniciar(FB.user,APTUS_SESSION_GENERATION);
 return api;
}
if(typeof window!=='undefined'&&typeof document!=='undefined'){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>instalar(window,document));else instalar(window,document);}
return {crear,instalar};
});
