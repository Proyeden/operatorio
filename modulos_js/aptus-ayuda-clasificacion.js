/* Ayuda «?» de clasificación quirúrgica. Solo explica; no calcula ni modifica datos. */
(function(){
  'use strict';
  const ESC='<p class="ayq-ref">Halvorsen S, et al. Guía ESC 2022 de evaluación cardiovascular en cirugía no cardíaca. Eur Heart J. 2022;43(39):3826-3924.</p>';
  const AHA='<p class="ayq-ref">Thompson A, et al. Guía AHA/ACC 2024 de manejo cardiovascular perioperatorio en cirugía no cardíaca. Circulation. 2024;150(19):e351-e442.</p>';
  const CAP='<p class="ayq-ref">Caprini JA. Thrombosis risk assessment as a guide to quality patient care. Dis Mon. 2005;51(2-3):70-78 (modelo original).</p>';
  const limpio=t=>String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;');
  function tablaTipos(){
    return TIPOS.map(t=>'<tr><td>'+limpio(t)+'</td><td>'+limpio(RIESGO_SUG[t]||'Sin sugerencia: elíjalo usted')+'</td></tr>').join('');
  }
  const TEMAS={
    tipo:{titulo:'Tipo de cirugía',html:()=>
      '<p>Es la categoría del procedimiento. Al elegirla, APTUS propone un nivel de <b>riesgo quirúrgico</b>, que usted puede cambiar.</p>'+
      '<table><thead><tr><th>Tipo</th><th>Nivel que propone APTUS</th></tr></thead><tbody>'+tablaTipos()+'</tbody></table>'+
      '<p>La correspondencia tipo → nivel es una propuesta de APTUS para orientar, no una tabla copiada de la guía. Ajústela al procedimiento concreto. Por ejemplo, la ESC 2022 ubica la cirugía de tiroides en riesgo bajo.</p>'+
      '<p>«Menor» y «mayor» en este menú describen la categoría, no la duración que usa Caprini.</p>'+ESC},
    riesgo:{titulo:'Riesgo quirúrgico',html:()=>
      '<p>Riesgo de muerte cardiovascular, infarto o ACV a 30 días que aporta el procedimiento (ESC 2022):</p>'+
      '<table><thead><tr><th>Nivel</th><th>Riesgo</th><th>Ejemplos</th></tr></thead><tbody>'+
      '<tr><td>Bajo</td><td>&lt;1%</td><td>Ojo, tiroides</td></tr>'+
      '<tr><td>Intermedio</td><td>1–5%</td><td>Prótesis de cadera o rodilla, trasplante renal</td></tr>'+
      '<tr><td>Alto</td><td>&gt;5%</td><td>Aneurisma de aorta, trasplante pulmonar</td></tr></tbody></table>'+
      '<p>La AHA/ACC 2024 no usa tres niveles: agrupa intermedio y alto como <b>riesgo elevado</b>, con un umbral habitual de MACE calculado &gt;1%.</p>'+
      '<p>Este nivel es del procedimiento. El riesgo del paciente se valora aparte, con las escalas.</p>'+ESC+AHA},
    caprini:{titulo:'Cirugía menor o mayor en Caprini',html:()=>
      '<p>Aquí la diferencia es la <b>duración</b> de la cirugía, no su riesgo cardíaco:</p>'+
      '<table><thead><tr><th>Factor</th><th>Duración</th><th>Puntos</th></tr></thead><tbody>'+
      '<tr><td>Cirugía menor</td><td>Hasta 45 min</td><td>1</td></tr>'+
      '<tr><td>Cirugía mayor o laparoscópica</td><td>Más de 45 min</td><td>2</td></tr></tbody></table>'+
      '<p>APTUS marca uno de los dos según el tipo de cirugía, sin conocer la duración. Si la prevista es otra, cambie la casilla y deje marcada solo una.</p>'+CAP}
  };
  const css=document.createElement('style');
  css.textContent='.ayq-btn{display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;margin-left:6px;padding:0;border:1px solid currentColor;border-radius:50%;background:#fff;color:#1d4e79;font:700 12px/1 inherit;cursor:pointer;vertical-align:middle;flex:0 0 auto}'+
    '.ayq-btn:hover{background:#eaf2f8}.ayq-btn:focus-visible,.ayq-cerrar:focus-visible{outline:3px solid #f0a030;outline-offset:2px}'+
    '.ayq{width:min(560px,92vw);max-height:84vh;padding:0;border:0;border-radius:10px;color:#1f2d3a;box-shadow:0 12px 40px rgba(0,0,0,.3);font-size:14px;line-height:1.5}'+
    '.ayq::backdrop{background:rgba(15,30,45,.45)}.ayq-in{padding:18px 20px}.ayq h3{margin:0 0 10px;font-size:18px;color:#1d4e79}'+
    '.ayq p{margin:8px 0}.ayq table{width:100%;border-collapse:collapse;margin:8px 0}.ayq th,.ayq td{text-align:left;padding:5px 8px;border-bottom:1px solid #d9e2ea;font-size:13px}'+
    '.ayq-ref{font-size:12px;color:#51616f}.ayq-cerrar{margin-top:8px;padding:8px 18px;border:0;border-radius:6px;background:#1d4e79;color:#fff;font:600 14px inherit;cursor:pointer}'+
    '@media print{.ayq,.ayq-btn{display:none!important}}';
  document.head.appendChild(css);
  const dlg=document.createElement('dialog');
  dlg.className='ayq';dlg.setAttribute('aria-labelledby','ayqTitulo');
  dlg.innerHTML='<div class="ayq-in"><h3 id="ayqTitulo"></h3><div id="ayqCuerpo"></div><button type="button" class="ayq-cerrar">Cerrar</button></div>';
  document.body.appendChild(dlg);
  dlg.querySelector('button').onclick=()=>dlg.close();
  dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close();});
  function boton(destino,tema){
    if(!destino||destino.querySelector('.ayq-btn'))return;
    const b=document.createElement('button');
    b.type='button';b.className='ayq-btn';b.textContent='?';b.dataset.ayuda=tema;
    b.setAttribute('aria-label','Ayuda: '+TEMAS[tema].titulo);
    b.onclick=e=>{e.preventDefault();e.stopPropagation();
      dlg.querySelector('#ayqTitulo').textContent=TEMAS[tema].titulo;
      dlg.querySelector('#ayqCuerpo').innerHTML=TEMAS[tema].html();dlg.showModal();dlg.scrollTop=0;};
    destino.appendChild(b);
  }
  function instalar(){
    const etiqueta=id=>document.getElementById(id)?.closest('.field')?.querySelector('label');
    boton(etiqueta('tipo'),'tipo');boton(etiqueta('riesgoq'),'riesgo');
    ['c1','c2'].forEach(id=>boton(document.getElementById(id)?.closest('label')?.querySelector('span'),'caprini'));
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',instalar);else instalar();
})();
