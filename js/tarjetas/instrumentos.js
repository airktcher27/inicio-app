// Tarjeta de Instrumentos: tus pruebas favoritas, las que agregaste y cuántas validaciones nuevas esperan revisión.
// Lee tus marcas de la base local de Instrumentos y el catálogo público de …/instrumentos-app/datos/.
import { urlApp } from "../fuentes.js";
import { escapar } from "../nucleo.js";

async function json(ruta) {
  try {
    const r = await fetch(urlApp("instrumentos") + ruta, { cache: "no-cache" });
    return r.ok ? await r.json() : null;
  } catch {
    return null;
  }
}

export async function resumir(lectura) {
  const vivos = lectura.registros.filter((r) => !r.deleted);
  const de = (col) => vivos.filter((r) => r.col === col);
  const propios = de("propios");
  const favoritas = de("marcas").filter((m) => m.favorito);
  const descartados = new Set(de("descartados").map((d) => d.id));
  const [catalogo, candidatos] = await Promise.all([json("datos/catalogo.json"), json("datos/candidatos.json")]);
  const todos = new Map((catalogo?.instrumentos || []).map((i) => [i.id, i]));
  for (const p of propios) todos.set(p.id, p);
  const nombre = (id) => {
    const i = todos.get(id);
    return i ? (i.sigla ? `${i.sigla} · ${i.nombre}` : i.nombre) : id;
  };
  const yaEnCatalogo = new Set([...todos.values()].flatMap((i) => (i.validaciones || []).map((v) => String(v.doi || "").toLowerCase()).filter(Boolean)));
  const pendientes = candidatos ? (candidatos.candidatos || []).filter((c) => !descartados.has(c.id) && !yaEnCatalogo.has(String(c.doi || "").toLowerCase())).length : null;
  const buscables = [...todos.values()].map((i) => ({
    titulo: i.sigla ? `${i.sigla} · ${i.nombre}` : i.nombre,
    texto: `${i.sigla || ""} ${i.nombre} ${i.constructo || ""}`,
    detalle: "Instrumento validado en Colombia",
    url: `${urlApp("instrumentos")}#ficha/${encodeURIComponent(i.id)}`,
  }));
  return {
    total: todos.size || null,
    propios: propios.length,
    favoritas: favoritas.map((m) => ({ id: m.id, nombre: nombre(m.id) })).slice(0, 5),
    totalFavoritas: favoritas.length,
    pendientes,
    buscables,
  };
}

const enlace = (hash = "#catalogo") => `${urlApp("instrumentos")}${hash}`;

export function pintar(m) {
  const lineas = [];
  if (m.total) lineas.push(`<div><span>En el catálogo</span><b>${m.total}</b></div>`);
  if (m.propios) lineas.push(`<div><span>Agregados por ti</span><b>${m.propios}</b></div>`);
  if (m.pendientes) lineas.push(`<div><span>Por revisar</span><b><a href="${escapar(enlace("#revisar"))}">${m.pendientes}</a></b></div>`);
  const favs = m.favoritas.length
    ? `<div class="subtitulo">Favoritas</div><ul class="filas">${m.favoritas.map((f) => `<li class="fila-simple"><a class="fila-texto" href="${escapar(enlace(`#ficha/${encodeURIComponent(f.id)}`))}"><span class="fila-titulo">★ ${escapar(f.nombre)}</span></a></li>`).join("")}</ul>`
    : `<p class="vacio-chico">Marca con ★ las pruebas que más usas y saldrán aquí. <a href="${escapar(enlace())}">Abrir Instrumentos</a></p>`;
  return `${lineas.length ? `<div class="lineas">${lineas.join("")}</div>` : ""}${favs}`;
}

export const agenda = () => [];

export function recordatorios(m) {
  if (!m?.pendientes) return [];
  return [{ nivel: "info", app: "instrumentos", orden: 8, texto: `${m.pendientes === 1 ? "Hay una validación nueva" : `Hay ${m.pendientes} validaciones nuevas`} por revisar en Instrumentos` }];
}

export function mini(m) {
  return {
    cifra: m.pendientes ? String(m.pendientes) : String(m.totalFavoritas || 0),
    unidad: m.pendientes ? "por revisar" : "favoritas",
    detalle: m.total ? `${m.total} instrumentos en el catálogo` : "Catálogo sin cargar",
  };
}
