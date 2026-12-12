// Tarjeta de Saber: preguntas por repasar hoy, tu porcentaje de aciertos y el último simulacro del Saber Pro.
// Usa los mismos archivos de la app (…/saber-app/js/registros.js, logica.js y el normograma), así que el
// buscador de Inicio también encuentra las fichas de las normas (Ley 1090, Ley 1616, Res. 1995…).
import { urlApp } from "../fuentes.js";
import { escapar } from "../nucleo.js";

export const titulo = "Saber";

export async function resumir(lectura, { hoy }) {
  const base = urlApp("saber") + "js/";
  const [{ desdeRegistros }, L, normas] = await Promise.all([
    import(base + "registros.js"),
    import(base + "logica.js"),
    import(base + "datos/normas.js").then((m) => m.default).catch(() => []),
  ]);
  const d = desdeRegistros(lectura.registros.filter((r) => !r.deleted));
  const progreso = d.progreso || {};
  const intentos = d.intentos || [];
  const respuestas = Object.values(progreso).reduce((s, e) => s + (e.vistos || 0), 0);
  const aciertos = Object.values(progreso).reduce((s, e) => s + (e.aciertos || 0), 0);
  const ultimo = [...intentos].reverse().find((i) => i.tipo === "simulacro" && i.modo === "saberpro");
  const dias = intentos.map((i) => L.hoyISO(new Date(i.fin || i.inicio)));
  for (const e of Object.values(progreso)) if (e.ultima) dias.push(e.ultima);
  return {
    hayDatos: respuestas > 0 || intentos.length > 0,
    pendientes: L.pendientesDeRepaso(progreso, hoy).length,
    pct: respuestas ? aciertos / respuestas : null,
    vistas: Object.keys(progreso).length,
    racha: L.racha(dias, hoy),
    meta: d.ajustes?.meta || 70,
    ultimo: ultimo ? { aciertos: ultimo.aciertos, total: ultimo.total, id: ultimo.id } : null,
    buscables: L.fichasPlanas(normas).map((f) => ({
      titulo: `${f.tema} · ${f.norma}`,
      texto: `${f.norma} ${f.ref} ${f.tema} ${(f.etiquetas || []).join(" ")} ${f.practica}`,
      detalle: `Saber · ${f.ref}`,
      url: `${urlApp("saber")}#normas=${f.normaId}`,
    })),
  };
}

const enlace = (hash = "#inicio") => `${urlApp("saber")}${hash}`;
const pct = (x) => (x === null ? "—" : `${Math.round(x * 100)} %`);

export function pintar(m) {
  if (!m.hayDatos) return `<p class="vacio-chico">Aún no has practicado. <a href="${escapar(enlace("#saberpro"))}">Haz tu primer simulacro del Saber Pro</a>.</p>`;
  const filas = [];
  filas.push(`<li class="fila-simple"><a class="fila-texto" href="${escapar(enlace("#repaso"))}"><span class="fila-titulo">${m.pendientes ? `${m.pendientes} pregunta${m.pendientes === 1 ? "" : "s"} por repasar hoy` : "Nada por repasar hoy ✓"}</span>
    <span class="fila-meta">${pct(m.pct)} de aciertos · ${m.vistas} preguntas vistas${m.racha ? ` · ${m.racha} día${m.racha === 1 ? "" : "s"} seguido${m.racha === 1 ? "" : "s"}` : ""}</span></a></li>`);
  if (m.ultimo) filas.push(`<li class="fila-simple"><a class="fila-texto" href="${escapar(enlace(`#resultado=${m.ultimo.id}`))}"><span class="fila-titulo">Último simulacro: ${m.ultimo.aciertos}/${m.ultimo.total}</span>
    <span class="fila-meta">${m.ultimo.total && m.ultimo.aciertos / m.ultimo.total >= m.meta / 100 ? "pasaste tu meta" : `tu meta es ${m.meta} %`}</span></a></li>`);
  return `<ul class="filas">${filas.join("")}</ul>`;
}

export const agenda = () => [];

export function recordatorios(m) {
  if (!m?.hayDatos || !m.pendientes) return [];
  return [{ nivel: "aviso", app: "saber", orden: 4, texto: `Saber: ${m.pendientes} pregunta${m.pendientes === 1 ? "" : "s"} del Saber Pro por repasar hoy` }];
}

export function mini(m) {
  if (!m.hayDatos) return { cifra: "—", unidad: "", detalle: "Sin práctica aún" };
  return { cifra: pct(m.pct).replace(" %", ""), unidad: "% aciertos", detalle: m.pendientes ? `${m.pendientes} por repasar` : "repaso al día" };
}
