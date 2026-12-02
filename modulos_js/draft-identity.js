"use strict";

(function(root) {
  function crearAlmacen(almacenamiento, identidad) {
    if (!almacenamiento ||
        typeof almacenamiento.getItem !== "function" ||
        typeof almacenamiento.setItem !== "function" ||
        typeof almacenamiento.removeItem !== "function") {
      throw new Error("Almacenamiento no disponible");
    }

    if (!identidad || typeof identidad.esUUID !== "function") {
      throw new Error("Modulo de identidad no disponible");
    }

    const CLAVE = "preop_current_identity";

    function validar(valor) {
      return !!valor &&
        identidad.esUUID(valor.pacienteId) &&
        identidad.esUUID(valor.id);
    }

    function guardar(valor) {
      if (!validar(valor)) {
        throw new Error("Identidad de borrador invalida");
      }

      almacenamiento.setItem(
        CLAVE,
        JSON.stringify({
          pacienteId: valor.pacienteId,
          id: valor.id
        })
      );
    }

    function recuperar() {
      const texto = almacenamiento.getItem(CLAVE);
      if (!texto) return null;

      let valor;
      try {
        valor = JSON.parse(texto);
      } catch (e) {
        return null;
      }

      if (!validar(valor)) return null;

      return {
        pacienteId: valor.pacienteId,
        id: valor.id
      };
    }

    function limpiar() {
      almacenamiento.removeItem(CLAVE);
    }

    return Object.freeze({
      guardar,
      recuperar,
      limpiar
    });
  }

  const api = Object.freeze({crearAlmacen});

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }

  if (root && typeof root.document !== "undefined") {
    root.AptusDraftIdentity = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this);