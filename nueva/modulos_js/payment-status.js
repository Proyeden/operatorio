(function(root,factory){
 'use strict';if(typeof module==='object'&&module.exports)module.exports=factory();else root.AptusPaymentStatus=factory();
})(typeof window!=='undefined'?window:this,function(){
 'use strict';
 const clave=uid=>'aptus_pago_pendiente_v1_'+uid;
 function valido(o,uid){
  return !!o&&o.uid===uid&&typeof uid==='string'&&/^[\w-]{1,128}$/.test(uid)&&
   /^ch_[\w-]+$/.test(o.checkoutId||'')&&/^[\w-]{1,128}$/.test(o.periodId||'')&&
   typeof o.fin==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?Z$/.test(o.fin)&&Number.isFinite(Date.parse(o.fin));
 }
 function guardarObjetivo(storage,o){
  if(!valido(o,o?.uid))throw Error('Referencia de pago no verificable. No se abrió otro enlace.');
  const value={uid:o.uid,checkoutId:o.checkoutId,periodId:o.periodId,fin:o.fin};
  storage.setItem(clave(o.uid),JSON.stringify(value));return value;
 }
 function leerObjetivo(storage,uid,checkoutId){
  try{const o=JSON.parse(storage.getItem(clave(uid))||'null');
   return valido(o,uid)&&(!checkoutId||o.checkoutId===checkoutId)?o:null;
  }catch{return null;}
 }
 function borrarObjetivo(storage,o){
  const actual=leerObjetivo(storage,o.uid);
  if(actual?.checkoutId===o.checkoutId&&actual?.periodId===o.periodId)storage.removeItem(clave(o.uid));
 }
 function crearVerificador({vigente,consultar,acceso,presentar,estado,confirmado,esperar=ms=>new Promise(r=>setTimeout(r,ms))}){
  let actual=null;
  async function ejecutar({user,generacion,intentos=6,objetivo=null}){
   if(objetivo&&!valido(objetivo,user?.uid))throw Error('Referencia ajena o inválida.');
   for(let n=0;n<Math.min(Math.max(intentos,1),8);n++){
    if(!vigente(user,generacion))return {cancelado:true};
    estado('Comprobando el pago y la vigencia…');
    let ok;
    try{ok=await consultar(user,generacion);}catch{
     if(!vigente(user,generacion))return {cancelado:true};
     estado('No fue posible consultar el acceso. No repita el pago.');return {pendiente:true};
    }
    if(!vigente(user,generacion))return {cancelado:true};
    if(!ok){estado('No fue posible consultar el acceso. No repita el pago.');return {pendiente:true};}
    const a=acceso(),fin=Date.parse(a.venceEn);
    // Tener acceso previo no confirma la renovación. Solo el servidor actualiza el acceso.
    const cumple=a.activo&&Number.isFinite(fin)&&(!objetivo||fin>=Date.parse(objetivo.fin));
    presentar();
    if(!vigente(user,generacion))return {cancelado:true};
    if(cumple){
     if(objetivo)confirmado(objetivo);
     estado(objetivo?'Vigencia esperada confirmada por el servidor.':'Acceso consultado. Revise el vencimiento de su cuenta.');
     return {verificado:true,renovacionConfirmada:!!objetivo};
    }
    if(n+1<Math.min(Math.max(intentos,1),8))await esperar(4000);
   }
   if(vigente(user,generacion))estado('El pago sigue pendiente de comprobar. Use «Comprobar mi acceso»; no repita el pago.');
   return {pendiente:true};
  }
  function verificar(args){
   if(actual&&actual.uid===args.user?.uid&&actual.generacion===args.generacion)return actual.promesa;
   const trabajo={uid:args.user?.uid,generacion:args.generacion};
   trabajo.promesa=ejecutar(args).finally(()=>{if(actual===trabajo)actual=null;});actual=trabajo;return trabajo.promesa;
  }
  return {verificar};
 }
 return {valido,guardarObjetivo,leerObjetivo,borrarObjetivo,crearVerificador};
});
