// Tarjeta de Pulso: tus avisos de hoy (cuántos respondiste y si hay uno abierto) y tu ánimo de la semana.
// Usa los mismos archivos de la app (…/pulso-app/js/registros.js y horario.js).
import { urlApp } from "../fuentes.js";
import { escapar } from "../nucleo.js";

const MIN = 60 * 1000;
const media = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

export async function resumir(lectura, { ahora = Date.now() } = {}) {
  const base = urlApp("pulso") + "js/";
  const [{ desdeRegistros }, H] = await Promise.all([import(base + "registros.js"), import(base + "horario.js")]);
  const d = desdeRegistros(lectura.registros.filter((r) => !r.deleted));
  const aj = d.ajustes || {};
  if (!aj.semilla) return { hayDatos: false };
  const zona = aj.zona || H.ZONA;
  const ventana = (Number(aj.ventanaMin) || 30) * MIN;
  const hoy = H.fechaEn(ahora, zona);
  const respondidas = new Set((d.respuestas || []).map((r) => r.id));
  const planDe = (f) => {
    const fijo = d.dias?.[f];
    if (fijo) return fijo.pausa ? [] : fijo.avisos || [];
    return H.enPausa(aj, f) ? [] : H.planDelDia(aj, f);
  };
  const plan = planDe(hoy).filter((a) => a.tipo === "aviso");
  const abierto = [...planDe(H.sumarDias(hoy, -1)), ...planDe(hoy)].find((a) => a.t <= ahora && ahora <= a.t + ventana && !respondidas.has(a.id));
  const ts = (r) => r.t || r.enviada;
  const animo = (desde) => media((d.respuestas || []).filter((r) => ts(r) >= desde && r.valores?.animo != null).map((r) => r.valores.animo));
  // Cumplimiento de los últimos 7 días: solo avisos que el revisor de verdad mandó y que ya vencieron.
  let enviados = 0, contestados = 0;
  for (const [id, e] of Object.entries(d.envios || {})) {
    if (!e.t || e.t < ahora - 7 * 864e5 || e.t + ventana > ahora || id.endsWith("-c")) continue;
    enviados++;
    if (respondidas.has(id)) contestados++;
  }
  return {
    hayDatos: true,
    pausa: H.enPausa(aj, hoy),
    total: plan.length,
    respondidos: plan.filter((a) => respondidas.has(a.id)).length,
    faltan: plan.filter((a) => a.t > ahora).length,
    abierto: abierto ? { id: abierto.id, hasta: abierto.t + ventana, cierre: abierto.tipo === "cierre" } : null,
    animoHoy: animo(H.aUtc(hoy, "00:00", zona)),
    animoSemana: animo(ahora - 7 * 864e5),
    tasa: enviados ? contestados / enviados : null,
    zona,
  };
}

const hora = (t, zona) => new Date(t).toLocaleTimeString("es-CO", { hour: "numeric", minute: "2-digit", timeZone: zona });

export function pintar(m) {
  if (!m.hayDatos) return `<p class="vacio-chico">Aún no has empezado. <a href="${escapar(urlApp("pulso"))}">Configura Pulso</a>.</p>`;
  return `${m.abierto ? `<ul class="filas"><li class="fila-simple"><a class="fila-texto" href="${escapar(urlApp("pulso"))}#r=${encodeURIComponent(m.abierto.id)}">
      <span class="fila-titulo">● ${m.abierto.cierre ? "Responde el cierre del día" : "Tienes un aviso abierto"}</span>
      <span class="fila-meta">hasta las ${escapar(hora(m.abierto.hasta, m.zona))}</span></a></li></ul>` : ""}
    <div class="lineas">
      <div><span>Hoy</span><b>${m.pausa ? "En pausa" : m.total ? `${m.respondidos} de ${m.total}${m.faltan ? ` <span class="sutil">· faltan ${m.faltan}</span>` : ""}` : "Sin avisos"}</b></div>
      ${m.animoHoy != null ? `<div><span>Ánimo de hoy</span><b>${Math.round(m.animoHoy)} <span class="sutil">/ 100</span></b></div>` : ""}
      ${m.animoSemana != null ? `<div><span>Ánimo de la semana</span><b>${Math.round(m.animoSemana)} <span class="sutil">/ 100</span></b></div>` : ""}
      ${m.tasa != null ? `<div><span>Respondidos (7 días)</span><b>${Math.round(m.tasa * 100)} %</b></div>` : ""}
    </div>`;
}

export const agenda = () => [];

export function recordatorios(m) {
  if (!m?.abierto) return [];
  return [{ nivel: "aviso", app: "pulso", orden: 1, texto: `Pulso: ${m.abierto.cierre ? "el cierre del día" : "tienes un aviso"} abierto hasta las ${hora(m.abierto.hasta, m.zona)}` }];
}

export function mini(m) {
  if (!m.hayDatos) return { cifra: "—", unidad: "", detalle: "Sin empezar" };
  return { cifra: `${m.respondidos}/${m.total}`, unidad: "avisos", detalle: m.animoSemana != null ? `ánimo de la semana ${Math.round(m.animoSemana)}` : "hoy" };
}
