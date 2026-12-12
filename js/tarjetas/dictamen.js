// Tarjeta de Dictamen: los dictámenes en elaboración, cuántos requisitos les faltan y la próxima entrega.
// Usa los mismos archivos de la app (…/dictamen-app/js/modelo.js y validar.js). Por privacidad no muestra
// nombres de personas evaluadas: solo el nombre corto o el radicado de cada dictamen.
import { urlApp } from "../fuentes.js";
import { escapar, diferenciaDias, enDias } from "../nucleo.js";

export const titulo = "Dictamen";

export async function resumir(lectura, { hoy }) {
  const base = urlApp("dictamen") + "js/";
  const [{ desdeRegistros }, V] = await Promise.all([import(base + "modelo.js"), import(base + "validar.js")]);
  const d = desdeRegistros(lectura.registros.filter((r) => !r.deleted));
  const nombre = (x) => x.titulo || (x.radicado ? `Radicado ${x.radicado}` : "Dictamen sin título");
  const abiertos = (d.dictamenes || []).filter((x) => x.estado === "borrador").map((x) => {
    const r = V.revisar(d, x);
    const faltan = r.requisitos.filter((q) => q.bloquea && !q.ok).length;
    return { id: x.id, nombre: nombre(x), faltan, dias: /^\d{4}-\d{2}-\d{2}$/.test(x.entrega || "") ? diferenciaDias(hoy, x.entrega) : null };
  }).sort((a, b) => (a.dias ?? 9999) - (b.dias ?? 9999));
  return {
    hayDatos: (d.dictamenes || []).length > 0,
    abiertos,
    entregados: (d.dictamenes || []).filter((x) => x.estado === "entregado").length,
    buscables: (d.dictamenes || []).map((x) => ({ titulo: nombre(x), texto: `${nombre(x)} ${x.despacho || ""} ${x.radicado || ""}`, detalle: "Dictamen", url: `${urlApp("dictamen")}#d=${x.id}` })),
  };
}

const enlace = (hash = "#dictamenes") => `${urlApp("dictamen")}${hash}`;
const entrega = (n) => (n < 0 ? `entrega vencida hace ${-n} día${n === -1 ? "" : "s"}` : `entrega ${enDias(n)}`);

export function pintar(m) {
  if (!m.hayDatos) return `<p class="vacio-chico">Aún no tienes dictámenes. <a href="${escapar(enlace())}">Empieza uno en Dictamen</a>.</p>`;
  if (!m.abiertos.length) return `<p class="vacio-chico">No tienes dictámenes en elaboración. ✓</p>`;
  return `<ul class="filas">${m.abiertos.slice(0, 4).map((x) => `<li class="fila-simple"><a class="fila-texto" href="${escapar(enlace(`#d=${x.id}`))}">
      <span class="fila-titulo">${escapar(x.nombre)}</span>
      <span class="fila-meta">${x.faltan ? `faltan ${x.faltan} requisito${x.faltan === 1 ? "" : "s"}` : "listo para exportar"}${x.dias !== null ? ` · ${escapar(entrega(x.dias))}` : ""}</span></a></li>`).join("")}</ul>`;
}

export const agenda = () => [];

export function recordatorios(m) {
  if (!m?.hayDatos) return [];
  return m.abiertos.filter((x) => x.dias !== null && x.dias <= 3).map((x) => ({
    nivel: x.dias <= 1 ? "alerta" : "aviso", app: "dictamen", orden: 2,
    texto: `Dictamen «${x.nombre}»: ${entrega(x.dias)}${x.faltan ? `, faltan ${x.faltan} requisito${x.faltan === 1 ? "" : "s"}` : ""}`,
  }));
}

export function mini(m) {
  if (!m.hayDatos) return { cifra: "—", unidad: "", detalle: "Sin dictámenes" };
  const prox = m.abiertos.find((x) => x.dias !== null);
  return { cifra: String(m.abiertos.length), unidad: "en curso", detalle: prox ? entrega(prox.dias) : `${m.entregados} entregado${m.entregados === 1 ? "" : "s"}` };
}
