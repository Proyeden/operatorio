/* P1468A33: repetir solo columnas; titulo de seccion una sola vez. */
(function(root){
  'use strict';
  let undo=[];
  function limpiar(){for(const restore of undo.reverse())restore();undo=[];}
  function preparar(){
    limpiar();
    const nota=root.document.getElementById('note');if(!nota)return;
    for(const tabla of nota.querySelectorAll('table')){
      if(tabla.parentElement.closest('table'))continue;
      // Un thead existente ya contiene sus encabezados y se conserva intacto.
      if(tabla.tHead)continue;
      const primera=tabla.rows[0];
      if(!primera||!primera.cells.length||!Array.from(primera.cells).every(c=>c.tagName==='TH'))continue;
      const origin=primera.parentNode,next=primera.nextSibling;
      const head=tabla.createTHead();head.appendChild(primera);
      undo.push(()=>{
        if(origin.isConnected)origin.insertBefore(primera,next?.parentNode===origin?next:null);
        if(head.isConnected&&!head.rows.length)head.remove();
      });
    }
  }
  root.addEventListener('beforeprint',preparar);
  root.addEventListener('afterprint',limpiar);
  root.AptusPrintTables={preparar,limpiar};
})(window);
