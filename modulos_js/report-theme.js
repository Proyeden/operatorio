/* P1458-A.6: único motor de apariencia del informe. Entradas limitadas a hex RGB. */
(function(root,factory){'use strict';if(typeof module==='object'&&module.exports)module.exports=factory();else root.AptusReportTheme=factory();})(typeof window!=='undefined'?window:this,function(){
  'use strict';
  const base={principal:'#0e7c85',acento:'#e8873c'};
  function hex(v,fallback){return typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)?v.toLowerCase():fallback;}
  function personalizado(v){return {principal:hex(v?.principal,base.principal),acento:hex(v?.acento,base.acento)};}
  function resolver(config){
    if(config?.tema==='azul')return {principal:'#173b65',acento:'#376c9c'};
    if(config?.tema==='grafito')return {principal:'#34434e',acento:'#596d79'};
    return config?.tema==='personalizado'?personalizado(config.personalizado):{...base};
  }
  function key(config){const c=resolver(config);return c.principal+':'+c.acento;}
  function rgb(h){return h.slice(1).match(/../g).map(x=>parseInt(x,16));}
  function mezclar(h,f,blanco=false){return '#'+rgb(h).map(v=>Math.round(blanco?v+(255-v)*f:v*f).toString(16).padStart(2,'0')).join('');}
  function luminancia(h){const v=rgb(h).map(n=>n/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4);return .2126*v[0]+.7152*v[1]+.0722*v[2];}
  function contraste(a,b){const x=luminancia(a),y=luminancia(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
  function modelo(config){
    const c=resolver(config),claro=luminancia(c.principal)>.179,foreground=claro?'#000000':'#ffffff',soft=mezclar(c.principal,.92,true);
    let title=c.principal;for(let i=0;i<8&&contraste(title,soft)<7;i++)title=mezclar(title,.72);
    return {...c,foreground,soft,title,header:claro?c.principal:'linear-gradient(125deg,'+mezclar(c.principal,.72)+','+c.principal+')'};
  }
  function css(config){
    const m=modelo(config);
    return `#note .note-hd{background:${m.header}!important;border-bottom:4px solid ${m.acento}!important;color:${m.foreground}!important}
#note .note-hd h1,#note .note-hd .kicker,#note .note-hd .sub,#note .note-hd .sub b{color:${m.foreground}!important}
#note .note-hd .kicker,#note .note-hd .sub{opacity:1!important}
#note h2{background:${m.soft}!important;border-left-color:${m.principal}!important;color:${m.title}!important}
#note td.lab,#note .risk-tbl .sc-val,#note .acs-you{color:${m.title}!important}
#note .dm-tbl th,#note .risk-tbl th,#note .acs-tbl th{background:${m.principal}!important;color:${m.foreground}!important}
#note .dm-sub,#note .arr-sub,#note .rec-fase-hd{color:${m.title}!important;border-bottom-color:${m.soft}!important}
#note .dm-tbl tr:nth-child(even) td{background:${m.soft}!important}
#note .recs-ol li::marker,#note .recs .ri::before{color:${m.title}!important}
#note .callout{border-left-color:${m.principal}!important}
@media print{#note .note-hd{background:${m.principal}!important;border-bottom-color:${m.acento}!important}#note h2{background:${m.soft}!important;color:${m.title}!important;border-left-color:${m.principal}!important}}`;
  }
  function aplicar(doc,config){
    doc.getElementById('themeOverride')?.remove();
    let style=doc.getElementById('aptusReportTheme');if(!style){style=doc.createElement('style');style.id='aptusReportTheme';doc.head.appendChild(style);}style.textContent=css(config);
  }
  function migrar(config,legacy,temaExplicito,customExplicito){
    const result={...config,personalizado:personalizado(config.personalizado)};
    if(!customExplicito)result.personalizado=personalizado({principal:legacy?.cl_color1,acento:legacy?.cl_color2});
    if(!temaExplicito&&(result.personalizado.principal!==base.principal||result.personalizado.acento!==base.acento))result.tema='personalizado';
    return result;
  }
  return {personalizado,resolver,key,modelo,css,aplicar,migrar,contraste};
});
