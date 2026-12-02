/* P1451-A: navegación visual; conserva nodos, formularios y autorización existentes. */
(function(root,factory){
  'use strict';
  if(typeof module==='object'&&module.exports) module.exports=factory();
  else root.AptusNavigation=factory();
})(typeof window!=='undefined'?window:this,function(){
  'use strict';
  function crearEstado(){
    let vista='valoracion',abierto=false;
    const validas=new Set(['valoracion','pacientes','cuenta','pagos','perfil','firma','preferencias','ayuda','recorrido','buzon','referidos']);
    return {get vista(){return vista;},get abierto(){return abierto;},
      navegar(v,movil){if(!validas.has(v))throw Error('Seccion desconocida');vista=v;if(movil)abierto=false;},
      menu(valor){abierto=!!valor;},reset(){vista='valoracion';abierto=false;}};
  }
  function vencimientoBreve(valor){
    const d=new Date(valor);if(!Number.isFinite(d.getTime())) return null;
    const offset=-d.getTimezoneOffset(),a=Math.abs(offset);
    return {fecha:new Intl.DateTimeFormat('es-GT',{day:'numeric',month:'short',year:'numeric'}).format(d),
      hora:new Intl.DateTimeFormat('es-GT',{hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(d),
      zona:'UTC'+(offset<0?'-':'+')+String(Math.floor(a/60)).padStart(2,'0')+':'+String(a%60).padStart(2,'0')};
  }
  // P1464-A.4: conservar los nodos y animar la altura, no retirar el contenido de golpe.
  function crearAcordeon({grupos,reducido=()=>false}){
    const estados=new Map(grupos.filter(Boolean).map(g=>[g,{objetivo:!!g.open,animacion:null,turno:0}]));
    function terminar(g,s){
      g.open=s.objetivo;g.style.removeProperty('height');g.style.removeProperty('overflow');
      const content=g.querySelector('.aptus-account-submenu');if(content)content.inert=!s.objetivo;
      g.querySelector('summary')?.setAttribute('aria-expanded',String(s.objetivo));
    }
    function cambiar(g,abrir,animar=true){
      const s=estados.get(g);if(!s)return;
      if(s.objetivo===abrir&&!s.animacion&&g.open===abrir)return;
      const inicio=g.getBoundingClientRect().height;
      s.turno++;const turno=s.turno;
      if(s.animacion){s.animacion.onfinish=null;s.animacion.cancel();s.animacion=null;}
      s.objetivo=abrir;
      const summary=g.querySelector('summary'),content=g.querySelector('.aptus-account-submenu');
      summary?.setAttribute('aria-expanded',String(abrir));
      if(content){content.inert=!abrir;if(!abrir&&content.contains(g.ownerDocument?.activeElement))summary?.focus({preventScroll:true});}
      if(!animar||reducido()||typeof g.animate!=='function'){terminar(g,s);return;}
      // Los dos paneles permanecen en el flujo durante el intercambio; sin salto intermedio.
      g.open=true;g.style.removeProperty('height');g.style.overflow='hidden';
      const fin=abrir?g.getBoundingClientRect().height:summary.getBoundingClientRect().height;
      if(Math.abs(inicio-fin)<1){terminar(g,s);return;}
      g.style.height=inicio+'px';
      const a=g.animate([{height:inicio+'px'},{height:fin+'px'}],{duration:210,easing:'cubic-bezier(.2,.8,.2,1)',fill:'both'});s.animacion=a;
      a.onfinish=()=>{if(turno!==s.turno)return;s.animacion=null;terminar(g,s);a.cancel();};
    }
    function abrir(g,animar=true){for(const other of estados.keys())if(other!==g)cambiar(other,false,animar);cambiar(g,true,animar);}
    function alternar(g){const s=estados.get(g);if(!s)return;if(s.objetivo)cambiar(g,false);else abrir(g);}
    function finalizar(){for(const [g,s] of estados){s.turno++;if(s.animacion){s.animacion.onfinish=null;s.animacion.cancel();s.animacion=null;}terminar(g,s);}}
    function cerrarTodo(){for(const g of estados.keys())cambiar(g,false,false);}
    return {abrir,alternar,finalizar,cerrarTodo};
  }

  function prepararSubmenu(doc,contenido){
    if(!contenido||contenido.firstElementChild?.classList.contains('aptus-submenu-inner'))return;
    const interior=doc.createElement('div');interior.className='aptus-submenu-inner';
    while(contenido.firstChild)interior.appendChild(contenido.firstChild);
    contenido.appendChild(interior);
  }
  function accesoSubmenus(grupos,expandido,movil){
    for(const grupo of grupos.filter(Boolean)){
      const contenido=grupo.querySelector('.aptus-account-submenu');
      if(contenido)contenido.inert=(!movil&&!expandido)||!grupo.open||grupo.querySelector('summary')?.getAttribute('aria-expanded')==='false';
    }
  }

  function iniciar(api){
    const doc=api.document,win=api.window,estado=crearEstado();
    const el=id=>doc.getElementById(id),movil=()=>win.matchMedia('(max-width: 800px)').matches;
    const paneles={pacientes:'libModal',cuenta:'authModal',pagos:'paywallModal',perfil:'perfilModal',preferencias:'aptusPreferencesModal',recorrido:'aptusRecorrido',buzon:'aptusBuzon',referidos:'aptusReferidos'};
    const shell=el('aptusShell'),main=el('aptusMain'),clinical=doc.querySelector('.wrap');
    if(!shell||!main||!clinical||el('aptusClinical'))return;
    clinical.id='aptusClinical';main.appendChild(clinical);
    const trial=el('trialBar');if(trial)main.insertBefore(trial,clinical);
    for(const [vista,id]of Object.entries(paneles)){
      const panel=el(id);if(!panel)throw Error('Falta seccion '+id);
      panel.classList.remove('modal-bg','open');panel.classList.add('aptus-section','aptus-view-hidden');
      panel.removeAttribute('onclick');panel.setAttribute('aria-label',el('aptusNav_'+vista)?.textContent||vista);
      const card=panel.firstElementChild;card.classList.remove('modal');card.classList.add('aptus-page-card');
      for(const prop of ['width','max-width','height','max-height','overflow-y'])card.style.removeProperty(prop);
      const cerrar=card.querySelector('.modal-head button');
      if(cerrar){cerrar.textContent='Volver a valoración';cerrar.title='Volver a valoración';cerrar.classList.add('aptus-back');}
      main.appendChild(panel);
    }
    const ayuda=el('aptusAyuda');main.appendChild(ayuda);
    const admin=el('menuAdmin');if(admin)el('aptusAdminSlot').appendChild(admin);
    const quick=el('btnQuickSave');if(quick){el('aptusSaveSlot').appendChild(quick);quick.className='btn btn-save';quick.textContent='Guardar';quick.title='Guardar valoración en la biblioteca (Ctrl+S)';quick.onclick=()=>api.guardar();}
    const datos=doc.createElement('details');datos.id='aptusAccountDetails';
    const sum=doc.createElement('summary');sum.textContent='Detalles de la cuenta';datos.appendChild(sum);
    const uid=el('authUid');uid.parentNode.insertBefore(datos,uid);datos.appendChild(uid);
    const exacto=doc.createElement('p');exacto.id='aptusExactExpiry';exacto.className='hint';datos.appendChild(exacto);
    const vincular=doc.querySelector('button[onclick="aptusGoogleVincular()"]');
    if(vincular)datos.appendChild(vincular.parentElement);
    const label=el('authUserEmail').previousElementSibling;if(label)label.remove();
    const cabecera=el('authModal').querySelector('.modal-head span');if(cabecera)cabecera.textContent='Mi cuenta';
    const logout=el('authModal').querySelector('button[onclick="authLogout()"]');if(logout)logout.style.display='none';
    const gruposMenu=[el('aptusCuentaGrupo'),el('aptusAyudaGrupo')];
    for(const grupo of gruposMenu)prepararSubmenu(doc,grupo?.querySelector('.aptus-account-submenu'));
    const acordeon=crearAcordeon({grupos:gruposMenu,reducido:()=>win.matchMedia('(prefers-reduced-motion: reduce)').matches});
    function dibujar(){
      const small=movil();shell.classList.toggle('aptus-menu-open',estado.abierto);
      el('aptusMenuToggle').setAttribute('aria-expanded',String(estado.abierto));
      el('aptusMenuToggle').setAttribute('aria-label',estado.abierto?'Compactar menú':'Ampliar menú');
      el('aptusSidebar').inert=small&&!estado.abierto;
      accesoSubmenus(gruposMenu,estado.abierto,small);
      el('aptusBackdrop').hidden=!(small&&estado.abierto);
      clinical.classList.toggle('aptus-view-hidden',estado.vista!=='valoracion');
      for(const [vista,id]of Object.entries(paneles)){
        el(id).classList.toggle('aptus-view-hidden',estado.vista!==vista);
        el(id).classList.remove('open');
      }
      ayuda.classList.toggle('aptus-view-hidden',estado.vista!=='ayuda');
      if(trial)trial.classList.toggle('aptus-view-hidden',estado.vista!=='valoracion');
      for(const b of doc.querySelectorAll('[data-aptus-view]')){
        const active=b.dataset.aptusView===estado.vista;
        if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
      }
      const actions=el('aptusDocumentActions');if(actions){actions.inert=estado.vista!=='valoracion';if(actions.inert)actions.open=false;actions.querySelector('summary').setAttribute('aria-disabled',String(actions.inert));}
      const sign=el('aptusSignButton');if(sign)sign.disabled=estado.vista!=='valoracion';
      const pdf=el('aptusPrintButton');if(pdf)pdf.disabled=estado.vista!=='valoracion';
    }
    function mostrar(vista,focus=true){
      if(!api.usuario()){api.mostrarAcceso();return;}
      if(vista==='firma'){mostrar('valoracion',false);api.abrir('firma');return;}
      if(['cuenta','perfil','firma','preferencias','referidos'].includes(vista)&&el('aptusCuentaGrupo'))acordeon.abrir(el('aptusCuentaGrupo'));
      if(['ayuda','recorrido','buzon'].includes(vista)&&el('aptusAyudaGrupo'))acordeon.abrir(el('aptusAyudaGrupo'));
      estado.navegar(vista,movil());if(vista==='valoracion'&&!movil())estado.menu(false);dibujar();
      if(focus){const target=vista==='valoracion'?clinical:(vista==='ayuda'?ayuda:el(paneles[vista]));
        target.setAttribute('tabindex','-1');target.focus({preventScroll:true});}
    }
    function menu(abrir,focus=true){if(!abrir)acordeon.finalizar();estado.menu(abrir);dibujar();if(movil()&&focus){if(abrir)el('aptusNav_valoracion').focus();else el('aptusMenuToggle').focus();}}
    el('aptusMenuToggle').onclick=()=>menu(!estado.abierto);
    for(const id of ['aptusCuentaGrupo','aptusAyudaGrupo']){
      const grupo=el(id);grupo?.querySelector('summary').addEventListener('click',e=>{
        e.preventDefault();if(!movil()&&!estado.abierto)menu(true,false);acordeon.alternar(grupo);
      });
    }
    el('aptusBackdrop').onclick=()=>menu(false);
    for(const b of doc.querySelectorAll('[data-aptus-view]'))b.onclick=()=>{
      const vista=b.dataset.aptusView;
      if(['valoracion','ayuda','recorrido','buzon','referidos'].includes(vista))mostrar(vista);else api.abrir(vista);
    };
    el('aptusNewPatient').onclick=()=>api.nuevo();
    el('aptusLogout').onclick=()=>api.salir();
    doc.addEventListener('keydown',e=>{
      if(!movil()||!estado.abierto)return;
      if(e.key==='Escape'){e.preventDefault();menu(false);}
      if(e.key==='Tab'){
        const buttons=[...el('aptusSidebar').querySelectorAll('button')].filter(b=>!b.disabled&&b.getClientRects().length);
        const primero=buttons[0],ultimo=buttons[buttons.length-1];
        if(e.shiftKey&&doc.activeElement===primero){e.preventDefault();ultimo?.focus();}
        else if(!e.shiftKey&&doc.activeElement===ultimo){e.preventDefault();primero?.focus();}
      }
    });
    win.matchMedia('(max-width: 800px)').addEventListener('change',()=>menu(!movil(),false));
    function cuenta(){
      if(!api.usuario())return;
      const s=api.cuenta();
      el('aptusExactExpiry').textContent=s.vencimiento?'Vencimiento exacto: '+s.exacto:'';
      if(s.pagoUnico&&s.vencimiento){
        const breve=vencimientoBreve(s.vencimiento),mem=el('authMembresia');
        if(breve){
          mem.replaceChildren();
          const status=doc.createElement('p');status.className='aptus-access-status';status.textContent=s.activa?'Acceso activo':'Acceso vencido';mem.appendChild(status);
          const fecha=doc.createElement('p');fecha.textContent='Vence el '+breve.fecha+' · '+breve.hora;mem.appendChild(fecha);
          const zona=doc.createElement('p');zona.className='hint';zona.textContent='Hora local · '+breve.zona;mem.appendChild(zona);
          const auto=doc.createElement('p');auto.className='hint';auto.textContent=s.autoAutorizada?'Renovación automática: autorización TEST registrada':'Renovación automática desactivada';mem.appendChild(auto);
          const renovar=doc.createElement('button');renovar.type='button';renovar.className='btn btn-pdf';renovar.textContent='Renovar acceso';renovar.onclick=()=>api.abrir('pagos');mem.appendChild(renovar);
        }
      }
    }
    function reset(){el('firmaModal').classList.remove('open');el('firmaModal').setAttribute('aria-hidden','true');el('firmaPwd').value='';estado.reset();datos.open=false;acordeon.cerrarTodo();dibujar();}
    estado.menu(false);dibujar();cuenta();
    return {mostrar,menu,cuenta,reset,get vista(){return estado.vista;}};
  }
  return {crearEstado,vencimientoBreve,crearAcordeon,prepararSubmenu,accesoSubmenus,iniciar};
});
