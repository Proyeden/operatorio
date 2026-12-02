"use strict";

(function(root) {
  const UUID_REGEX =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

  function esUUID(id) {
    return typeof id === "string" && UUID_REGEX.test(id);
  }

  function nuevoUUID() {
    if (!root.crypto || typeof root.crypto.randomUUID !== "function") {
      throw new Error("Se requiere crypto.randomUUID para identificar pacientes");
    }
    return root.crypto.randomUUID();
  }

  function resolverUUID(idExistente) {
    return esUUID(idExistente) ? idExistente : nuevoUUID();
  }

  function crearIdentidadValoracion(pacienteId, valoracionId) {
    return {
      pacienteId: resolverUUID(pacienteId),
      id: resolverUUID(valoracionId)
    };
  }
  function migrarBiblioteca(registros) {
    if (!Array.isArray(registros)) {
      throw new Error("Biblioteca invalida");
    }

    const idsValoracion = new Set();

    return registros.map(rec => {
      if (!rec || typeof rec !== "object" || Array.isArray(rec)) {
        throw new Error("Registro invalido");
      }

      const pacienteId = esUUID(rec.pacienteId)
        ? rec.pacienteId
        : nuevoUUID();

      let id = esUUID(rec.id) ? rec.id : nuevoUUID();

      while (idsValoracion.has(id)) {
        id = nuevoUUID();
      }

      idsValoracion.add(id);

      const migrado = {
        ...rec,
        pacienteId,
        id
      };

      if (!esUUID(rec.id) && typeof rec.id === "string") {
        migrado.idAnterior = rec.id;
      }

      return migrado;
    });
  }
  const api = Object.freeze({
    esUUID,
    nuevoUUID,
    resolverUUID,
    crearIdentidadValoracion,
    migrarBiblioteca
  });

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }

  if (root && typeof root.document !== "undefined") {
    root.AptusPatientIdentity = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this);