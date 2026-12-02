"use strict";
(function(root) {
  const own = (o,k) => Object.prototype.hasOwnProperty.call(o,k);
  function instante(iso) {
    if(typeof iso !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(iso)) return null;
    const n=Date.parse(iso);
    return Number.isFinite(n) ? n : null;
  }
  function vencimientoMs(lic) {
    if(!lic || typeof lic !== "object") return null;
    if(own(lic,"venceEnMs") || own(lic,"venceEn")) {
      const n=lic.venceEnMs, iso=instante(lic.venceEn);
      return Number.isSafeInteger(n) && n>0 && iso===n ? n : null;
    }
    // Un pago Recurrente debe migrarse desde su periodo confirmado.
    if(lic.via === "recurrente") return null;
    const d=lic.validoHasta;
    if(typeof d !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return null;
    const n=Date.parse(d+"T00:00:00.000Z");
    if(!Number.isFinite(n) || new Date(n).toISOString().slice(0,10)!==d) return null;
    return n+86400000;
  }
  function ahoraMs(ahora) {
    if(ahora instanceof Date) return ahora.getTime();
    if(typeof ahora === "number") return ahora;
    if(typeof ahora === "string" && /^\d{4}-\d{2}-\d{2}$/.test(ahora)) return Date.parse(ahora+"T00:00:00Z");
    return NaN;
  }
  function vigente(lic, ahora=new Date()) {
    const fin=vencimientoMs(lic), n=ahoraMs(ahora);
    return fin!==null && Number.isFinite(n) && n<fin;
  }
  function seleccionar(prev,fin) {
    if(!Number.isSafeInteger(fin) || fin<=0) throw new Error("Vencimiento nuevo invalido");
    let anterior=null;
    if(prev && (own(prev,"venceEnMs") || own(prev,"venceEn"))) {
      anterior=vencimientoMs(prev);
      if(anterior===null) throw new Error("Vencimiento previo invalido");
    } else if(prev?.validoHasta) {
      anterior=vencimientoMs(prev);
      if(anterior===null) throw new Error("Licencia anterior requiere migracion");
    }
    const venceEnMs=Math.max(anterior || 0,fin);
    return {venceEnMs,venceEn:new Date(venceEnMs).toISOString(),validoHasta:new Date(venceEnMs).toISOString().slice(0,10)};
  }
  function formatoGT(iso) {
    const n=instante(iso);
    if(n===null) return "Vencimiento no disponible";
    return new Intl.DateTimeFormat("es-GT",{timeZone:"America/Guatemala",year:"numeric",month:"long",day:"numeric",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"}).format(new Date(n))+" (hora de Guatemala)";
  }
  const api=Object.freeze({instante,vencimientoMs,ahoraMs,vigente,seleccionar,formatoGT});
  if(typeof module!=="undefined" && module.exports) module.exports=api;
  else root.AptusLicenseTime=api;
})(typeof globalThis!=="undefined" ? globalThis : this);
