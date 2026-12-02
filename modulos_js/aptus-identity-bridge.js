"use strict";

(function(root) {

  function crearAlmacenPrivado(almacenamiento, uid) {

    if (!uid || typeof uid !== "string") {
      throw new Error("Se requiere UID autenticado");
    }

    if (!almacenamiento ||
        typeof almacenamiento.getItem !== "function" ||
        typeof almacenamiento.setItem !== "function" ||
        typeof almacenamiento.removeItem !== "function") {
      throw new Error("Almacenamiento no disponible");
    }

    const prefijo = "aptus_identity:" + uid + ":";

    return Object.freeze({

      getItem(clave) {
        return almacenamiento.getItem(prefijo + clave);
      },

      setItem(clave, valor) {
        almacenamiento.setItem(prefijo + clave, valor);
      },

      removeItem(clave) {
        almacenamiento.removeItem(prefijo + clave);
      }

    });
  }

  function crearContexto(uid, almacenamiento) {

    if (!root.AptusPatientIdentity ||
        !root.AptusActiveValuation ||
        !root.AptusDraftIdentity ||
        !root.AptusClinicalDraft) {
      throw new Error("Modulos de identidad no disponibles");
    }

    const privado = crearAlmacenPrivado(
      almacenamiento,
      uid
    );

    const valoraciones =
      root.AptusActiveValuation.crearAdministrador(
        root.AptusPatientIdentity
      );

    const borrador =
      root.AptusDraftIdentity.crearAlmacen(
        privado,
        root.AptusPatientIdentity
      );

    const clinico =
      root.AptusClinicalDraft.crearAlmacen(
        privado,
        root.AptusPatientIdentity
      );

    return Object.freeze({
      uid,
      valoraciones,
      borrador,
      clinico
    });
  }

  const api = Object.freeze({
    crearAlmacenPrivado,
    crearContexto
  });

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }

  if (root && typeof root.document !== "undefined") {
    root.AptusIdentityBridge = api;
  }

})(typeof globalThis !== "undefined" ? globalThis : this);