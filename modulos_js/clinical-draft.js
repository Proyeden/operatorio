"use strict";

(function(root) {

  function crearAlmacen(almacenamiento, identidad) {

    if (!almacenamiento ||
        typeof almacenamiento.getItem !== "function" ||
        typeof almacenamiento.setItem !== "function") {
      throw new Error("Almacenamiento no disponible");
    }

    if (!identidad ||
        typeof identidad.esUUID !== "function") {
      throw new Error("Modulo de identidad no disponible");
    }

    const CLAVE = "preop_current_clinical_v2";

    function validarIdentidad(valor) {
      return !!valor &&
        identidad.esUUID(valor.pacienteId) &&
        identidad.esUUID(valor.id);
    }

    function guardar(valor, datos) {

      if (!validarIdentidad(valor)) {
        throw new Error("Identidad clinica invalida");
      }

      if (!datos ||
          typeof datos !== "object" ||
          Array.isArray(datos)) {
        throw new Error("Datos clinicos invalidos");
      }

      const registro = {
        version: 2,
        pacienteId: valor.pacienteId,
        valoracionId: valor.id,
        datos: datos
      };

      almacenamiento.setItem(
        CLAVE,
        JSON.stringify(registro)
      );

      return registro;
    }

    function recuperar(valor) {

      if (!validarIdentidad(valor)) {
        throw new Error("Identidad clinica invalida");
      }

      const texto = almacenamiento.getItem(CLAVE);

      if (!texto) return null;

      let registro;

      try {
        registro = JSON.parse(texto);
      } catch (error) {
        throw new Error("Borrador clinico corrupto");
      }

      if (!registro ||
          registro.version !== 2 ||
          registro.pacienteId !== valor.pacienteId ||
          registro.valoracionId !== valor.id) {
        throw new Error(
          "La identidad no coincide con el borrador clinico"
        );
      }

      if (!registro.datos ||
          typeof registro.datos !== "object" ||
          Array.isArray(registro.datos)) {
        throw new Error("Datos clinicos invalidos");
      }

      return registro.datos;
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
    root.AptusClinicalDraft = api;
  }

})(typeof globalThis !== "undefined" ? globalThis : this);