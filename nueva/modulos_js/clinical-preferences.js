/* P1458-A.4: preferencias por UID y llenado explícito de campos vacíos. */
(function(root,factory){
  'use strict';
  if(typeof module==='object'&&module.exports)module.exports=factory(require('./report-theme.js'));else root.AptusClinicalPreferences=factory(root.AptusReportTheme);
})(typeof window!=='undefined'?window:this,function(Theme){
  'use strict';
  const regiones=[['ef_gen','Estado general','Alerta, orientado y colaborador.'],['ef_cab','Cabeza y cuello','Sin alteraciones a la exploración.'],['ef_tor','Tórax','Campos pulmonares ventilados, sin ruidos agregados. Ruidos cardíacos rítmicos.'],['ef_abd','Abdomen','Blando, depresible, no doloroso a la palpación.'],['ef_ext','Extremidades','Sin edema.'],['ef_neuro','Neurológico','Sin déficit neurológico focal a la exploración.'],['ef_piel','Piel y faneras','Sin lesiones visibles en las áreas examinadas.']];
  const ordenExamen=['v_pa','v_fc','v_fr','v_temp','v_sat','peso','peso_u','talla','dyn_dev','dyn_hand','dyn_val','dyn_unit',...regiones.map(x=>x[0])];
  const temas=['clinico','azul','grafito','personalizado'];
  const antecedentes=['a_med','a_qx','a_trauma','a_alerg','a_go'];
  const clave=uid=>'aptus_preferences:'+uid+':clinical_v1';
  function defecto(){return {version:1,tema:'clinico',personalizado:Theme.personalizado(),habilitadas:false,examen:Object.fromEntries(regiones.map(([id,,text])=>[id,text])),negacion:'Niega.'};}
  function validar(value){
    if(!value||value.version!==1||typeof value.habilitadas!=='boolean'||!value.examen||typeof value.negacion!=='string'||value.negacion.length>4000)return null;
    for(const [id]of regiones)if(typeof value.examen[id]!=='string'||value.examen[id].length>4000)return null;
    return {version:1,tema:temas.includes(value.tema)?value.tema:'clinico',personalizado:Theme.personalizado(value.personalizado),habilitadas:value.habilitadas,examen:Object.fromEntries(regiones.map(([id])=>[id,value.examen[id]])),negacion:value.negacion};
  }
  function cargar(storage,uid){
    try{const raw=storage.getItem(clave(uid));if(raw===null)return {config:defecto(),error:false};const value=JSON.parse(raw),config=validar(value);return {config:config||defecto(),error:!config,temaExplicito:temas.includes(value?.tema),customExplicito:!!value?.personalizado};}
    catch(_){return {config:defecto(),error:true};}
  }
  function aplicarVacios(fields,texts){
    const cambios=[];
    for(const field of fields){
      if(!field||field.disabled||field.readOnly||String(field.value||'').trim())continue;
      const text=texts[field.id];if(typeof text!=='string'||!text.trim())continue;
      field.value=text;cambios.push(field.id);
    }
    return cambios;
  }
  function siguienteExamen(id){const i=ordenExamen.indexOf(id);return i>=0&&i<ordenExamen.length-1?ordenExamen[i+1]:null;}
  function iniciar(api){
    const doc=api.document,win=api.window,el=id=>doc.getElementById(id),body=el('aptusPreferencesBody');
    if(!body)return null;
    const create=(tag,text,cls)=>{const n=doc.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;};
    body.className='aptus-preferences-body';
    const appearance=el('aptusConfigColors')||body,prefill=el('aptusConfigPrefill')||body;
    const themeLabel=create('label','Diseño y colores','aptus-pref-field'),theme=doc.createElement('select');theme.id='aptusPrefTema';
    for(const [value,text]of [['clinico','Clínico'],['azul','Azul profesional'],['grafito','Grafito'],['personalizado','Personalizado']]){const option=create('option',text);option.value=value;theme.appendChild(option);}
    themeLabel.appendChild(theme);appearance.appendChild(themeLabel);
    const custom=create('div',null,'aptus-custom-colors');custom.id='aptusCustomColors';const colorInputs={};
    for(const [key,id,title]of [['principal','cl_color1','Color principal'],['acento','cl_color2','Color de acento']]){const label=create('label',title,'aptus-pref-field'),input=doc.createElement('input');input.type='color';input.id=id;label.appendChild(input);custom.appendChild(label);colorInputs[key]=input;}
    appearance.appendChild(custom);
    const preview=create('div',null,'aptus-theme-preview');preview.setAttribute('aria-label','Muestra del encabezado, no es una valoración');preview.appendChild(create('strong','Valoración preoperatoria'));preview.appendChild(create('span','Muestra del diseño del informe'));appearance.appendChild(preview);
    const warning=create('p',null,'aptus-appearance-warning');warning.setAttribute('role','status');appearance.appendChild(warning);
    prefill.appendChild(create('p','Los botones solo completan campos vacíos cuando usted los pulsa.','aptus-config-help'));
    const enabled=doc.createElement('input');enabled.type='checkbox';enabled.id='aptusPrefEnabled';
    const switchLabel=create('label',null,'aptus-pref-switch');switchLabel.appendChild(enabled);switchLabel.appendChild(create('span','Activar plantillas de llenado rápido'));prefill.appendChild(switchLabel);
    const editDetails=create('details',null,'aptus-pref-editors');editDetails.id='aptusPrefEditors';const summary=create('summary','Editar textos de prellenado');editDetails.appendChild(summary);prefill.appendChild(editDetails);
    editDetails.appendChild(create('p','Revise los textos y aplíquelos únicamente a hallazgos que haya comprobado.','aptus-config-help'));
    const editors={};
    for(const [id,title]of regiones){const label=create('label',title,'aptus-pref-field'),input=doc.createElement('textarea');input.rows=2;input.maxLength=4000;input.id='aptusPref_'+id;label.appendChild(input);editDetails.appendChild(label);editors[id]=input;}
    const negativeLabel=create('label','Texto para el botón de antecedentes','aptus-pref-field'),negative=doc.createElement('input');negative.maxLength=4000;negative.id='aptusPrefNegacion';negativeLabel.appendChild(negative);editDetails.appendChild(negativeLabel);
    const footer=create('div',null,'aptus-config-footer');footer.id='aptusConfigFooter';
    const status=create('p',null,'aptus-pref-status');status.setAttribute('role','status');status.setAttribute('aria-live','polite');status.setAttribute('aria-atomic','true');footer.appendChild(status);
    const save=create('button','Guardar configuración','btn aptus-pref-save');save.type='button';save.id='aptusConfigSave';footer.appendChild(save);body.parentNode.appendChild(footer);
    function informar(texto,tipo){
      status.textContent=texto;
      status.classList.toggle('aptus-save-success',tipo==='ok');
      status.classList.toggle('aptus-save-error',tipo==='error');
      save.classList.toggle('aptus-saved',tipo==='ok');
      save.textContent=tipo==='ok'?'Guardado ✓':'Guardar configuración';
    }
    function editar(){if(save.classList.contains('aptus-saved'))informar('Hay cambios sin guardar.');}
    const toolbar=create('div',null,'aptus-quickfill');
    const normal=create('button','Completar examen normal','btn-mini');normal.type='button';toolbar.appendChild(normal);
    toolbar.appendChild(create('span','Solo campos vacíos. Revise antes de firmar.'));
    const result=create('span');result.setAttribute('role','status');toolbar.appendChild(result);
    const examField=el('ef_gen')?.parentElement;examField?.parentNode.insertBefore(toolbar,examField);
    const buttons=[];
    for(const id of antecedentes){const field=el(id);if(!field)continue;const button=create('button','Niega','btn-mini aptus-denies');button.type='button';button.title='Completar este antecedente solo si está vacío';field.parentNode.appendChild(button);buttons.push(button);button.onclick=()=>llenar([field]);}
    let token='',config=defecto(),temaExplicito=false,customExplicito=false,draftDirty=false;
    const firma=s=>s?s.uid+':'+s.generacion:'';
    function draft(){return {...config,tema:theme.value,personalizado:Theme.personalizado({principal:colorInputs.principal.value,acento:colorInputs.acento.value})};}
    function previewTheme(){
      const candidate=draft(),m=Theme.modelo(candidate);custom.hidden=theme.value!=='personalizado';
      preview.setAttribute('style','background:'+m.header+';color:'+m.foreground+';border-bottom:4px solid '+m.acento);
      const changed=Theme.key(config)!==Theme.key(candidate);
      warning.classList.toggle('aptus-warning-active',changed&&!!api.firmada?.());
      warning.textContent=changed&&api.firmada?.()?'Al guardar este cambio se retirará la firma actual. Tendrá que firmar la valoración de nuevo.':'Los colores se aplican a todo el informe al guardar. Los niveles de riesgo conservan sus colores.';
    }
    function estadoVisual(){Theme.aplicar(doc,config);doc.documentElement.setAttribute('data-aptus-note-theme',config.tema);toolbar.hidden=!config.habilitadas||!token;for(const b of buttons)b.hidden=toolbar.hidden;previewTheme();}
    function cargarColores(){theme.value=config.tema;colorInputs.principal.value=config.personalizado.principal;colorInputs.acento.value=config.personalizado.acento;previewTheme();}
    theme.onchange=()=>{editar();draftDirty=true;previewTheme();};for(const input of Object.values(colorInputs))input.oninput=()=>{editar();draftDirty=true;previewTheme();};
    enabled.onchange=()=>{editar();editDetails.open=enabled.checked;};for(const field of [...Object.values(editors),negative])field.addEventListener('input',editar);
    function reset(){token='';config=defecto();temaExplicito=false;customExplicito=false;draftDirty=false;editDetails.open=false;enabled.checked=false;theme.value='clinico';colorInputs.principal.value=config.personalizado.principal;colorInputs.acento.value=config.personalizado.acento;for(const input of Object.values(editors))input.value='';negative.value='';informar('');result.textContent='';estadoVisual();}
    function actualizarSesion(){
      const session=api.sesion(),next=firma(session);if(next===token)return;
      reset();if(!session)return;token=next;
      const loaded=cargar(api.almacenamiento,session.uid);temaExplicito=!!loaded.temaExplicito;customExplicito=!!loaded.customExplicito;config=Theme.migrar(loaded.config,api.legado?.()||{},temaExplicito,customExplicito);cargarColores();
      theme.value=config.tema;enabled.checked=config.habilitadas;negative.value=config.negacion;for(const [id]of regiones)editors[id].value=config.examen[id];
      status.textContent=loaded.error?'No se pudieron recuperar preferencias válidas. Las plantillas están desactivadas. Revise y guarde para continuar.':'';
      estadoVisual();
    }
    function vigente(){
      const session=api.sesion();
      if(!session||firma(session)!==token){actualizarSesion();informar('La sesión cambió. Abra Configuración de la valoración de nuevo.','error');return null;}
      return session;
    }
    function llenar(fields){
      if(!vigente()||!config.habilitadas)return;
      const texts=Object.fromEntries(fields.map(field=>[field.id,config.examen[field.id]??config.negacion]));
      const changed=aplicarVacios(fields,texts);
      if(changed.length){api.cambio();result.textContent=changed.length+' campo(s) completado(s). Revise el contenido.';}
      else result.textContent='No se reemplazó ningún texto: los campos ya tienen contenido o la plantilla está vacía.';
    }
    normal.onclick=()=>llenar(regiones.map(([id])=>el(id)).filter(Boolean));
    save.onclick=()=>{
      const session=vigente();if(!session)return;
      const next=validar({version:1,tema:theme.value,personalizado:draft().personalizado,habilitadas:enabled.checked,examen:Object.fromEntries(regiones.map(([id])=>[id,editors[id].value])),negacion:negative.value});
      if(!next){status.textContent='Revise los textos: máximo 4000 caracteres por campo.';return;}
      const cambioColor=Theme.key(config)!==Theme.key(next);
      if(cambioColor&&api.firmada?.()&&!(api.confirmarCambio?api.confirmarCambio():win.confirm('Cambiar la apariencia retirará la firma actual. ¿Guardar?'))){status.textContent='Cambio cancelado. La apariencia y la firma actuales se conservan.';return;}
      if(!vigente())return;
      try{api.almacenamiento.setItem(clave(session.uid),JSON.stringify(next));}
      catch(_){informar('No se pudo guardar. Se conserva la configuración anterior.','error');return;}
      config=next;temaExplicito=true;customExplicito=true;draftDirty=false;estadoVisual();
      if(cambioColor)api.apariencia?.();informar('✓ Configuración guardada en este navegador.','ok');
    };
    for(const id of ordenExamen)el(id)?.addEventListener('keydown',e=>{
      if(e.defaultPrevented||e.key!=='Enter'||e.shiftKey||e.ctrlKey||e.metaKey||e.altKey||e.isComposing||!api.sesion())return;
      e.preventDefault();if(e.repeat)return;
      let next=siguienteExamen(id);
      while(next){const target=el(next);if(target&&!target.disabled&&!target.readOnly&&(!target.getClientRects||target.getClientRects().length)){target.focus();return;}next=siguienteExamen(next);}
    });
    win.addEventListener('storage',e=>{const s=api.sesion();if(s&&e.key===clave(s.uid)){const previo=Theme.key(config);token='';actualizarSesion();if(previo!==Theme.key(config))api.apariencia?.();}});
    function actualizarLegado(){
      if(!vigente()||customExplicito||draftDirty)return;
      const next=Theme.migrar(config,api.legado?.()||{},temaExplicito,false);
      if(Theme.key(config)!==Theme.key(next)&&api.firmada?.())return;
      config=next;cargarColores();estadoVisual();
    }
    reset();actualizarSesion();
    return {reset,actualizarSesion,actualizarLegado,abrir:()=>{actualizarSesion();},guardar:()=>save.onclick()};
  }
  return {defecto,validar,cargar,aplicarVacios,siguienteExamen,iniciar,clave};
});
