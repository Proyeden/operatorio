(function(root,factory){
  'use strict'; if(typeof module==='object'&&module.exports)module.exports=factory();else root.AptusPaymentMethods=factory();
})(typeof window!=='undefined'?window:this,function(){
  'use strict';
  const PLANES={ind_mensual:{centavos:1000,meses:1},ind_anual:{centavos:10000,meses:12}};
  const ID=/^[A-Z0-9]{10,32}$/;
  const clave=uid=>'aptus_paypal_pendiente_v1_'+uid;
  function referencia(d,uid){
    return d&&d.uid===uid&&PLANES[d.plan]&&/^[\w-]{1,128}$/.test(d.periodId||'')&&ID.test(d.orderId||'')&&typeof d.fin==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(d.fin)&&Number.isFinite(Date.parse(d.fin));
  }
  function crearControlador({storage,sesion,vigente,solicitar,actualizarAcceso,acceso,presentar,avisar=()=>{},esperar=ms=>new Promise(r=>setTimeout(r,ms))}){
    let trabajo=null;
    const estado=(s,t)=>{if(vigente(s))avisar(t);};
    function leer(uid){try{const d=JSON.parse(storage.getItem(clave(uid))||'null');return d?.uid===uid&&PLANES[d.plan]?d:null;}catch{return null;}}
    function guardar(s,d){storage.setItem(clave(s.user.uid),JSON.stringify({...d,uid:s.user.uid}));}
    function inicio(){const s=sesion();if(!s?.user||!vigente(s))throw Error('Inicie sesión para continuar.');return s;}
    function comprobar(s){if(!vigente(s))throw Error('La sesión cambió. Consulte el pago desde la cuenta que lo inició.');}
    function validar(d,plan){
      if(!PLANES[plan]||d?.modo!=='live'||d.plan!==plan||d.centavos!==PLANES[plan].centavos||d.moneda!=='USD'||d.renovacionAutomatica!==false||!referencia({...d,uid:'validacion'},'validacion'))throw Error('La respuesta requiere revisión. No inicie otro pago.');
    }
    async function ejecutar(tipo,fn){
      if(trabajo)throw Error('Hay una operación en curso. Espere su resultado.');
      const s=inicio(),actual={tipo,uid:s.user.uid};trabajo=actual;
      try{return await fn(s);}finally{if(trabajo===actual)trabajo=null;}
    }
    async function verificar(s,o){
      if(!referencia(o,s.user.uid))throw Error('La referencia de pago requiere revisión.');
      const d=await solicitar(s,{accion:'estado',periodId:o.periodId});comprobar(s);
      if(d.modo!=='live'||d.periodId!==o.periodId||d.orderId!==o.orderId||d.fin!==o.fin)throw Error('El estado del pago no coincide. No lo repita.');
      if(d.estado!=='pagado'){estado(s,'Pago pendiente de comprobar. No repita el pago ni cambie de método.');return {pendiente:true};}
      const ok=await actualizarAcceso(s);comprobar(s);
      const a=acceso();
      if(!ok||!a.activo||!Number.isFinite(Date.parse(a.venceEn))||Date.parse(a.venceEn)<Date.parse(o.fin)){
        estado(s,'Pago confirmado; la vigencia sigue pendiente de actualizar. Use «Comprobar mi acceso».');return {pendiente:true};
      }
      presentar();comprobar(s);
      const actual=leer(s.user.uid);
      if(actual?.orderId===o.orderId&&actual?.periodId===o.periodId)storage.removeItem(clave(s.user.uid));
      estado(s,'Pago verificado. Su acceso está actualizado.');return {verificado:true};
    }
    async function esperarConfirmacion(s,o){
      for(let n=0;n<6;n++){
        comprobar(s);const r=await verificar(s,o);if(r.verificado)return r;
        if(n<5){await esperar(4000);comprobar(s);}
      }
      return {pendiente:true};
    }
    async function crear(plan,nit,nombreFiscal){return ejecutar('crear',async s=>{
      if(!PLANES[plan])throw Error('Plan no disponible.');
      const anterior=leer(s.user.uid);
      if(anterior&&anterior.plan!==plan)throw Error('Hay un pago pendiente del otro período. Compruebe ese pago primero.');
      if(anterior&&referencia(anterior,s.user.uid)){
        if(anterior.estado==='capturando')throw Error('El pago requiere comprobación. No vuelva a aprobarlo.');
        return anterior;
      }
      // La marca precede al POST; perder la respuesta no habilita otra vía.
      guardar(s,{plan,estado:'creando'});
      estado(s,'Preparando la orden de pago único…');
      const marca=storage.getItem(clave(s.user.uid));
      let d;
      try{d=await solicitar(s,{accion:'crear',plan,nit,nombreFiscal});}
      catch(e){
        // Solo este rechazo del servidor ocurre antes de reservar o contactar al proveedor.
        // Una referencia anterior puede representar otro envio incierto: se conserva.
        if(!anterior&&vigente(s)&&((e?.httpStatus===409&&e?.codigo==='autorizacion_test_requiere_retiro')||
           (e?.httpStatus===400&&e?.codigo==='nit_invalido'))&&
          storage.getItem(clave(s.user.uid))===marca){
          storage.removeItem(clave(s.user.uid));
        }
        estado(s,e.message);throw e;
      }
      validar(d,plan);
      const o={plan,periodId:d.periodId,orderId:d.orderId,fin:d.fin,estado:d.estado==='pagado'?'capturando':'orden_creada'};
      guardar(s,o);comprobar(s);
      if(d.estado!=='orden_creada')throw Error('La operación está pendiente de comprobar. No apruebe otro pago.');
      return {...o,uid:s.user.uid};
    });}
    async function capturar(orderId){return ejecutar('capturar',async s=>{
      const o=leer(s.user.uid);
      if(!referencia(o,s.user.uid)||o.orderId!==orderId)throw Error('La aprobación no corresponde a la orden reservada.');
      if(o.estado==='capturando')return verificar(s,o);
      guardar(s,{...o,estado:'capturando'});
      estado(s,'Comprobando el pago. No cierre esta pestaña…');
      const d=await solicitar(s,{accion:'capturar',periodId:o.periodId,orderId:o.orderId});
      validar(d,o.plan);comprobar(s);
      if(d.periodId!==o.periodId||d.orderId!==o.orderId||d.fin!==o.fin)throw Error('La respuesta no corresponde al período reservado.');
      return esperarConfirmacion(s,o);
    });}
    async function consultar(){return ejecutar('estado',async s=>{
      const o=leer(s.user.uid);if(!o)return {sinReferencia:true};
      if(!referencia(o,s.user.uid)){
        estado(s,'La creación de la orden quedó pendiente. Use «Recuperar orden» con el mismo período; no cambie de método.');return {pendiente:true,requiereRecuperar:true};
      }
      return verificar(s,o);
    });}
    function cancelar(){const s=inicio();estado(s,'La aprobación se cerró. La orden sigue reservada; puede retomarla con PayPal.');}
    return {crear,capturar,consultar,cancelar,pendiente:()=>{const s=sesion();return s?.user?leer(s.user.uid):null;},ocupado:()=>!!trabajo};
  }

  function iniciar(api){
    const doc=api.document,win=api.window;
    let montado=null,sdkPromesa=null,sdkClient=null,botones=null,version=0,enRecurrente=false,rechazoCreacion=null;
    const el=id=>doc.getElementById(id);
    function sesion(){return {user:api.usuario(),generacion:api.generacion()};}
    const vigente=s=>api.vigente(s.user,s.generacion);
    function avisar(t){const n=el('pagoUnicoMensaje');if(n){n.textContent=t;n.hidden=!t;}}
    async function solicitar(s,cuerpo){
      if(!vigente(s))throw Error('La sesión cambió.');
      const token=await s.user.getIdToken();if(!vigente(s))throw Error('La sesión cambió.');
      let r;try{r=await win.fetch('/api/paypalPagoUnico',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify(cuerpo),signal:AbortSignal.timeout(75000)});}catch{throw Error('La respuesta quedó pendiente. Compruebe el mismo pago; no genere otro.');}
      const d=await r.json();if(!vigente(s))throw Error('La sesión cambió.');
      if(!r.ok)throw Object.assign(Error(d.codigo==='autorizacion_test_requiere_retiro'?'Esta cuenta conserva una autorización de prueba anterior. Requiere revisión antes de otro pago.':'No fue posible comprobar la operación. No repita el pago; use «Comprobar mi acceso».'),{httpStatus:r.status,codigo:d.codigo});
      return d;
    }
    const control=crearControlador({storage:win.sessionStorage,sesion,vigente,solicitar,actualizarAcceso:s=>api.actualizarAcceso(s.user,s.generacion),acceso:api.acceso,presentar:api.presentar,avisar});
    function elemento(tag,texto,id,clase){const n=doc.createElement(tag);if(texto)n.textContent=texto;if(id)n.id=id;if(clase)n.className=clase;return n;}
    function cargarSDK(clientId){
      if(sdkPromesa){if(sdkClient!==clientId)return Promise.reject(Error('Cambió la configuración PayPal. Recargue la página.'));return sdkPromesa;}
      if(win.paypal)return Promise.reject(Error('Hay otra integración PayPal cargada. Recargue la página.'));
      sdkClient=clientId;
      sdkPromesa=new Promise((resolve,reject)=>{
        const s=doc.createElement('script');
        s.src='https://www.paypal.com/sdk/js?client-id='+encodeURIComponent(clientId)+'&components=buttons&currency=USD&intent=capture&commit=true&disable-funding=venmo';
        s.setAttribute('data-namespace','aptusPayPal');s.async=true;
        s.onload=()=>win.aptusPayPal?.Buttons?resolve(win.aptusPayPal):reject(Error('No se cargó PayPal.'));
        s.onerror=()=>reject(Error('No fue posible cargar PayPal. Recargue para volver a intentarlo.'));
        doc.head.appendChild(s);
      });return sdkPromesa;
    }
    function controles(){
      const p=control.pendiente(),bloqueado=!!p||control.ocupado()||enRecurrente;
      for(const plan of ['ind_mensual','ind_anual'])if(el('aptusPlan_'+plan))el('aptusPlan_'+plan).disabled=bloqueado;
      for(const id of ['aptusNitFEL','aptusNombreFiscal','aptusFacturaCF','aptusFacturaNIT'])if(el(id))el(id).disabled=bloqueado;
      if(el('aptusCambiarPeriodo'))el('aptusCambiarPeriodo').disabled=bloqueado;
      if(el('aptusRecurrenteBoton'))el('aptusRecurrenteBoton').disabled=bloqueado;
      if(el('aptusPayPalRecuperar'))el('aptusPayPalRecuperar').hidden=!p||referencia(p,api.usuario()?.uid);
      if(el('aptusPayPalBotones'))el('aptusPayPalBotones').hidden=p?.estado==='capturando'||enRecurrente;
      if(el('aptusPayPalEstado'))el('aptusPayPalEstado').hidden=p?.estado==='capturando';
    }
    function datosFiscales(){
      if(el('aptusFacturaCampos').hidden)return {nit:'',nombreFiscal:''};
      const nit=el('aptusNitFEL'),nombre=el('aptusNombreFiscal');
      if(!/^[0-9]{1,12}-?[0-9K]$/i.test(nit.value.trim())){
        nit.focus();throw Error('Ingrese un NIT válido para continuar.');
      }
      if(!nombre.value.trim()){
        nombre.focus();throw Error('Ingrese el nombre o razón social para continuar.');
      }
      return {nit:nit.value.trim(),nombreFiscal:nombre.value.trim()};
    }
    async function dibujar(){
      const turno=++version,s=sesion();if(!s.user||!vigente(s))return;
      const anterior=botones;botones=null;if(anterior){try{await anterior.close();}catch{}}
      if(turno!==version||!vigente(s))return;
      const plan=el('aptusPagoPlan').value,anual=plan==='ind_anual';

      if(el('aptusCodigoPagoCaja'))el('aptusCodigoPagoCaja').hidden=!anual;
      el('aptusPagoResumen').textContent=anual?'USD 100 · 12 meses de acceso':'USD 10 · Un mes de acceso';
      el('aptusRecurrenteCaja').hidden=false;
      el('aptusAnualMetodoNota').hidden=true;
      el('aptusPayPalBotones').replaceChildren();
      const ppEstado=el('aptusPayPalEstado');ppEstado.textContent='Preparando el botón de PayPal…';controles();
      try{
        const config=await solicitar(s,{accion:'configuracion'});
        if(config.modo!=='live'||config.moneda!=='USD'||typeof config.clientId!=='string'||!/^[A-Za-z0-9_-]{20,}$/.test(config.clientId))throw Error('Configuración PayPal no verificable.');
        const sdk=await cargarSDK(config.clientId);
        if(turno!==version||!vigente(s))return;
        const instancia=sdk.Buttons({
          fundingSource:sdk.FUNDING?.PAYPAL||'paypal',
          style:{layout:'vertical',color:'gold',shape:'rect',height:45,label:'paypal',tagline:false},
          createOrder:async()=>{
            if(!vigente(s)||turno!==version||enRecurrente)throw Error('Esta opción de pago ya no está disponible.');
            rechazoCreacion=null;
            try{const trabajo=(() => { const fiscal=datosFiscales(); return control.crear(plan,fiscal.nit,fiscal.nombreFiscal); })();controles();return (await trabajo).orderId;}
            catch(e){
              if(vigente(s)){
                if(e?.httpStatus===409&&e?.codigo==='autorizacion_test_requiere_retiro')rechazoCreacion=e.message;
                avisar(e.message);
              }
              throw e;
            }
            finally{if(vigente(s))controles();}
          },
          onApprove:async data=>{
            if(!vigente(s))return;
            try{const trabajo=control.capturar(data.orderID);controles();await trabajo;}
            catch(e){if(vigente(s))avisar(e.message);}
            finally{if(vigente(s))controles();}
          },
          onCancel:()=>{if(vigente(s)){control.cancelar();controles();}},
          onError:()=>{if(vigente(s)){avisar(rechazoCreacion||'PayPal no completó la operación. Consulte el mismo pago; no inicie otro.');controles();}}
        });
        if(typeof instancia.isEligible==='function'&&!instancia.isEligible())throw Error('PayPal no está disponible en esta sesión. Revise la cuenta de prueba.');
        botones=instancia;await instancia.render(el('aptusPayPalBotones'));
        if(turno===version&&vigente(s))ppEstado.textContent='Use su cuenta PayPal.';
      }catch(e){if(turno===version&&vigente(s))ppEstado.textContent=e.message;}
    }
    function montar(){
      const s=sesion(),contenedor=el('paywallPlanes');if(!s.user||!vigente(s)||!contenedor)return;
      if(montado?.uid===s.user.uid&&montado.generacion===s.generacion){controles();return;}
      version++;if(botones){try{botones.close();}catch{}botones=null;}
      contenedor.replaceChildren();contenedor.className='aptus-payments';montado={uid:s.user.uid,generacion:s.generacion};
      
      
      
      const planes=elemento('section',null,'aptusElegirPeriodo');
      const tituloPlanes=elemento('h3','Elija su período');
      planes.appendChild(tituloPlanes);
      const fila=elemento('div',null,null,'aptus-periodo-tarjetas');
      const valorPlan=elemento('input',null,'aptusPagoPlan');
      valorPlan.type='hidden';valorPlan.value='ind_mensual';
      contenedor.appendChild(valorPlan);
      for(const [valor,titulo,precio,duracion] of [
        ['ind_mensual','Mensual','10','Un mes de acceso'],
        ['ind_anual','Anual','100','12 meses de acceso']
      ]){
        const tarjeta=elemento('article',null,null,'aptus-periodo-tarjeta');
        tarjeta.append(elemento('h4',titulo),elemento('strong','USD '+precio),elemento('p',duracion));
        const elegir=elemento('button','Elegir '+titulo.toLowerCase(),'aptusPlan_'+valor,'btn aptus-periodo-elegir');
        elegir.type='button';
        elegir.onclick=()=>{
          if(control.pendiente()||control.ocupado()||enRecurrente)return;
          valorPlan.value=valor;
          mostrarFactura(true);
        };
        tarjeta.appendChild(elegir);fila.appendChild(tarjeta);
      }
      planes.append(fila,elemento('p','Pago único, sin renovación automática.',null,'aptus-payment-promise'));
      contenedor.appendChild(planes);

      const checkout=elemento('section',null,'aptusFacturaPaso');
      checkout.hidden=true;
      const encabezado=elemento('div',null,null,'aptus-factura-encabezado');
      const titulo=elemento('h3','Factura y pago');titulo.tabIndex=-1;
      const cambiar=elemento('button','Cambiar período','aptusCambiarPeriodo','aptus-periodo-volver');
      cambiar.type='button';
      cambiar.onclick=()=>{
        if(control.pendiente()||control.ocupado()||enRecurrente)return;
        version++;
        const anteriores=botones;botones=null;
        if(anteriores)Promise.resolve().then(()=>anteriores.close()).catch(()=>{});
        checkout.hidden=true;planes.hidden=false;
        el('aptusPlan_'+valorPlan.value).focus();
      };
      encabezado.append(titulo,cambiar);
      checkout.append(encabezado,elemento('p','','aptusPagoResumen','aptus-plan-summary'));
      checkout.appendChild(elemento('p','Si tiene acceso vigente, su nuevo período comenzará al finalizar el actual. Se activa al verificar el pago.',null,'aptus-payment-note'));
      contenedor.appendChild(checkout);

      function mostrarFactura(enfocar){
        planes.hidden=true;checkout.hidden=false;
        avisar('');dibujar();
        if(enfocar)titulo.focus();
      }
      const referido=elemento('section',null,'aptusCodigoPagoCaja');referido.hidden=true;
      const label=elemento('label','Código de referido para su primera compra anual (opcional)');label.htmlFor='aptusCodigoPago';referido.appendChild(label);
      const codigo=elemento('input',null,'aptusCodigoPago');codigo.type='text';codigo.maxLength=19;codigo.autocomplete='off';referido.appendChild(codigo);
      const vincular=elemento('button','Aplicar código para anual');vincular.type='button';referido.appendChild(vincular);
      const resultadoCodigo=elemento('p','Compra anual elegible con tarjeta o PayPal: 12 meses pagados + 1 de cortesía para usted, y 1 mes para quien le refirió. Mensual no bonifica.', 'aptusCodigoPagoEstado','aptus-payment-note');resultadoCodigo.setAttribute('role','status');referido.appendChild(resultadoCodigo);
      vincular.onclick=async()=>{if(el('aptusPagoPlan').value!=='ind_anual')return;const current=sesion();vincular.disabled=true;try{await win.APTUS_COMUNIDAD.vincular(codigo.value);if(!vigente(current))return;resultadoCodigo.textContent='Código vinculado. Continúe con tarjeta o PayPal y plan anual. El precio sigue siendo USD 100; el bono se verifica al acreditar el primer pago.';}catch(e){if(vigente(current))resultadoCodigo.textContent=e.message;}finally{vincular.disabled=false;}};
      checkout.appendChild(referido);
      const fiscal=elemento('fieldset',null,null,'aptus-payment-step aptus-selector-fiscal');
      fiscal.appendChild(elemento('legend','Factura a nombre de'));
      const opciones=elemento('div',null,null,'aptus-plan-grid');
      const cf=elemento('button','Consumidor Final (CF)','aptusFacturaCF','aptus-plan-card');
      const conNit=elemento('button','Con NIT','aptusFacturaNIT','aptus-plan-card');
      const campos=elemento('div',null,'aptusFacturaCampos','aptus-fiscal-campos');
      campos.hidden=true;
      function campoFiscal(id,titulo,maximo){
        const grupo=elemento('div');
        const label=elemento('label',titulo);label.htmlFor=id;
        const input=elemento('input',null,id);input.type='text';input.maxLength=maximo;input.autocomplete='off';
        grupo.append(label,input);campos.appendChild(grupo);
      }
      campoFiscal('aptusNitFEL','NIT',20);
      campoFiscal('aptusNombreFiscal','Nombre o razón social',160);
      for(const boton of [cf,conNit]){
        boton.type='button';
        boton.setAttribute('aria-controls','aptusFacturaCampos');
        boton.setAttribute('aria-pressed',String(boton===cf));
        boton.onclick=()=>{
          const usarNit=boton===conNit;
          campos.hidden=!usarNit;
          for(const opcion of [cf,conNit]){
            opcion.setAttribute('aria-pressed',String(opcion===boton));
          }
          avisar('');
        };
        opciones.appendChild(boton);
      }
      fiscal.append(opciones,campos);checkout.appendChild(fiscal);
      const metodos=elemento('fieldset',null,null,'aptus-payment-step');const tituloMetodos=elemento('legend','Elija cómo pagar');metodos.appendChild(tituloMetodos);
      const medios=elemento('div',null,null,'aptus-method-grid');
      const tarjeta=elemento('section',null,'aptusRecurrenteCaja','aptus-method-card');tarjeta.setAttribute('aria-label','Pago con tarjeta');
      tarjeta.appendChild(elemento('h3','Tarjeta de crédito o débito'));tarjeta.appendChild(elemento('p','Procesada por Recurrente',null,'aptus-method-description'));
      const boton=elemento('button','Pagar con tarjeta','aptusRecurrenteBoton','plan-btn aptus-card-pay');boton.type='button';
      boton.onclick=async()=>{
        if(control.pendiente()||control.ocupado()||enRecurrente){avisar('Compruebe el pago pendiente antes de elegir otro método.');return;}
        let fiscal;
        try{fiscal=datosFiscales();}catch(e){avisar(e.message);return;}
        enRecurrente=true;controles();
        try{await api.recurrente(valorPlan.value,fiscal.nit,fiscal.nombreFiscal);}finally{enRecurrente=false;if(vigente(s))controles();}
      };tarjeta.appendChild(boton);medios.appendChild(tarjeta);
      const paypal=elemento('section',null,'aptusPayPalCaja','aptus-method-card');paypal.setAttribute('aria-label','Pago con PayPal');
      paypal.appendChild(elemento('h3','PayPal',null,'aptus-paypal-title'));paypal.appendChild(elemento('p','Pague con su cuenta PayPal',null,'aptus-method-description'));
      paypal.appendChild(elemento('div',null,'aptusPayPalBotones','aptus-paypal-slot'));
      paypal.appendChild(elemento('p','Preparando el botón de PayPal…','aptusPayPalEstado','aptus-method-status'));
      const recuperar=elemento('button','Recuperar la orden reservada','aptusPayPalRecuperar','btn btn-ghost dark');recuperar.type='button';recuperar.hidden=true;
      recuperar.onclick=async()=>{if(!control.pendiente())return;try{await control.crear(valorPlan.value);avisar('Orden recuperada. Retome esa misma aprobación con PayPal.');}catch(e){avisar(e.message);}finally{controles();}};
      paypal.appendChild(recuperar);medios.appendChild(paypal);metodos.appendChild(medios);
      metodos.appendChild(elemento('p','','aptusAnualMetodoNota','aptus-payment-note'));checkout.appendChild(metodos);

      const mensaje=elemento('p','', 'pagoUnicoMensaje','aptus-payment-message');mensaje.hidden=true;mensaje.setAttribute('role','status');mensaje.setAttribute('aria-live','polite');checkout.appendChild(mensaje);
      const pendiente=control.pendiente();
      if(pendiente){valorPlan.value=pendiente.plan;mostrarFactura(false);}
      else controles();
      if(pendiente&&referencia(pendiente,s.user.uid))control.consultar().catch(e=>{if(vigente(s))avisar(e.message);}).finally(controles);
    }
    return {montar,pendiente:control.pendiente,consultar:async()=>{try{return await control.consultar();}catch(e){avisar(e.message);return {pendiente:true};}finally{controles();}}};
  }
  return {PLANES,referencia,crearControlador,iniciar};
});
