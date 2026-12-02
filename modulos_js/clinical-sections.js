/* P1458-A.2: conserva controles y datos; solo agrupa y presenta su estado. */
(function(root,factory){
  'use strict';
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.AptusClinicalSections=factory();
})(typeof window!=='undefined'?window:this,function(){
  'use strict';
  // Sección que ocupa mayor espacio visible debajo del índice fijo.
  function seccionVisible(rects,top,bottom){
    if(!Number.isFinite(top)||!Number.isFinite(bottom)||bottom<=top)return -1;
    let chosen=-1,best=0,distance=Infinity;const center=(top+bottom)/2;
    rects.forEach((r,i)=>{
      const end=r.bottom??r.top+r.height;
      const visible=Math.max(0,Math.min(end,bottom)-Math.max(r.top,top));
      const near=Math.abs((Math.max(r.top,top)+Math.min(end,bottom))/2-center);
      if(visible>best||(visible>0&&visible===best&&near<distance)){chosen=i;best=visible;distance=near;}
    });
    return chosen;
  }
  function iniciar(api){
    const doc=api.document,win=api.window,pane=doc.getElementById('formPane');
    if(!pane)return null;
    const cards=[...pane.children].filter(n=>n.classList.contains('card'));
    const groups=[];
    const index=doc.createElement('nav');index.className='aptus-section-index';index.setAttribute('aria-label','Índice de la valoración');
    const label=doc.createElement('label');label.textContent='Ir a sección ';
    const select=doc.createElement('select');select.setAttribute('aria-label','Ir a sección de la valoración');label.appendChild(select);
    const total=doc.createElement('span');total.className='aptus-section-overview';
    index.appendChild(label);index.appendChild(total);pane.insertBefore(index,pane.firstChild);
    cards.forEach((card,i)=>{
      const heading=[...card.children].find(n=>n.tagName==='H2');if(!heading)return;
      const title=heading.textContent.trim(),content=doc.createElement('div');content.className='aptus-card-content';content.id='aptusSectionBody_'+i;
      while(heading.nextSibling)content.appendChild(heading.nextSibling);
      card.appendChild(content);card.id=card.id||'aptusSection_'+i;
      const button=doc.createElement('button');button.type='button';button.className='aptus-section-toggle';button.setAttribute('aria-controls',content.id);
      const name=doc.createElement('span');name.className='aptus-section-title';name.textContent=title;
      const state=doc.createElement('span');state.className='aptus-section-status';
      button.appendChild(name);button.appendChild(state);heading.replaceChildren(button);
      const option=doc.createElement('option');option.value=card.id;select.appendChild(option);
      const group={card,heading,button,content,state,option,title,index:i};groups.push(group);
      function abrir(value){content.hidden=!value;button.setAttribute('aria-expanded',String(value));}
      group.abrir=abrir;abrir(i<3);
      button.onclick=()=>{abrir(content.hidden);onScroll();};
    });
    function revelar(field){
      const group=groups.find(g=>g.content.contains(field));if(group)group.abrir(true);
      let node=field;
      while(node&&node!==pane){
        if(node.tagName==='DETAILS')node.open=true;
        if(node.classList?.contains('score')){node.classList.remove('collapsed');}
        node=node.parentElement;
      }
    }
    function enfocar(id){
      const field=doc.getElementById(id);if(!field)return;
      revelar(field);field.scrollIntoView({block:'center',behavior:'auto'});field.focus({preventScroll:true});
    }
    select.onchange=()=>{const g=groups.find(x=>x.card.id===select.value);if(g){g.abrir(true);g.heading.scrollIntoView({block:'start',behavior:'auto'});g.button.focus({preventScroll:true});}};
    const advice=doc.createElement('p');advice.className='aptus-scale-advice';
    advice.textContent='Usted decide qué escalas incluir en la nota. En las escalas de factores, una casilla sin marcar significa que el factor está ausente. Los datos numéricos o las clasificaciones pendientes se muestran como indeterminados.';
    const scoreBox=doc.getElementById('scoresBox');scoreBox?.parentNode.insertBefore(advice,scoreBox);
    const scales=[];
    for(const name of api.nombres){
      const card=doc.getElementById('sc_'+name);if(!card)continue;
      const head=card.querySelector('.score-head'),body=card.querySelector('.score-body');
      card.classList.remove('collapsed');head.removeAttribute('onclick');head.onclick=null;head.removeAttribute('tabindex');
      head.setAttribute('role','heading');head.setAttribute('aria-level','3');body.id='aptusScaleBody_'+name;
      const level=doc.createElement('span');level.className='aptus-scale-level';head.querySelector('.score-meta').appendChild(level);
      const missing=doc.createElement('div');missing.className='aptus-scale-missing';card.insertBefore(missing,body);
      const selection=doc.createElement('p');selection.className='aptus-scale-selection';card.insertBefore(selection,body);
      scales.push({name,card,head,body,level,missing,selection});
    }
    function actualizar(){
      const needed=new Map();
      let selectedCount=0,unknownCount=0;
      for(const scale of scales){
        const {name,card,head,level,missing,selection}=scale,items=api.faltantes(name);
        const selected=!!doc.getElementById('inc_'+name)?.checked;
        if(selected){selectedCount++;if(items.length)unknownCount++;for(const item of items)needed.set(item.id,item.label);}
        level.textContent=api.nivel(name);level.className='aptus-scale-level '+api.clase(level.textContent);
        const badge=doc.getElementById('tot_'+name);if(badge)badge.textContent=api.puntaje(name);
        const interpretation=doc.getElementById('interp_'+name);if(interpretation&&items.length)interpretation.textContent='Indeterminado: falta completar '+items.map(x=>x.label).join(', ')+'.';
        missing.replaceChildren();missing.hidden=!items.length;
        if(items.length){
          const prefix=doc.createElement('span');prefix.textContent='Falta completar: ';missing.appendChild(prefix);
          for(const item of items){const link=doc.createElement('button');link.type='button';link.textContent=item.label;link.onclick=()=>enfocar(item.id);missing.appendChild(link);}
        }
        selection.hidden=!selected;
        selection.textContent=(api.definiciones[name]?.items||[]).some(x=>!x.auto)?'Incluida en la nota: las casillas sin marcar se interpretan como factores ausentes.':'Incluida en la nota.';
        for(const item of api.definiciones[name]?.items||[]){
          if(!item.auto)continue;
          const input=doc.getElementById(item.id);if(!input)continue;
          const pending=api.autoFaltantes(item.auto);input.indeterminate=!!pending.length;input.disabled=true;
          const row=input.closest('label');row?.classList.toggle('aptus-auto-pending',!!pending.length);
          if(row){
            row.title=pending.length?'Indeterminado: falta '+pending.map(x=>x.label).join(', '):'';
            const pts=row.querySelector('.pts'),points=api.autoPuntos(item.auto);
            if(pts)pts.textContent=pending.length?'?':points!==null?'+'+points:(item.pts>=0?'+':'')+item.pts;
          }
        }
      }
      // Mínimo de identificación y evaluación, además de dependencias de escalas seleccionadas.
      for(const [id,label]of [['nombre','nombre del paciente'],['fecha','fecha de valoración'],['edad','edad'],['sexo','sexo'],['riesgoq','riesgo quirúrgico']]){
        if(!api.valor(id))needed.set(id,label);
      }
      for(const error of api.laboratorios())needed.set(error.id,error.etiqueta||error.id);
      let pendingGroups=0;
      for(const group of groups){
        const fields=[...group.content.querySelectorAll('input,select,textarea')];
        const missing=[...needed].filter(([id])=>group.content.contains(doc.getElementById(id)));
        const hasData=fields.some(n=>n.type==='checkbox'?n.checked:!n.readOnly&&String(n.value||'').trim());
        const isScores=group.content.contains(scoreBox);
        const pending=missing.length+(isScores?unknownCount:0);if(pending)pendingGroups++;
        const text=isScores?selectedCount+' seleccionada(s)'+(unknownCount?' · '+unknownCount+' indeterminada(s)':''):missing.length?'Pendiente: '+missing.map(x=>x[1]).join(', '):hasData?'Con datos':'Sin datos registrados';
        group.state.textContent=text;group.state.classList.toggle('aptus-section-pending',!!pending);
        group.button.title=group.title+' · '+text;
        group.option.textContent=group.title+' · '+(pending?'Revisar':isScores?selectedCount+' seleccionada(s)':hasData?'Con datos':'Sin datos');
      }
      total.textContent=pendingGroups?'Revisar '+pendingGroups+' sección(es)':'Sin faltantes en los controles revisados';
      total.title='Controles de identificación, laboratorios y escalas seleccionadas. No certifica que la valoración esté completa.';
    }
    let scheduled=false;
    function current(){
      scheduled=false;
      const rect=pane.getBoundingClientRect(),ir=index.getBoundingClientRect();
      const top=Math.max(rect.top,ir.bottom??ir.top+ir.height,parseFloat(win.getComputedStyle(doc.documentElement).getPropertyValue('--aptus-top'))||0)+4;
      const bottom=Math.min(rect.bottom??rect.top+rect.height,win.innerHeight||Infinity);
      const chosen=seccionVisible(groups.map(g=>g.card.getBoundingClientRect()),top,bottom);
      const active=groups[chosen];
      if(active){select.value=active.card.id;for(const g of groups){if(g===active)g.button.setAttribute('data-current','true');else g.button.removeAttribute('data-current');}}
    }
    const onScroll=()=>{if(!scheduled){scheduled=true;win.requestAnimationFrame(current);}};
    pane.addEventListener('scroll',onScroll,{passive:true});win.addEventListener('scroll',onScroll,{passive:true});win.addEventListener('resize',onScroll);
    pane.addEventListener('invalid',e=>revelar(e.target),true);
    pane.addEventListener('input',actualizar);pane.addEventListener('change',actualizar);
    actualizar();current();
    return {actualizar,revelar,enfocar};
  }
  return {iniciar,seccionVisible};
});
