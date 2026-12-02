/* P1458-A.2: presencia y validez de entradas; no cambia puntos ni umbrales. */
(function(root,factory){
  'use strict';
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.AptusScaleReadiness=factory();
})(typeof window!=='undefined'?window:this,function(){
  'use strict';
  const auto={
    hirisk:['tipo'],vascular:['tipo'],crea:['l_cr'],hb12:['l_hb'],anemia:['l_hb'],
    age70:['edad'],age50:['edad'],age75:['edad'],ariscatAge:['edad'],capriniAge:['edad'],charlsonAge:['edad'],
    imc25:['peso','talla'],imc35:['peso','talla'],male:['sexo'],female:['sexo']
  };
  const labels={tipo:'tipo de cirugía',l_cr:'creatinina válida',l_hb:'hemoglobina válida',edad:'edad válida',peso:'peso válido',talla:'talla válida',sexo:'sexo',cfs_sel:'nivel CFS',asa_sel:'clase ASA'};
  function numero(raw,cero=false){
    const s=String(raw??'').trim();
    if(!/^\+?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(s))return false;
    const n=Number(s.replace(',','.'));return Number.isFinite(n)&&(cero?n>=0:n>0);
  }
  function valido(id,read){
    const raw=read(id);
    if(id==='edad')return numero(raw,true);
    if(['peso','talla','l_cr','l_hb'].includes(id))return numero(raw);
    if(id==='sexo')return ['Masculino','Femenino'].includes(raw);
    if(id==='cfs_sel')return /^[1-9]$/.test(String(raw));
    if(id==='asa_sel')return /^ASA (?:I|II|III|IV|V|VI)$/.test(String(raw));
    return !!String(raw??'').trim();
  }
  function deAuto(key,read){
    return (auto[key]||[]).filter(id=>!valido(id,read)).map(id=>({id,label:labels[id]}));
  }
  function faltantes(name,defs,read){
    const deps=[];
    if(name==='CFS')deps.push('cfs_sel');
    if(name==='ASA')deps.push('asa_sel');
    const def=defs[name]||{};
    for(const item of def.items||[])if(item.auto)deps.push(...(auto[item.auto]||[]));
    const missing=[...new Set(deps)].filter(id=>!valido(id,read)).map(id=>({id,label:labels[id]}));
    for(const select of def.selects||[]){
      if(!select.opts.some(option=>String(option[1])===String(read(select.id))))missing.push({id:select.id,label:select.label});
    }
    return missing;
  }
  return {faltantes,deAuto,numero};
});
