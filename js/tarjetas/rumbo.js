// Tarjeta «Rumbo»: novedades del radar de empleo y convocatorias, y la próxima fecha de tu ruta a posgrado y becas.
// Las fechas del catálogo (Colfuturo, Fulbright, DAAD, maestrías) se leen de la propia app Rumbo; si no carga, quedan
// solo las fechas que agregaste tú y los cierres que anotaste en ofertas guardadas.
import { urlApp } from "../fuentes.js";
import { escapar } from "../nucleo.js";

export const titulo = "Rumbo";

const hoyBogota = (ahora) => new Date(ahora - 5 * 3600e3).toISOString().slice(0, 10);
const diasEntre = (a, b) => Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 864e5);
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const fechaCorta = (iso) => { const [, m, d] = iso.split("-").map(Number); return `${d} ${MESES[m - 1]}`; };
const enDias = (d) => (d === 0 ? "hoy" : d === 1 ? "mañana" : `en ${d} días`);

let catalogo = null;
async function cargarCatalogo() {
  if (catalogo) return catalogo;
  try {
    const m = await import(new URL("js/catalogo.js", urlApp("rumbo")).href);
    catalogo = { becas: m.BECAS || [], programas: m.PROGRAMAS || [] };
  } catch {
    catalogo = { becas: [], programas: [] };
  }
  return catalogo;
}

export async function resumir(lectura, { ahora = Date.now() } = {}) {
  const vivos = lectura.registros.filter((r) => !r.deleted);
  const de = (col) => vivos.filter((r) => r.col === col);
  const marcas = Object.fromEntries(de("marcas").map((r) => [r.id, r]));
  const seguimiento = Object.fromEntries(de("seguimiento").map((r) => [r.id, r]));
  const ofertas = de("ofertas").filter((o) => o.titulo);
  const nuevas = ofertas.filter((o) => o.nueva && !marcas[o.id]?.estado && !marcas[o.id]?.vista);
  const guardadas = ofertas.filter((o) => ["guardada", "interesa"].includes(marcas[o.id]?.estado)).length;
  const { becas, programas } = await cargarCatalogo();
  const hoy = hoyBogota(ahora);
  const fechas = [];
  for (const x of [...becas, ...programas, ...de("propios")]) {
    if (!x.nombre || seguimiento[x.id]?.siguiendo === false) continue;
    for (const f of x.fechas || []) if (f.fecha && f.fecha >= hoy) fechas.push({ nombre: x.nombre, etiqueta: f.etiqueta, fecha: f.fecha });
  }
  for (const o of ofertas) {
    const m = marcas[o.id];
    if (m?.cierre && m.cierre >= hoy && !["descartada", "postule"].includes(m.estado)) fechas.push({ nombre: o.titulo, etiqueta: "Cierre de la oferta", fecha: m.cierre });
  }
  fechas.sort((a, b) => a.fecha.localeCompare(b.fecha));
  for (const f of fechas) f.dias = diasEntre(hoy, f.fecha);
  const rev = vivos.find((r) => r.col === "revisor" && r.id === "ultimo");
  return { nuevas: nuevas.length, ejemplos: nuevas.sort((a, b) => (b.vista || 0) - (a.vista || 0)).slice(0, 3).map((o) => o.titulo), guardadas, proximas: fechas.slice(0, 3), buscoEn: rev?.t || 0 };
}

export function pintar(m) {
  const partes = [];
  partes.push(`<div class="lineas">
    <div><span>Novedades del radar</span><b>${m.nuevas}</b></div>
    <div><span>Ofertas guardadas</span><b>${m.guardadas}</b></div></div>`);
  if (m.ejemplos.length) partes.push(`<ul class="filas">${m.ejemplos.map((t) => `<li><span class="fila-texto"><span class="fila-titulo">${escapar(t)}</span></span></li>`).join("")}</ul>`);
  if (m.proximas.length) {
    partes.push(`<div class="subtitulo">Próximas fechas</div><ul class="filas">${m.proximas.map((f) => `<li><span class="fila-texto"><span class="fila-titulo">${escapar(f.etiqueta)} · ${escapar(f.nombre)}</span><span class="fila-meta">${escapar(fechaCorta(f.fecha))} · ${escapar(enDias(f.dias))}</span></span></li>`).join("")}</ul>`);
  } else partes.push(`<p class="vacio-chico">Sin fechas próximas en tu ruta.</p>`);
  partes.push(`<p class="nota-pie"><a href="${escapar(urlApp("rumbo"))}#radar">Abrir el radar</a> · <a href="${escapar(urlApp("rumbo"))}#ruta">Ver la ruta</a></p>`);
  return partes.join("");
}

export function mini(m) {
  const p = m.proximas[0];
  return { cifra: String(m.nuevas), unidad: m.nuevas === 1 ? "novedad" : "novedades", detalle: p ? `${p.etiqueta}: ${enDias(p.dias)}` : "Sin fechas próximas" };
}

export function agenda(m) {
  return m.proximas.filter((f) => f.dias === 0).map((f) => ({ hora: null, titulo: f.etiqueta, detalle: f.nombre, color: "#33452f", tipo: "evento", app: "rumbo" }));
}

export function recordatorios(m) {
  const r = [];
  for (const f of m.proximas) if (f.dias <= 7) r.push({ nivel: f.dias <= 1 ? "alerta" : "aviso", app: "rumbo", orden: 2, texto: `${f.etiqueta} de ${f.nombre} ${enDias(f.dias)}` });
  if (m.nuevas) r.push({ nivel: "info", app: "rumbo", orden: 6, texto: `El radar trajo ${m.nuevas === 1 ? "una novedad" : `${m.nuevas} novedades`} de empleo o convocatorias` });
  return r;
}
