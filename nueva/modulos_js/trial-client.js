"use strict";

(function(root) {
  async function consultarEstadoPrueba(usuario, pacienteId = null, soloVerificar = false) {
    if (!usuario || typeof usuario.getIdToken !== "function") {
      throw new Error("Debe iniciar sesion");
    }

    if (pacienteId !== null) {
      if (!root.AptusPatientIdentity ||
          !root.AptusPatientIdentity.esUUID(pacienteId)) {
        throw new Error("Identificador de paciente invalido");
      }
    }

    const token = await usuario.getIdToken();

    const controlador = new AbortController();
    const temporizador = setTimeout(() => controlador.abort(), 15000);

    let respuesta;
    let datos;

    try {
      respuesta = await fetch("/api/estadoPrueba", {
        method: "POST",
        headers: {
          "Authorization": "Bearer " + token,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(
          soloVerificar ? {pacienteId, soloVerificar: true} : (pacienteId === null ? {} : {pacienteId})
        ),
        signal: controlador.signal
      });

      try {
        datos = await respuesta.json();
      } catch (error) {
        if (controlador.signal.aborted || error.name === "AbortError") {
          throw new Error("Tiempo de espera agotado al verificar el acceso");
        }
        throw new Error("Respuesta invalida del servidor");
      }
    } catch (error) {
      if (controlador.signal.aborted || error.name === "AbortError") {
        throw new Error("Tiempo de espera agotado al verificar el acceso");
      }
      throw error;
    } finally {
      clearTimeout(temporizador);
    }

    if (!respuesta.ok || !datos.autorizado) {
      const error = new Error(
        datos.error || "No tiene acceso autorizado"
      );
      error.codigo = datos.codigo || "ACCESO_DENEGADO";
      error.status = respuesta.status;
      throw error;
    }

    return datos;
  }

  const api = Object.freeze({consultarEstadoPrueba});

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }

  if (root && typeof root.document !== "undefined") {
    root.AptusTrialClient = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this);