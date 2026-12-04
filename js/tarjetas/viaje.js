// Tarjeta de Viaje: cuenta regresiva y pendientes antes de salir; durante el viaje, el día, lo de hoy y dónde duermes.
// Usa los mismos archivos de la app (…/viaje-app/js/registros.js y nucleo.js).
import { urlApp } from "../fuentes.js";
import { escapar, horaBonita } from "../nucleo.js";

export async function resumir(lectura, { hoy }) {
  const base = urlApp("viaje") + "js/";
  const [{ desdeRegistros }, N] = await Promise.all([import(base + "registros.js"), import(base + "nucleo.js")]);
  N.estado.datos = desdeRegistros(lectura.registros.filter((r) => !r.deleted));
  const v = N.viajeSugerido();
  if (!v || hoy > v.fin) return { hoy, viaje: null };
  N.estado.viajeId = v.id;
  const evento = ({ e, papel }) => ({
    id: e.id, tipo: e.tipo, icono: N.TIPOS_EVENTO[e.tipo]?.icono || "📌", titulo: e.titulo,
    hora: e.tipo === "hotel" ? (papel === "salida" ? e.horaFin : e.hora) : papel === "sigue" ? null : e.hora,
    papel,
  });
  const durante = hoy >= v.inicio;
  const s = N.siguienteEvento();
  const noche = durante ? N.hospedajeDeLaNoche(hoy) : null;
  const pendientes = N.eventosOrdenados(N.delViaje("eventos").filter((e) => e.tipo === "pendiente"));
  return {
    hoy,
    viaje: { id: v.id, nombre: v.nombre, inicio: v.inicio, fin: v.fin, paises: v.paises.map((p) => N.PAISES[p]?.bandera || "").join(" ") },
    durante,
    faltan: durante ? 0 : N.diasEntre(hoy, v.inicio),
    dia: durante ? N.diasEntre(v.inicio, hoy) + 1 : 0,
    total: N.diasEntre(v.inicio, v.fin) + 1,
    deHoy: durante ? N.eventosDelDia(hoy).map(evento) : [],
    proximo: s ? { icono: N.TIPOS_EVENTO[s.e.tipo]?.icono || "📌", titulo: s.e.titulo, fecha: s.e.fecha, hora: s.e.hora, fechaTexto: N.fechaCorta(s.e.fecha) } : null,
    noche: noche ? { titulo: noche.titulo, sale: N.fechaCorta(noche.fechaFin) } : null,
    pendientes: pendientes.map((e) => ({ titulo: e.titulo, fecha: e.fecha ? N.fechaCorta(e.fecha) : "" })),
    sinHospedaje: N.nochesSinHospedaje(v).length,
    buscables: N.eventosOrdenados().map((e) => ({
      titulo: e.titulo,
      texto: `${e.titulo} ${e.proveedor || ""} ${e.direccion || ""} ${v.nombre}`,
      detalle: [e.fecha ? N.fechaCorta(e.fecha) : "", N.TIPOS_EVENTO[e.tipo]?.nombre].filter(Boolean).join(" · "),
      hash: "#itinerario",
    })),
  };
}

const enlace = (hash = "#hoy") => `${urlApp("viaje")}${hash}`;

export function pintar(m) {
  if (!m.viaje) return `<p class="vacio-chico">Sin viajes próximos. <a href="${escapar(enlace())}">Planear uno</a>.</p>`;
  const partes = [];
  partes.push(`<div class="lineas">
    <div><span>${escapar(m.viaje.nombre)} ${escapar(m.viaje.paises)}</span><b>${m.durante ? `Día ${m.dia} de ${m.total}` : m.faltan === 1 ? "Mañana" : `En ${m.faltan} días`}</b></div>
  </div>`);
  if (m.durante) {
    partes.push(`<div class="subtitulo">Hoy</div>`);
    partes.push(m.deHoy.length
      ? `<ul class="filas">${m.deHoy.map((e) => `<li class="fila-simple"><a class="fila-texto" href="${escapar(enlace())}">
          <span class="fila-titulo">${e.icono} ${escapar(e.titulo)}</span>
          <span class="fila-meta">${e.papel === "salida" ? "Salida" : e.papel === "entrada" ? "Llegada" : ""} ${e.hora ? escapar(horaBonita(e.hora)) : ""}</span></a></li>`).join("")}</ul>`
      : `<p class="vacio-chico">Día libre en el plan.</p>`);
    if (m.noche) partes.push(`<div class="lineas"><div><span>🌙 Esta noche</span><b>${escapar(m.noche.titulo)}</b></div></div>`);
  }
  if (m.proximo && (!m.durante || m.proximo.fecha > m.hoy)) {
    partes.push(`<div class="subtitulo">Lo próximo</div><ul class="filas"><li class="fila-simple"><a class="fila-texto" href="${escapar(enlace("#itinerario"))}">
      <span class="fila-titulo">${m.proximo.icono} ${escapar(m.proximo.titulo)}</span>
      <span class="fila-meta">${escapar(m.proximo.fechaTexto)}${m.proximo.hora ? ` · ${escapar(horaBonita(m.proximo.hora))}` : ""}</span></a></li></ul>`);
  }
  if (!m.durante && (m.pendientes.length || m.sinHospedaje)) {
    partes.push(`<div class="subtitulo">Falta por definir</div><ul class="filas">${m.pendientes.map((p) => `<li class="fila-simple"><a class="fila-texto" href="${escapar(enlace("#itinerario"))}">
      <span class="fila-titulo">❓ ${escapar(p.titulo)}</span><span class="fila-meta">${escapar(p.fecha)}</span></a></li>`).join("")}
      ${m.sinHospedaje ? `<li class="fila-simple"><span class="fila-texto"><span class="fila-titulo">🏨 ${m.sinHospedaje} noche${m.sinHospedaje === 1 ? "" : "s"} sin hospedaje</span></span></li>` : ""}</ul>`);
  }
  return partes.join("");
}

// Lo del viaje de hoy va en "Hoy".
export function agenda(m) {
  if (!m.viaje || !m.durante) return [];
  return m.deHoy.filter((e) => e.papel !== "sigue").map((e) => ({
    tipo: "viaje", hora: e.hora || null, titulo: `${e.icono} ${e.titulo}`,
    detalle: `Viaje · ${e.papel === "salida" ? "salida del hotel" : e.papel === "entrada" ? "llegada al hotel" : m.viaje.nombre}`, color: "#2b7fc4", hecho: false,
  }));
}

// A 15 días o menos de salir, lo que falta por definir sale en Recordatorios.
export function recordatorios(m) {
  if (!m.viaje || m.durante || m.faltan > 15) return [];
  const r = m.pendientes.map((p) => ({ nivel: "aviso", app: "viaje", orden: 2, texto: `Falta para el viaje: ${p.titulo.replace(/\s*\(.*\)$/, "")}` }));
  if (m.sinHospedaje) r.push({ nivel: "aviso", app: "viaje", orden: 2, texto: `${m.viaje.nombre}: ${m.sinHospedaje} noche${m.sinHospedaje === 1 ? "" : "s"} sin hospedaje` });
  return r;
}

export function mini(m) {
  if (!m.viaje) return { cifra: "—", unidad: "", detalle: "Sin viajes próximos" };
  if (m.durante) return { cifra: String(m.dia), unidad: `de ${m.total}`, detalle: m.noche ? `Esta noche: ${m.noche.titulo}` : m.viaje.nombre };
  return { cifra: String(m.faltan), unidad: m.faltan === 1 ? "día" : "días", detalle: `${m.viaje.nombre}${m.pendientes.length ? ` · faltan ${m.pendientes.length}` : ""}` };
}
