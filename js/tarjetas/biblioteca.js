// Tarjeta de Biblioteca: lo que estás leyendo (papel y lector), lo siguiente en tus rutas y lo leído este año.
// Usa el modelo de la propia app (…/biblioteca-app/js/modelo.js), que junta obras, ediciones e inventario de la Estación.
import { urlApp } from "../fuentes.js";
import { escapar, hace } from "../nucleo.js";

export async function resumir(lectura, { hoy }) {
  const base = urlApp("biblioteca") + "js/";
  const [{ desdeRegistros }, nucleo, modelo] = await Promise.all([import(base + "registros.js"), import(base + "nucleo.js"), import(base + "modelo.js")]);
  const d = desdeRegistros(lectura.registros);
  nucleo.estado.datos = { ...d, obras: d.obras || [], ediciones: d.ediciones || [], digitales: d.digitales || [], rutas: d.rutas || [] };
  nucleo.estado.inventario = lectura.extra?.inventario || null;
  const todas = modelo.construir();
  // Las lecturas de clase (por capítulos) no van en "Leyendo ahora", igual que en la app.
  const libros = todas.filter((e) => !e.universidad && !e.soloDeseo);
  const leyendo = libros.filter((e) => e.estado === "leyendo").sort((a, b) => (b.ultimaVez || "").localeCompare(a.ultimaVez || ""))
    .map((e) => ({ titulo: e.titulo, autores: (e.autores || []).join(", "), avance: e.avance, fuente: e.fuente, ultimaVez: e.ultimaVez }));
  const anio = hoy.slice(0, 4);
  const terminados = libros.filter((e) => e.estado === "terminado" && (e.fin || e.ultimaVez || "").startsWith(anio)).length;
  const rutas = (nucleo.estado.datos.rutas || []).map((r) => {
    const x = modelo.resumenRuta(r, todas);
    if (!x.siguiente) return null;
    const sig = x.siguiente;
    return { nombre: r.nombre, hechos: x.hechos, total: x.total, siguiente: sig.entrada?.titulo || sig.paso.texto || "Siguiente paso" };
  }).filter(Boolean);
  const deseos = todas.filter((e) => e.deseo).length;
  const inv = nucleo.estado.inventario;
  const ESTADOS = { leyendo: "Leyendo", "por-leer": "Por leer", terminado: "Terminado", abandonado: "Abandonado" };
  const buscables = todas.map((e) => ({ titulo: e.titulo, texto: `${e.titulo} ${(e.autores || []).join(" ")} ${e.categoria || ""} ${e.materia || ""}`,
    detalle: [(e.autores || []).join(", "), ESTADOS[e.estado] || (e.soloDeseo ? "Deseo" : ""), e.enPapel ? "papel" : "", e.digitales?.length ? (e.enLector ? "en el lector" : "digital") : ""].filter(Boolean).join(" · ") }));
  return { leyendo, terminados, rutas, deseos, anio, inventario: inv ? { savedAt: inv.savedAt || inv.recibido || null } : null, buscables };
}

export function pintar(m) {
  const partes = [];
  partes.push(`<div class="subtitulo">Leyendo ahora</div>`);
  partes.push(m.leyendo.length
    ? `<ul class="filas">${m.leyendo.slice(0, 4).map((e) => `<li class="fila-libro">
        <span class="fila-texto"><span class="fila-titulo">${escapar(e.titulo)}</span>
          <span class="fila-meta">${escapar(e.autores)}${e.fuente ? ` · ${e.fuente === "papel" ? "papel" : "lector"}` : ""}${e.ultimaVez ? ` · ${escapar(hace(new Date(e.ultimaVez).getTime()))}` : ""}</span>
          ${e.avance != null ? `<div class="pista"><div class="relleno mv-llena" style="width:${Math.round(e.avance * 100)}%"></div></div>` : ""}</span>
        <span class="porcentaje">${e.avance != null ? `${Math.round(e.avance * 100)} %` : ""}</span></li>`).join("")}</ul>`
    : `<p class="vacio-chico">Nada a medias.</p>`);
  if (m.rutas.length) {
    partes.push(`<div class="subtitulo">Sigue en tus rutas</div><ul class="filas">${m.rutas.slice(0, 3).map((r) => `<li class="fila-simple">
      <span class="fila-texto"><span class="fila-titulo">${escapar(r.siguiente)}</span><span class="fila-meta">${escapar(r.nombre)} · ${r.hechos}/${r.total}</span></span></li>`).join("")}</ul>`);
  }
  partes.push(`<div class="lineas"><div><span>Terminados en ${m.anio}</span><b>${m.terminados}</b></div>${m.deseos ? `<div><span>Lista de deseos</span><b>${m.deseos}</b></div>` : ""}</div>`);
  return partes.join("");
}

export const agenda = () => [];

export function recordatorios(m) {
  const r = [];
  if (m.inventario?.savedAt && Date.now() - new Date(m.inventario.savedAt).getTime() > 14 * 864e5) {
    r.push({ nivel: "info", app: "biblioteca", texto: `La Estación del lector no sube el inventario desde ${hace(new Date(m.inventario.savedAt).getTime())}` });
  }
  return r;
}

// Resumen corto para la tarjeta pequeña de Inicio.
export function mini(m) {
  const primero = m.leyendo[0];
  return {
    cifra: String(m.leyendo.length),
    unidad: "leyendo",
    detalle: primero ? primero.titulo : `${m.terminados} terminado${m.terminados === 1 ? "" : "s"} en ${m.anio}`,
  };
}
