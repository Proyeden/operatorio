'use strict';
window.AptusContrato={asegurar:async function(user,sesionVigente){
 if(!user){showGate();return false;}
 const activo=()=>sesionVigente();
 async function api(method,body){const token=await user.getIdToken();if(!activo())throw Error('La sesión cambió.');const r=await fetch('/api/aptusContrato',{method,cache:'no-store',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(15000)});const d=await r.json();if(!activo())throw Error('La sesión cambió.');if(!r.ok)throw Error(d.error||'No se pudo comprobar la aceptación.');return d;}
 let d;try{d=await api('GET');}catch(e){setStatus(e.message);return false;}if(d.aceptado===true)return true;
 if(document.getElementById('aptusContratoDialog'))return false;
 return new Promise(resolve=>{const previo=document.activeElement,dialog=document.createElement('dialog');dialog.id='aptusContratoDialog';
 if(!document.getElementById('aptusContratoStyle')){const style=document.createElement('style');style.id='aptusContratoStyle';style.textContent=`
#aptusContratoDialog{box-sizing:border-box;width:min(560px,calc(100vw - 32px))!important;max-height:calc(100dvh - 40px)!important;margin:auto;padding:0!important;border:1px solid #d9e5e9!important;border-radius:18px!important;box-shadow:0 24px 72px #0b293d40!important;font-family:inherit;color:#15394c!important}
#aptusContratoDialog::backdrop{background:rgba(12,37,54,.48);backdrop-filter:blur(3px)}
#aptusContratoDialog h2{padding:28px 28px 0;margin:0!important;font-size:23px;line-height:1.25;letter-spacing:-.3px;color:#12364a}
#aptusContratoDialog .contrato-intro{margin:10px 28px 22px;color:#506878;font-size:14px;line-height:1.6}
#aptusContratoDialog ul{list-style:none;margin:0 28px;padding:0;border:1px solid #dce7eb;border-radius:11px;overflow:hidden;background:#fff}
#aptusContratoDialog li{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:12px;margin:0!important;padding:14px 16px;border-bottom:1px solid #e6edf0}
#aptusContratoDialog li:last-child{border-bottom:0}
#aptusContratoDialog a{color:#116d79;text-decoration:none}
#aptusContratoDialog a:hover{text-decoration:underline}
#aptusContratoDialog a:focus-visible,#aptusContratoDialog button:focus-visible,#aptusContratoDialog input:focus-visible{outline:3px solid #75cbd1;outline-offset:3px}
#aptusContratoDialog .contrato-doc{display:block;font-size:14px;font-weight:600;line-height:1.4;color:#173b4d}
#aptusContratoDialog .contrato-version{display:block;margin-top:3px;font-size:11px;font-weight:400;color:#708491}
#aptusContratoDialog .contrato-download{font-size:12px;white-space:nowrap;margin:0!important;padding:7px 9px;border-radius:6px;background:#eff6f7}
#aptusContratoDialog label{display:grid;grid-template-columns:19px minmax(0,1fr);align-items:start;gap:10px;margin:22px 28px 0;padding:15px;background:#f2f7f8;border:1px solid #e0eaed;border-radius:10px;font-size:13px;line-height:1.65;color:#334f60;cursor:pointer}
/* Casilla P1468A24: control nativo accesible. */
#aptusContratoDialog label{grid-template-columns:22px minmax(0,1fr);transition:background-color .18s ease,border-color .18s ease}
#aptusContratoDialog label:has(input:checked){background:#edf8f7;border-color:#83bfc0}
#aptusContratoDialog input[type=checkbox]{appearance:none;-webkit-appearance:none;box-sizing:border-box;width:22px;height:22px;margin:2px 0 0;border:1.5px solid #91aab4;border-radius:6px;background-color:#fff;cursor:pointer;transition:background-color .15s ease,border-color .15s ease;flex-shrink:0}
#aptusContratoDialog input[type=checkbox]:hover{border-color:#0e7c85}
#aptusContratoDialog input[type=checkbox]:checked{background-color:#0e7c85;border-color:#0e7c85;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='m6 12 4 4 8-8' fill='none' stroke='white' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");background-position:center;background-repeat:no-repeat;background-size:19px}
#aptusContratoDialog input[type=checkbox]:disabled{opacity:.65;cursor:wait}
@media(prefers-reduced-motion:reduce){#aptusContratoDialog label,#aptusContratoDialog input[type=checkbox]{transition:none}}
@media(forced-colors:active){#aptusContratoDialog input[type=checkbox]{appearance:auto;-webkit-appearance:auto;background-image:none}}
#aptusContratoDialog [role=status]{margin:10px 28px 0;font-size:13px;line-height:1.5;color:#8b3b29}
#aptusContratoDialog [role=status]:empty{display:none}
#aptusContratoDialog .contrato-actions{display:flex!important;justify-content:space-between!important;align-items:center;gap:12px!important;margin:24px 0 0!important;padding:18px 28px;border-top:1px solid #e3ebee;background:#fbfcfc}
#aptusContratoDialog button{font-family:inherit;font-size:13px;font-weight:600;line-height:1.3;padding:11px 17px!important;border-radius:8px!important;min-height:42px}
#aptusContratoDialog .contrato-cancel{background:transparent;border:1px solid transparent!important;color:#506b7a}
#aptusContratoDialog .contrato-confirm{background:#0e7c85!important;border:1px solid #0e7c85!important;color:#fff!important}
#aptusContratoDialog .contrato-confirm:disabled{background:#dfe9eb!important;border-color:#dfe9eb!important;color:#81969f!important;cursor:not-allowed!important}
@media(max-width:480px){#aptusContratoDialog h2{padding:23px 20px 0;font-size:21px}#aptusContratoDialog .contrato-intro{margin:10px 20px 18px}#aptusContratoDialog ul{margin:0 20px}#aptusContratoDialog label{margin:18px 20px 0;padding:12px}#aptusContratoDialog li{padding:12px;gap:8px}#aptusContratoDialog .contrato-actions{padding:16px 20px}#aptusContratoDialog [role=status]{margin:10px 20px 0}}
`;document.head.append(style);}
dialog.style.cssText='width:min(520px,calc(100vw - 40px));max-height:85vh;overflow:auto;border:1px solid #c9dce2;border-radius:14px;padding:24px;color:#14364a;background:white;box-shadow:0 16px 60px #10263a55';
 const heading=document.createElement('h2');heading.textContent='Antes de contratar su plan';heading.style.marginTop='0';dialog.append(heading);
 const intro=document.createElement('p');intro.className='contrato-intro';intro.textContent='Para contratar un plan de APTUS, debe conocer y aceptar sus condiciones de uso. Revise los documentos y marque la casilla para continuar.';dialog.append(intro);
 const list=document.createElement('ul');for(const doc of d.documentos){const li=document.createElement('li'),a=document.createElement('a');a.className='contrato-doc';a.textContent=doc.titulo;const version=document.createElement('span');version.className='contrato-version';version.textContent='Versión '+doc.version;a.append(version);a.href='/legal/#'+doc.id;a.target='_blank';a.rel='noopener';const exact=document.createElement('a');exact.className='contrato-download';exact.textContent='↓ Descargar';exact.setAttribute('aria-label','Descargar '+doc.titulo+' versión '+doc.version);exact.href=doc.url;exact.download=doc.id+'-v'+doc.version+'.txt';exact.style.marginLeft='12px';li.append(a,exact);li.style.marginBottom='10px';list.append(li);}dialog.append(list);
 const label=document.createElement('label'),check=document.createElement('input');check.type='checkbox';check.checked=false;const consent=document.createElement('span');consent.textContent=(' Acepto los Términos y Condiciones y la Política de Devoluciones, y declaro haber sido informado de las políticas de Privacidad y Eliminación de Datos.');label.append(check,consent);dialog.append(label);
 const status=document.createElement('p');status.setAttribute('role','status');dialog.append(status);
 const actions=document.createElement('div');actions.className='contrato-actions';actions.style.cssText='display:flex;justify-content:space-between;gap:12px;margin-top:20px';const cancel=document.createElement('button'),confirm=document.createElement('button');cancel.type=confirm.type='button';cancel.className='contrato-cancel';confirm.className='contrato-confirm';cancel.textContent='Ahora no';confirm.textContent='Aceptar y continuar';confirm.disabled=true;for(const b of [cancel,confirm])b.style.cssText='padding:10px 16px;border:1px solid #0e7c85;border-radius:7px;cursor:pointer';confirm.style.background='#0e7c85';confirm.style.color='white';actions.append(cancel,confirm);dialog.append(actions);
 let busy=false,done=false;function finish(ok){if(done)return;done=true;dialog.close();dialog.remove();if(previo?.isConnected)previo.focus();resolve(ok&&activo());}cancel.onclick=()=>finish(false);dialog.addEventListener('cancel',e=>{e.preventDefault();if(!busy)finish(false);});check.onchange=()=>{confirm.disabled=!check.checked||busy;};confirm.onclick=async()=>{if(busy||!check.checked||!activo())return;busy=true;confirm.disabled=cancel.disabled=check.disabled=true;status.textContent='Guardando su aceptación…';try{const r=await api('POST',{acepto:true,paqueteId:d.paqueteId});if(r.aceptado!==true)throw Error('No se confirmó la aceptación.');finish(true);}catch(e){status.textContent=e.message;busy=false;cancel.disabled=check.disabled=false;confirm.disabled=!check.checked;}};
 document.body.append(dialog);dialog.showModal();cancel.focus();
 });
}};
