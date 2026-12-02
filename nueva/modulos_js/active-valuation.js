"use strict";

(function(root) {
  function crearAdministrador(identidad) {
    if (!identidad ||
        typeof identidad.crearIdentidadValoracion !== "function" ||
        typeof identidad.esUUID !== "function") {
      throw new Error("Modulo de identidad no disponible");
    }

    let actual = null;

    function copiar() {
      return actual ? {...actual} : null;
    }

    function nuevoPaciente() {
      actual = identidad.crearIdentidadValoracion(null, null);
      return copiar();
    }

    function nuevaValoracionMismoPaciente() {
      if (!actual || !identidad.esUUID(actual.pacienteId)) {
        throw new Error("No hay un paciente activo");
      }

      actual = identidad.crearIdentidadValoracion(
        actual.pacienteId,
        null
      );

      return copiar();
    }

    function abrirValoracion(registro) {
      if (!registro ||
          !identidad.esUUID(registro.pacienteId) ||
          !identidad.esUUID(registro.id)) {
        throw new Error("Registro sin identidad valida");
      }

      actual = {
        pacienteId: registro.pacienteId,
        id: registro.id
      };

      return copiar();
    }

    function obtenerActual() {
      return copiar();
    }

    function limpiar() {
      actual = null;
    }

    return Object.freeze({
      nuevoPaciente,
      nuevaValoracionMismoPaciente,
      abrirValoracion,
      obtenerActual,
      limpiar
    });
  }

  const api = Object.freeze({crearAdministrador});

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }

  if (root && typeof root.document !== "undefined") {
    root.AptusActiveValuation = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this);