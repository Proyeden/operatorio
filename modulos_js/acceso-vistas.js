'use strict';
(function(){
 const card=document.querySelector('#loginGate > .gate-card'),brand=card?.querySelector('.gate-brand');if(!card||!brand)return;
 const style=document.createElement('style');style.textContent=`
#loginGate{overflow-y:auto;padding:24px 16px;box-sizing:border-box;align-items:safe center}
#loginGate .gate-card{box-sizing:border-box;width:400px;max-width:100%;max-height:none!important;padding:28px!important;margin:auto;border-radius:18px}
#loginGate .gate-sub{display:none}#loginGate .gate-brand{margin-bottom:22px}
#loginGate .auth-title{font-size:23px;font-weight:700;color:#173b4c;margin:0 0 8px;line-height:1.25}
#loginGate .auth-subtitle{font-size:14px;color:#5a7180;line-height:1.6;margin:0 0 24px}
#loginGate .auth-panel[hidden]{display:none!important}
#loginGate .auth-field{display:block;margin:16px 0;text-align:left;font-size:13px;font-weight:600;color:#254557}
#loginGate .auth-field input{display:block;box-sizing:border-box;width:100%;margin-top:7px;padding:12px;border:1px solid #cddde4;border-radius:8px;background:#f9fbfc;font:inherit;font-weight:400;color:#173b4c}
#loginGate button.auth-primary{box-sizing:border-box;display:block;width:100%;padding:12px 16px;border:1px solid #0e7c85;border-radius:8px;background:#0e7c85;color:white;font-family:inherit;font-size:14px;font-weight:600;cursor:pointer;margin-top:20px}
#loginGate button.auth-secondary{box-sizing:border-box;display:block;width:100%;padding:11px 16px;border:1px solid #bdd0d9;border-radius:8px;background:white;color:#254557;font-family:inherit;font-size:13px;cursor:pointer;margin-top:10px}
#loginGate button:disabled{opacity:.55;cursor:wait}
#loginGate button.auth-link{border:0;background:none;color:#0c7380;font:inherit;font-size:13px;text-decoration:underline;cursor:pointer;padding:4px}
#loginGate .auth-switch{border-top:1px solid #e0e9ed;margin-top:22px;padding-top:17px;color:#617987;font-size:13px;text-align:center}
#loginGate .auth-status{font-size:13px;line-height:1.55;margin:14px 0 0;color:#a0352d;text-align:left}
#loginGate .auth-status:empty{display:none}#loginGate .auth-email{font-weight:600;overflow-wrap:anywhere;color:#173b4c}
#loginGate input:focus-visible,#loginGate button:focus-visible{outline:3px solid #90d3d6;outline-offset:2px}
#loginGate .verify-icon{width:52px;height:52px;display:grid;place-items:center;border-radius:14px;background:#e8f5f5;color:#0e7c85;font-size:26px;margin:0 auto 20px}
@media screen and (max-width:480px){
  #loginGate{padding:12px 16px;align-items:flex-start;overflow-y:auto}
  #loginGate > .gate-card{width:100%;min-width:0;margin:auto;padding:18px!important;border-radius:14px}
  #loginGate .gate-brand{margin-bottom:14px}
  #loginGate .aptus-logo-login{max-width:210px;margin-bottom:0}
  #loginGate .auth-title{font-size:21px}
  #loginGate .auth-subtitle{margin-bottom:14px}
  #loginGate .auth-field{margin:12px 0}
  #loginGate .auth-field input{min-width:0;font-size:16px}
  #loginGate .auth-switch{margin-top:14px;padding-top:12px}
}
`;document.head.append(style);
 const login=document.createElement('section');login.className='auth-panel';login.id='aptusLoginVista';
 while(brand.nextSibling)login.append(brand.nextSibling);card.append(login);
 const title=document.createElement('h1');title.className='auth-title';title.textContent='Inicie sesión';const intro=document.createElement('p');intro.className='auth-subtitle';intro.textContent='Ingrese para continuar con su cuenta de APTUS.';login.prepend(title,intro);
 const oldCreate=document.getElementById('gateCrearCuenta');oldCreate?.remove();const oldVerify=document.getElementById('gateVerificacion');oldVerify?.remove();
 const footer=login.querySelector('.gate-foot');if(footer)footer.hidden=true;
 const switcher=document.createElement('p');switcher.className='auth-switch';switcher.append(document.createTextNode('¿Aún no tiene cuenta? '));const go=document.createElement('button');go.type='button';go.className='auth-link';go.textContent='Crear cuenta';go.onclick=()=>show('registro');switcher.append(go);login.append(switcher);
 const reg=document.createElement('section');reg.id='aptusRegistroVista';reg.className='auth-panel';reg.hidden=true;
 reg.innerHTML='<h1 class="auth-title">Cree su cuenta</h1><p class="auth-subtitle">Use su correo y elija una contraseña para comenzar en APTUS.</p><form id="aptusRegistroForm"><label class="auth-field">Correo electrónico<input id="aptusRegistroEmail" type="email" autocomplete="email" required></label><label class="auth-field">Contraseña<input id="aptusRegistroPass" type="password" autocomplete="new-password" minlength="6" required aria-describedby="aptusClaveAyuda"></label><p id="aptusClaveAyuda" style="font-size:12px;color:#617987;margin:-8px 0 12px">Al menos 6 caracteres.</p><label class="auth-field">Confirmar contraseña<input id="aptusRegistroConfirm" type="password" autocomplete="new-password" minlength="6" required></label><p id="aptusRegistroStatus" class="auth-status" role="status"></p><button class="auth-primary" id="aptusCrearConfirm" type="submit">Crear cuenta</button></form><p class="auth-switch">¿Ya tiene cuenta? <button type="button" class="auth-link" id="aptusVolverLogin">Iniciar sesión</button></p>';
 const verify=document.createElement('section');verify.id='aptusVerificarVista';verify.className='auth-panel';verify.hidden=true;
 verify.innerHTML='<div class="verify-icon" aria-hidden="true">✉</div><h1 class="auth-title">Verifique su correo</h1><p class="auth-subtitle">Abra el enlace de verificación enviado a <span class="auth-email" id="aptusVerificarEmail"></span>. Después vuelva aquí para continuar.</p><p id="aptusVerificarStatus" class="auth-status" role="status"></p><button type="button" id="aptusYaVerificado" class="auth-primary">Ya verifiqué mi correo</button><button type="button" id="gateReenviar" class="auth-secondary">Reenviar correo</button><p class="auth-switch"><button type="button" id="aptusCambiarCuenta" class="auth-link">Volver al inicio de sesión</button></p>';
 card.append(reg,verify);let view='login',creating=false;
 function show(v){view=v;login.hidden=v!=='login';reg.hidden=v!=='registro';verify.hidden=v!=='verificar';if(v==='verificar')document.getElementById('aptusVerificarEmail').textContent=FB.auth?.currentUser?.email||FB.user?.email||'su dirección';if(v!=='registro'){document.getElementById('aptusRegistroPass').value='';document.getElementById('aptusRegistroConfirm').value='';}const target=v==='registro'?'aptusRegistroEmail':v==='verificar'?'aptusYaVerificado':'gateEmail';document.getElementById(target)?.focus();}
 const oldMsg=gateMsg;gateMsg=function(text,ok){if(view==='login')return oldMsg(text,ok);const el=document.getElementById(view==='registro'?'aptusRegistroStatus':'aptusVerificarStatus');el.textContent=text||'';el.style.color=ok?'#276f59':'#a0352d';};
 aptusMostrarVerificacionAcceso=function(u){if(u&&u.emailVerified!==true)show('verificar');else if(!u&&view==='verificar')show('login');};
 gateCrearCuenta=()=>show('registro');
 document.getElementById('aptusVolverLogin').onclick=()=>{if(!creating)show('login');};
 document.getElementById('aptusRegistroForm').onsubmit=async e=>{e.preventDefault();if(creating)return;if(!FB.ready){gateMsg('Se requiere conexión a Internet.');return;}if(FB.auth.currentUser){gateMsg('Cierre su sesión antes de crear otra cuenta.');return;}const email=document.getElementById('aptusRegistroEmail').value.trim(),pass=document.getElementById('aptusRegistroPass').value,confirm=document.getElementById('aptusRegistroConfirm').value;if(pass!==confirm){gateMsg('Las contraseñas no coinciden.');return;}creating=true;const button=document.getElementById('aptusCrearConfirm');button.disabled=true;gateMsg('Creando su cuenta…',true);
 try{const result=await FB.auth.createUserWithEmailAndPassword(email,pass);show('verificar');FB.auth.languageCode='es';try{await result.user.sendEmailVerification();gateMsg('Correo enviado. Si no lo encuentra, revise spam.',true);}catch{gateMsg('Su cuenta está creada. No pudimos enviar el correo; use «Reenviar correo».');}}catch(err){show('registro');gateMsg(err.code==='auth/email-already-in-use'?'No se pudo crear la cuenta con ese correo. Si ya tiene una, vuelva a Iniciar sesión.':traducirAuthError(err));}finally{creating=false;button.disabled=false;}};
 document.getElementById('gateReenviar').onclick=()=>{FB.auth.languageCode='es';return gateReenviarVerificacion();};document.getElementById('aptusYaVerificado').onclick=gateComprobarVerificacion;document.getElementById('aptusCambiarCuenta').onclick=gateSalirVerificacion;
 if(FB.auth)FB.auth.languageCode='es';const u=FB.auth?.currentUser||FB.user;show(u&&u.emailVerified!==true?'verificar':'login');
})();
