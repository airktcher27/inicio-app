// Tarjeta de Viñeta: capítulos nuevos por leer en tus series, próximos tomos y lo que leíste esta semana.
// Usa los mismos archivos de la app (…/vineta-app/js/registros.js y calculos.js).
import { urlApp } from "../fuentes.js";
import { escapar, diferenciaDias } from "../nucleo.js";

export async function resumir(lectura, { hoy, ahora = Date.now() }) {
  const base = urlApp("vineta") + "js/";
  const [{ desdeRegistros }, C] = await Promise.all([import(base + "registros.js"), import(base + "calculos.js")]);
  const d = desdeRegistros(lectura.registros.filter((r) => !r.deleted));
  const r = C.resumen(d, { hoy, ahoraMs: ahora });
  return {
    hayDatos: (d.series || []).length > 0,
    leyendo: r.leyendo,
    capsPorLeer: r.capsPorLeer,
    nuevas: r.nuevas.slice(0, 4).map((x) => ({ titulo: x.serie.titulo, faltan: x.faltan, ultimo: x.caps[0]?.num ?? null })),
    cuantasNuevas: r.nuevas.length,
    proximos: r.proximos.map((p) => ({ titulo: p.serie.titulo, texto: p.texto, fecha: p.fecha, dias: diferenciaDias(hoy, p.fecha) })),
    leidosSemana: r.leidosSemana,
  };
}

const enlace = (hash = "#leyendo") => `${urlApp("vineta")}${hash}`;
const cuando = (n) => (n === 0 ? "hoy" : n === 1 ? "mañana" : `en ${n} días`);
const numero = (n) => String(Math.round(n * 100) / 100).replace(".", ",");

export function pintar(m) {
  if (!m.hayDatos) return `<p class="vacio-chico">Aún no anotas series. <a href="${escapar(enlace())}">Agrega lo que lees</a> y aquí verás los capítulos nuevos.</p>`;
  const partes = [`<div class="lineas">
    <div><span>Por leer</span><b>${m.capsPorLeer ? `${m.capsPorLeer} ${m.capsPorLeer === 1 ? "capítulo" : "capítulos"} <span class="sutil">· ${m.cuantasNuevas} ${m.cuantasNuevas === 1 ? "serie" : "series"}</span>` : "al día"}</b></div>
    <div><span>Esta semana leíste</span><b>${m.leidosSemana ? numero(m.leidosSemana) : "nada aún"}</b></div>
  </div>`];
  if (m.nuevas.length) {
    partes.push(`<div class="subtitulo">Capítulos nuevos</div><ul class="filas">${m.nuevas.map((x) => `<li class="fila-simple"><a class="fila-texto" href="${escapar(enlace("#novedades"))}">
      <span class="fila-titulo">📖 ${escapar(x.titulo)}</span>
      <span class="fila-meta">${x.faltan} por leer${x.ultimo !== null ? ` · último: cap. ${numero(x.ultimo)}` : ""}</span></a></li>`).join("")}</ul>`);
  }
  if (m.proximos.length) {
    partes.push(`<div class="subtitulo">Próximos tomos</div><ul class="filas">${m.proximos.map((p) => `<li class="fila-simple"><a class="fila-texto" href="${escapar(enlace("#novedades"))}">
      <span class="fila-titulo">🗓️ ${escapar(p.titulo)}</span>
      <span class="fila-meta">${escapar(p.texto)} · ${cuando(p.dias)}</span></a></li>`).join("")}</ul>`);
  }
  return partes.join("");
}

// El día que sale un tomo que anotaste, aparece en Hoy.
export function agenda(m) {
  return (m.proximos || []).filter((p) => p.dias === 0).map((p) => ({ hora: null, titulo: `Sale ${p.texto}`, detalle: p.titulo, color: "#e8604c", tipo: "evento", app: "vineta" }));
}

export function recordatorios(m) {
  const r = [];
  for (const p of m.proximos || []) if (p.dias <= 1) r.push({ nivel: "info", app: "vineta", orden: 7, texto: `${p.titulo}: ${p.texto} sale ${cuando(p.dias)}` });
  return r;
}

export function mini(m) {
  if (!m.hayDatos) return { cifra: "—", unidad: "", detalle: "Sin series" };
  return { cifra: String(m.capsPorLeer), unidad: m.capsPorLeer === 1 ? "cap. por leer" : "caps. por leer", detalle: `${m.leyendo} ${m.leyendo === 1 ? "serie" : "series"} en curso` };
}
