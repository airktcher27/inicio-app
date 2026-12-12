// Tarjeta de Tesis: el proyecto en el que estás, cuánto llevas, qué sigue y los comentarios abiertos (los de Claude también).
// Usa los mismos archivos de la app (…/tesis-app/js/registros.js y tesis.js).
import { urlApp } from "../fuentes.js";
import { escapar } from "../nucleo.js";

export async function resumir(lectura) {
  const base = urlApp("tesis") + "js/";
  const [{ desdeRegistros }, T] = await Promise.all([import(base + "registros.js"), import(base + "tesis.js")]);
  const d = desdeRegistros(lectura.registros.filter((r) => !r.deleted));
  const proyectos = d.proyectos || [];
  const activo = proyectos.find((p) => p.id === d.ajustes?.proyectoActivo)
    || [...proyectos].sort((a, b) => String(b.actualizado).localeCompare(String(a.actualizado)))[0];
  const buscables = [
    ...proyectos.map((p) => ({ titulo: p.titulo, texto: `${p.titulo} ${p.pregunta || ""}`, detalle: "Proyecto", url: `${urlApp("tesis")}#idea` })),
    ...(d.secciones || []).map((s) => {
      const p = proyectos.find((x) => x.id === s.proyecto);
      return { titulo: `${s.titulo} · ${p?.titulo || ""}`, texto: `${s.titulo} ${s.md || ""}`, detalle: "Sección del borrador", url: `${urlApp("tesis")}#borrador/${s.id}` };
    }),
  ];
  if (!activo) return { hayDatos: false, buscables };
  const secs = (d.secciones || []).filter((s) => s.proyecto === activo.id).sort((a, b) => (a.orden || 0) - (b.orden || 0));
  const palabras = secs.reduce((n, s) => n + T.palabras(s.md || ""), 0);
  const meta = secs.reduce((n, s) => n + (Number(s.meta) || 0), 0);
  const coms = (d.comentarios || []).filter((c) => c.proyecto === activo.id && c.estado !== "resuelto");
  const siguiente = secs.find((s) => s.estado !== "lista" && T.palabras(s.md || "") < (Number(s.meta) || 1)) || secs.find((s) => s.estado !== "lista");
  return {
    hayDatos: true,
    titulo: activo.titulo,
    pregunta: activo.pregunta || "",
    palabras, meta,
    listas: secs.filter((s) => s.estado === "lista").length,
    total: secs.length,
    siguiente: siguiente ? { id: siguiente.id, titulo: siguiente.titulo, palabras: T.palabras(siguiente.md || ""), meta: Number(siguiente.meta) || 0 } : null,
    comentarios: coms.length,
    deClaude: coms.filter((c) => c.autor === "claude").length,
    otros: proyectos.length - 1,
    buscables,
  };
}

const enlace = (hash = "#borrador") => `${urlApp("tesis")}${hash}`;
const miles = (n) => n.toLocaleString("es-CO");

export function pintar(m) {
  if (!m.hayDatos) return `<p class="vacio-chico">Aún no tienes proyectos. <a href="${escapar(enlace("#idea"))}">Empieza uno en Tesis</a>.</p>`;
  const avance = m.meta ? Math.min(100, Math.round((m.palabras / m.meta) * 100)) : 0;
  return `<a class="fila-titulo" href="${escapar(enlace("#idea"))}">${escapar(m.titulo)}</a>
    ${m.pregunta ? `<p class="sutil">${escapar(m.pregunta)}</p>` : ""}
    <div class="lineas">
      <div><span>Palabras</span><b>${miles(m.palabras)}${m.meta ? ` de ${miles(m.meta)} <span class="sutil">· ${avance} %</span>` : ""}</b></div>
      <div><span>Secciones listas</span><b>${m.listas} de ${m.total}</b></div>
      ${m.comentarios ? `<div><span>Comentarios abiertos</span><b>${m.comentarios}${m.deClaude ? ` <span class="sutil">· ${m.deClaude} de Claude</span>` : ""}</b></div>` : ""}
    </div>
    ${m.siguiente ? `<ul class="filas"><li class="fila-simple"><a class="fila-texto" href="${escapar(enlace(`#borrador/${m.siguiente.id}`))}">
      <span class="fila-titulo">✎ Sigue con ${escapar(m.siguiente.titulo)}</span>
      <span class="fila-meta">${miles(m.siguiente.palabras)}${m.siguiente.meta ? ` de ${miles(m.siguiente.meta)}` : ""} palabras</span></a></li></ul>` : ""}`;
}

export function recordatorios(m) {
  if (!m.hayDatos || !m.deClaude) return [];
  return [{ nivel: "info", app: "tesis", orden: 5, texto: `Claude dejó ${m.deClaude === 1 ? "un comentario" : `${m.deClaude} comentarios`} en «${m.titulo}»` }];
}

export function mini(m) {
  if (!m.hayDatos) return { cifra: "—", unidad: "", detalle: "Sin proyectos" };
  return { cifra: miles(m.palabras), unidad: "palabras", detalle: `${m.listas} de ${m.total} secciones listas${m.comentarios ? ` · ${m.comentarios} comentario${m.comentarios === 1 ? "" : "s"}` : ""}` };
}
