/* P1458-A.1: presentación local; el guardado y la impresión conservan su autorización. */
(function(root,factory){
  'use strict';
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.AptusClinicalWorkbench=factory();
})(typeof window!=='undefined'?window:this,function(){
  'use strict';
  const DAY=86400000;
  function respaldoEstado(value,now=Date.now()){
    const t=typeof value==='string'&&value?Date.parse(value):NaN;
    if(!Number.isFinite(t)||t>now)return {alerta:true,texto:'Respaldo: sin descarga registrada'};
    const dias=Math.floor((now-t)/DAY);
    return {alerta:now-t>7*DAY,texto:'Última descarga de respaldo: '+(dias===0?'hoy':dias===1?'hace 1 día':'hace '+dias+' días')};
  }
  function accesoEstado(value,activa,now=Date.now()){
    if(!value)return 'Consulte su acceso en Mi cuenta';
    const t=new Date(value).getTime();
    if(!Number.isFinite(t))return 'Consulte su acceso en Mi cuenta';
    const fecha=new Date(t).toLocaleDateString('es-GT');
    if(t<=now)return 'Acceso vencido · '+fecha;
    return (activa?'Acceso activo':'Acceso por comprobar')+' · vence '+fecha+' · '+Math.ceil((t-now)/DAY)+' día(s)';
  }
  // Símbolos SVG de trazo uniforme; sin fuentes externas ni emoji.
  const paths={referidos:'M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2 M9 3a4 4 0 1 0 .01 0 M20 7v8 M16 11h8',buzon:'M3 5h18v14H3z M3 6l9 7 9-7',recorrido:'M9 7l8 5-8 5z M12 2a10 10 0 1 0 .01 0',manual:'M3 4h7l2 2 2-2h7v16h-7l-2 2-2-2H3z M12 6v16',preferencias:'M4 6h16 M4 12h16 M4 18h16 M8 3v6 M16 9v6 M10 15v6',valoracion:'M8 3h8v4H8z M6 5H4v16h16V5h-2 M8 12h8 M8 16h5',pacientes:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 3a4 4 0 1 0 0 8a4 4 0 1 0 0-8z M15 3a4 4 0 0 1 0 8 M22 21v-2a4 4 0 0 0-3-4',cuenta:'M20 21v-2a7 7 0 0 0-14 0v2 M12 3a4 4 0 1 0 .01 0',perfil:'M4 21V3h16v18 M8 7h2 M14 7h2 M8 11h2 M14 11h2 M10 21v-6h4v6',firma:'M4 20h16 M5 15l10-10 4 4-10 10H5z',pagos:'M3 5h18v14H3z M3 9h18 M6 15h4',ayuda:'M9 9a3 3 0 0 1 6 0c0 2-3 2-3 5 M12 17h.01 M12 2a10 10 0 1 0 .01 0',salir:'M9 3H3v18h6 M10 12h11 M17 8l4 4-4 4'};
  function decorar(doc,node,key){
    if(!node)return;
    const texto=node.textContent.trim();node.title=texto;node.setAttribute('aria-label',texto);
    const svg=doc.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.classList.add('aptus-nav-icon');
    const path=doc.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d',paths[key]||paths.cuenta);svg.appendChild(path);
    const label=doc.createElement('span');label.className='aptus-nav-label';
    // Conservar el chevron y los nodos que gestionan el desplegable.
    while(node.firstChild)label.appendChild(node.firstChild);
    node.appendChild(svg);node.appendChild(label);
  }
  function iniciar(api){
    const doc=api.document,win=api.window,el=id=>doc.getElementById(id);
    for(const key of ['valoracion','pacientes','cuenta','perfil','firma','preferencias','pagos','ayuda','referidos','recorrido','buzon'])decorar(doc,el('aptusNav_'+key),key==='ayuda'?'manual':key);
    decorar(doc,el('aptusCuentaGrupo')?.querySelector('summary'),'cuenta');decorar(doc,el('aptusAyudaGrupo')?.querySelector('summary'),'ayuda');decorar(doc,el('aptusLogout'),'salir');
    const quick=el('btnQuickSave');let busy=false;
    async function guardar(){
      if(busy)return;
      busy=true;quick.disabled=true;quick.setAttribute('aria-busy','true');
      try{await api.guardar();}finally{busy=false;quick.disabled=false;quick.removeAttribute('aria-busy');actualizar();}
    }
    quick.onclick=guardar;
    el('aptusBackupStatus').onclick=()=>{if(api.usuario())api.pacientes();};
    function actualizar(){
      const u=api.usuario(),identity=el('aptusSidebarIdentity');
      el('aptusWorkbench').hidden=!u;
      if(!u){el('aptusCurrentPatient').textContent='';el('aptusDraftStatus').textContent='';el('aptusBackupStatus').textContent='';identity.textContent='';identity.removeAttribute('title');return;}
      let s;try{s=api.estado();}catch(_){el('aptusDraftStatus').textContent='No se pudo consultar el estado local';return;}
      el('aptusCurrentPatient').textContent=(s.nombre?.trim()||'Sin paciente')+(s.fecha?' · '+s.fecha:'');
      const draft=el('aptusDraftStatus');
      draft.textContent=s.borrador?.ok===false?'No se pudo conservar el borrador':s.borrador?.ok?'Borrador conservado en este navegador':'Borrador sin confirmar';
      draft.classList.toggle('aptus-warning',s.borrador?.ok===false);
      const backup=respaldoEstado(s.respaldo);
      el('aptusBackupStatus').textContent=backup.texto;el('aptusBackupStatus').classList.toggle('aptus-warning',backup.alerta);
      const text=(u.displayName||u.email||'Cuenta activa')+' · '+accesoEstado(s.vencimiento,s.activa);
      identity.textContent=text;identity.title=text;
    }
    doc.addEventListener('keydown',e=>{
      if(e.defaultPrevented||e.isComposing||e.altKey||!(e.ctrlKey||e.metaKey))return;
      const key=e.key.toLowerCase();if(key!=='s'&&key!=='p')return;
      // Los diálogos activos retienen su teclado y foco.
      if([...doc.querySelectorAll('.modal-bg.open,[role="dialog"][aria-modal="true"]')].some(n=>n.getClientRects().length))return;
      if(!api.usuario()||api.vista()!=='valoracion')return;
      e.preventDefault();if(key==='s')void guardar();else void api.imprimir();
    });
    doc.getElementById('formPane')?.addEventListener('input',actualizar);
    doc.addEventListener('change',actualizar);
    win.addEventListener('focus',actualizar);
    const timer=win.setInterval(actualizar,15000);actualizar();
    return {actualizar,guardar,destruir:()=>win.clearInterval(timer)};
  }
  return {respaldoEstado,accesoEstado,iniciar};
});
