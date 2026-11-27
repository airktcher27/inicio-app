// Notificaciones del navegador. Sin servidor no hay avisos con Inicio cerrado: funcionan con la página abierta
// (o instalada y en segundo plano mientras el navegador la mantenga viva), igual que en Semestre.
//  · Tareas con recordatorio: a la hora que pusiste en Semestre (con la misma etiqueta, así no se repite si Semestre también está abierta).
//  · Resumen del día: una sola notificación al día con lo más urgente de Recordatorios.
import { preferencia, guardarPreferencia, hoyISO, deISO, fechaRelativa, horaBonita } from "./nucleo.js";

const VENTANA_MS = 12 * 3600e3;

export function estadoPermiso() {
  if (!("Notification" in window)) return "no-disponible";
  return Notification.permission;
}
export async function pedirPermiso() {
  if (estadoPermiso() !== "default") return estadoPermiso();
  try { return await Notification.requestPermission(); } catch { return estadoPermiso(); }
}

export const ajustesAvisos = () => ({ tareas: true, resumen: true, horaResumen: 7, ...preferencia("avisos", {}) });
export const guardarAjustesAvisos = (a) => guardarPreferencia("avisos", a);

async function mostrar(titulo, cuerpo, etiqueta) {
  if (estadoPermiso() !== "granted") return false;
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    const opciones = { body: cuerpo, tag: etiqueta, icon: "img/icono-192.png", badge: "img/icono-192.png", data: { url: location.href } };
    if (reg) await reg.showNotification(titulo, opciones);
    else new Notification(titulo, opciones);
    return true;
  } catch {
    return false;
  }
}

function momento(t) {
  const d = deISO(t.fecha);
  const [h, m] = (t.hora || "08:00").split(":").map(Number);
  d.setHours(h, m, 0, 0);
  return new Date(d.getTime() - t.recordatorio * 60000);
}

// `tareas`: [{ id, titulo, fecha, hora, recordatorio }] · `recordatorios`: lo de la tarjeta Recordatorios (ya ordenado).
export async function revisarAvisos({ tareas = [], recordatorios = [] }, ahora = new Date()) {
  const a = ajustesAvisos();
  if (estadoPermiso() !== "granted") return;
  const avisados = preferencia("avisados", {});
  let cambio = false;

  if (a.tareas) {
    for (const t of tareas) {
      const m = momento(t);
      const clave = `${t.id}@${m.toISOString()}`;
      if (avisados[clave]) continue;
      const dif = ahora - m;
      if (dif >= 0 && dif < VENTANA_MS) {
        avisados[clave] = Date.now();
        cambio = true;
        await mostrar(t.titulo, `${fechaRelativa(t.fecha)}${t.hora ? `, ${horaBonita(t.hora)}` : ""}`, t.id);
      }
    }
  }

  const hoy = hoyISO(ahora);
  if (a.resumen && ahora.getHours() >= a.horaResumen && preferencia("resumenDia", null) !== hoy) {
    const importantes = recordatorios.filter((r) => r.nivel !== "info");
    guardarPreferencia("resumenDia", hoy);
    if (importantes.length) {
      const cuerpo = importantes.slice(0, 4).map((r) => `• ${r.texto}`).join("\n") + (importantes.length > 4 ? `\n…y ${importantes.length - 4} más` : "");
      await mostrar(importantes.length === 1 ? "Tienes 1 recordatorio" : `Tienes ${importantes.length} recordatorios`, cuerpo, `resumen-${hoy}`);
    }
  }

  if (cambio) {
    const limite = Date.now() - 30 * 864e5;
    for (const k of Object.keys(avisados)) if (avisados[k] < limite) delete avisados[k];
    guardarPreferencia("avisados", avisados);
  }
}

export function probarAviso() {
  return mostrar("Inicio", "Así se verán tus avisos.", "prueba");
}
