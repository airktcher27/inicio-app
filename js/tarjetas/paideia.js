// Tarjeta de Paideia: qué sigue en tus rutas activas, las tarjetas de repaso de hoy y cuánto estudiaste esta semana.
// Usa el modelo de la propia app (…/paideia-app/js/modelo.js y estudio.js). Sin metas ni rachas, como en Paideia.
// Ojo: Inicio ve Paideia si la usas en la versión web en este dispositivo (la app nativa guarda aparte), o si en este
// navegador abriste Paideia web una vez y la conectaste: entonces baja lo último del repo cifrado.
import { urlApp } from "../fuentes.js";
import { escapar, sumarDias, inicioSemana } from "../nucleo.js";

const duracion = (min) => {
  min = Math.round(min || 0);
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60), m = min % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
};

export async function resumir(lectura, { hoy }) {
  const base = urlApp("paideia") + "js/";
  const [{ desdeRegistros }, modelo, estudio] = await Promise.all([import(base + "registros.js"), import(base + "modelo.js"), import(base + "estudio.js")]);
  const d = modelo.normalizarDatos(desdeRegistros(lectura.registros));
  const activas = modelo.rutasActivas(d).map((ruta) => {
    const r = modelo.resumenRuta(d, ruta);
    return r.siguiente ? { id: ruta.id, nombre: ruta.nombre, porcentaje: r.porcentaje, hechos: r.hechos, total: r.total, siguiente: r.siguiente.paso.titulo, pasoId: r.siguiente.paso.id, minutos: r.siguiente.paso.minutos || null } : null;
  }).filter(Boolean);
  const cola = estudio.colaRepaso(d);
  const porDia = modelo.minutosPorDia(d);
  const lunes = inicioSemana(hoy);
  let semana = 0;
  for (let i = 0; i < 7; i++) semana += porDia.get(sumarDias(lunes, i)) || 0;
  return {
    hoy, activas, minutosHoy: porDia.get(hoy) || 0, semana,
    repaso: { total: cola.total, vencidas: cola.vencidas.length, nuevas: cola.nuevas.length },
    tarjetas: d.tarjetas.length, conceptos: d.conceptos.length,
    buscables: [
      ...d.rutas.map((r) => ({ titulo: r.nombre, texto: `${r.nombre} ${r.objetivo || ""}`, detalle: "Ruta", hash: `#ruta/${r.id}` })),
      ...d.recursos.map((r) => ({ titulo: r.titulo, texto: `${r.titulo} ${r.autor || ""}`, detalle: [r.autor, "Recurso"].filter(Boolean).join(" · "), hash: `#ficha/${r.id}` })),
      ...d.conceptos.map((c) => ({ titulo: c.termino, texto: `${c.termino} ${c.definicion || ""}`, detalle: "Concepto del glosario", hash: "#glosario" })),
    ],
  };
}

const enlace = (hash) => urlApp("paideia") + hash;

export function pintar(m) {
  const partes = [];
  if (m.repaso.total) {
    partes.push(`<a class="fila-simple" href="${escapar(enlace("#repaso"))}" style="text-decoration:none;color:inherit;display:block;margin-bottom:6px">
      <span class="fila-texto"><span class="fila-titulo">↻ ${m.repaso.total} ${m.repaso.total === 1 ? "tarjeta" : "tarjetas"} para repasar</span>
      <span class="fila-meta">${m.repaso.vencidas} por repasar · ${m.repaso.nuevas} nuevas</span></span></a>`);
  }
  partes.push(`<div class="subtitulo">Sigue en tus rutas</div>`);
  partes.push(m.activas.length
    ? `<ul class="filas">${m.activas.slice(0, 3).map((r) => `<li class="fila-simple"><a class="fila-texto" href="${escapar(enlace(`#ruta/${r.id}`))}">
        <span class="fila-titulo">${escapar(r.siguiente)}</span><span class="fila-meta">${escapar(r.nombre)} · ${r.porcentaje} %${r.minutos ? ` · ${duracion(r.minutos)}` : ""}</span></a></li>`).join("")}</ul>`
    : `<p class="vacio-chico">Sin rutas activas.</p>`);
  partes.push(`<div class="lineas"><div><span>Hoy</span><b>${m.minutosHoy ? duracion(m.minutosHoy) : "—"}</b></div><div><span>Esta semana</span><b>${m.semana ? duracion(m.semana) : "—"}</b></div>${m.conceptos ? `<div><span>Glosario</span><b>${m.conceptos}</b></div>` : ""}</div>`);
  return partes.join("");
}

// El repaso pendiente sale en "Hoy" como una tarea sin hora.
export function agenda(m) {
  return m.repaso.total ? [{ tipo: "paideia", hora: null, titulo: `Repasar ${m.repaso.total} ${m.repaso.total === 1 ? "tarjeta" : "tarjetas"}`, detalle: "Paideia", color: "#33452f", hecho: false }] : [];
}

// Sin avisos: Paideia no tiene metas ni rachas.
export const recordatorios = () => [];

export function mini(m) {
  const s = m.activas[0];
  return { cifra: m.semana ? duracion(m.semana) : "0 min", unidad: "esta semana", detalle: m.repaso.total ? `${m.repaso.total} para repasar` : s ? `Sigue: ${s.siguiente}` : "" };
}
