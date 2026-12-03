// Tarjeta de Semestre: tareas, clases de hoy, próximas evaluaciones y cómo vas en cada materia.
// Usa los módulos de la propia app (mismos cálculos), traídos de …/semestre-app/js/.
import { urlApp } from "../fuentes.js";
import { escapar, sumarDias, fechaRelativa, horaBonita, decimal, deISO, diferenciaDias } from "../nucleo.js";

const PRIORIDAD = { 1: "#d1453b", 2: "#eb8909", 3: "#246fe0", 4: "var(--texto-3)" };
const TIPOS_CLASE = { clase: "Clase", laboratorio: "Laboratorio", tutoria: "Tutoría", otro: "Otro" };
const TIPOS_EVALUACION = { entrega: "Entrega", parcial: "Parcial" };

export async function resumir(lectura, { hoy }) {
  const base = urlApp("semestre") + "js/";
  const [{ desdeRegistros }, calc] = await Promise.all([import(base + "registros.js"), import(base + "calculos.js")]);
  const d = desdeRegistros(lectura.registros);
  const notaAprobacion = d.ajustes?.notaAprobacion ?? 3.0;
  const semestres = d.semestres || [];
  let activoId = null;
  try { activoId = JSON.parse(localStorage.getItem("semestre:semestreActivo")); } catch {}
  const s = semestres.find((x) => x.id === activoId) || [...semestres].reverse().find((x) => !x.archivado) || semestres[semestres.length - 1] || null;

  const listas = new Map((d.listas || []).map((l) => [l.id, l]));
  const materiaDe = (dest) => {
    const sem = semestres.find((x) => x.id === dest.semestreId) || s;
    return sem?.materias?.find((m) => m.id === dest.id) || null;
  };
  const destino = (t) => {
    const x = t.destino || { tipo: "bandeja" };
    if (x.tipo === "lista") { const l = listas.get(x.id); return { nombre: l?.nombre || (x.id === "personal" ? "Personal" : "Lista"), color: l?.color || (x.id === "personal" ? "#2b7fc4" : "var(--texto-3)"), simbolo: "#" }; }
    if (x.tipo === "materia") { const m = materiaDe(x); return { nombre: m?.nombre || "Materia", color: m?.color || "var(--texto-3)", simbolo: "●" }; }
    return { nombre: "Bandeja", color: "var(--texto-3)", simbolo: "▢" };
  };

  const pendientes = (d.tareas || []).filter((t) => !t.hecha).map((t) => ({ ...t, dest: destino(t) }));
  const porMomento = (a, b) => (a.fecha || "9999").localeCompare(b.fecha || "9999") || (a.hora || "99").localeCompare(b.hora || "99") || (a.prioridad || 4) - (b.prioridad || 4);
  const limite = sumarDias(hoy, 7);
  const vencidas = pendientes.filter((t) => t.fecha && t.fecha < hoy).sort(porMomento);
  const deHoy = pendientes.filter((t) => t.fecha === hoy).sort(porMomento);
  // Las evaluaciones tienen su propia sección: aquí no se repiten.
  const proximas = pendientes.filter((t) => !t.evaluacion && t.fecha && t.fecha > hoy && t.fecha <= limite).sort(porMomento);
  const evaluaciones = pendientes
    .filter((t) => t.evaluacion && t.fecha && t.fecha >= hoy && t.fecha <= sumarDias(hoy, 14))
    .sort(porMomento)
    .map((t) => ({ ...t, tipoEval: TIPOS_EVALUACION[t.evaluacion.tipo] || "Evaluación" }));

  const dia = deISO(hoy).getDay();
  const clasesHoy = s && !s.archivado
    ? (s.horario || []).filter((b) => b.dia === dia).map((b) => {
        const m = (s.materias || []).find((x) => x.id === b.materiaId);
        return m && !m.cancelada ? { ...b, materia: m.nombre, color: m.color, tipoNombre: b.tipo && b.tipo !== "clase" ? TIPOS_CLASE[b.tipo] : "" } : null;
      }).filter(Boolean).sort((a, b) => a.inicio.localeCompare(b.inicio))
    : [];

  const materias = s ? (s.materias || []).filter((m) => !m.cancelada).map((m) => {
    const r = calc.resumenMateria(m);
    return { nombre: m.nombre, color: m.color, nota: r.promedioEvaluado, evaluado: r.evaluado, estado: calc.estadoMateria(r, notaAprobacion) };
  }) : [];
  const resumenSem = s ? calc.resumenSemestre(s) : null;
  let papa = null;
  try { papa = calc.papaConEnCurso(semestres, notaAprobacion); } catch {}

  // Para las acciones rápidas: a dónde puede ir una tarea nueva.
  const destinos = [
    { valor: JSON.stringify({ tipo: "bandeja" }), nombre: "Bandeja de entrada", grupo: "" },
    ...[...listas.values()].map((l) => ({ valor: JSON.stringify({ tipo: "lista", id: l.id }), nombre: `# ${l.nombre}`, grupo: "Mis listas" })),
    ...(listas.has("personal") ? [] : [{ valor: JSON.stringify({ tipo: "lista", id: "personal" }), nombre: "# Personal", grupo: "Mis listas" }]),
    ...(s && !s.archivado ? (s.materias || []).filter((m) => !m.cancelada).map((m) => ({ valor: JSON.stringify({ tipo: "materia", semestreId: s.id, id: m.id }), nombre: `● ${m.nombre}`, grupo: `Materias ${s.nombre}` })) : []),
  ];
  // Para el buscador y los avisos a la hora del recordatorio.
  const buscables = [
    ...(d.tareas || []).map((t) => ({ titulo: t.titulo || "(sin título)", texto: `${t.titulo || ""} ${t.descripcion || ""}`,
      detalle: [t.hecha ? "Hecha" : "Tarea", t.fecha ? fechaRelativa(t.fecha, hoy) : "", destino(t).nombre].filter(Boolean).join(" · "), hecha: !!t.hecha, hash: "#tareas" })),
    ...semestres.flatMap((x) => (x.materias || []).map((m) => ({ titulo: m.nombre, texto: `${m.nombre} ${m.codigo || ""} ${m.docente || ""}`, detalle: `Materia · ${x.nombre}`, hash: "#notas" }))),
  ];
  const conRecordatorio = pendientes.filter((t) => t.fecha && t.recordatorio !== null && t.recordatorio !== undefined)
    .map((t) => ({ id: t.id, titulo: t.titulo, fecha: t.fecha, hora: t.hora, recordatorio: t.recordatorio }));
  return { semestre: s ? { nombre: s.nombre, archivado: !!s.archivado } : null, vencidas, deHoy, proximas, evaluaciones, clasesHoy, materias, promedio: resumenSem?.promedio ?? null, papa, hoy, destinos, buscables, conRecordatorio };
}

function filaTarea(t, hoy, { mostrarFecha = true } = {}) {
  const cuando = [mostrarFecha && t.fecha ? fechaRelativa(t.fecha, hoy) : "", t.hora ? horaBonita(t.hora) : ""].filter(Boolean).join(", ");
  return `<li class="fila-tarea">
    <button type="button" class="circulo" style="--p:${PRIORIDAD[t.prioridad] || PRIORIDAD[4]}" data-completar="${escapar(t.id)}" aria-label="Completar: ${escapar(t.titulo || "tarea")}" title="Marcar como hecha"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 8.3l2.6 2.6L12 5.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
    <span class="fila-texto"><span class="fila-titulo">${escapar(t.titulo || "(sin título)")}</span>
      <span class="fila-meta">${cuando ? `<span class="${t.fecha < hoy ? "vencida" : ""}">${escapar(cuando)}</span>` : ""}<span style="color:${t.dest.color}">${t.dest.simbolo} ${escapar(t.dest.nombre)}</span></span></span>
  </li>`;
}

export function pintar(m) {
  if (!m.semestre && !m.vencidas.length && !m.deHoy.length) return `<p class="vacio-chico">Aún no hay nada en Semestre.</p>`;
  const partes = [];
  const lista = [...m.vencidas, ...m.deHoy];
  partes.push(`<div class="subtitulo">Para hoy${m.vencidas.length ? ` <span class="contador alerta">${m.vencidas.length} atrasada${m.vencidas.length === 1 ? "" : "s"}</span>` : ""}</div>`);
  partes.push(lista.length
    ? `<ul class="filas">${lista.slice(0, 6).map((t) => filaTarea(t, m.hoy, { mostrarFecha: t.fecha !== m.hoy })).join("")}</ul>${lista.length > 6 ? `<p class="mas">y ${lista.length - 6} más</p>` : ""}`
    : `<p class="vacio-chico">Nada pendiente para hoy.</p>`);
  if (m.proximas.length) {
    partes.push(`<div class="subtitulo">Próximos 7 días <span class="contador">${m.proximas.length}</span></div>
      <ul class="filas">${m.proximas.slice(0, 4).map((t) => filaTarea(t, m.hoy)).join("")}</ul>${m.proximas.length > 4 ? `<p class="mas">y ${m.proximas.length - 4} más</p>` : ""}`);
  }
  if (m.evaluaciones.length) {
    partes.push(`<div class="subtitulo">Entregas y parciales</div><ul class="filas">${m.evaluaciones.slice(0, 4).map((t) => {
      const n = diferenciaDias(m.hoy, t.fecha);
      return `<li class="fila-eval"><span class="etiqueta-eval">${escapar(t.tipoEval)}</span>
        <span class="fila-texto"><span class="fila-titulo">${escapar(t.titulo)}</span><span class="fila-meta"><span style="color:${t.dest.color}">● ${escapar(t.dest.nombre)}</span></span></span>
        <span class="cuando ${n <= 2 ? "pronto" : ""}">${escapar(fechaRelativa(t.fecha, m.hoy))}</span></li>`;
    }).join("")}</ul>`);
  }
  if (m.materias.length) {
    partes.push(`<div class="subtitulo">${escapar(m.semestre?.nombre || "Materias")}${m.promedio !== null ? ` · promedio <b>${decimal(m.promedio, 2)}</b>` : ""}${m.papa !== null ? ` · PAPA <b>${decimal(m.papa, 2)}</b>` : ""}</div>
      <div class="materias-mini">${m.materias.map((x) => `<div class="materia-mini" style="--c:${x.color}">
        <span class="nombre">${escapar(x.nombre)}</span>
        <span class="nota" data-estado="${x.estado}">${x.nota === null ? "—" : decimal(x.nota, 2)}</span></div>`).join("")}</div>`);
  }
  return partes.join("");
}

export function agenda(m) {
  const items = [];
  for (const c of m.clasesHoy) {
    items.push({ hora: c.inicio, fin: c.fin, titulo: c.materia + (c.tipoNombre ? ` (${c.tipoNombre})` : ""), detalle: c.salon || "", color: c.color, tipo: "clase", app: "semestre" });
  }
  for (const t of m.deHoy) {
    items.push({ hora: t.hora || null, titulo: t.titulo, detalle: t.evaluacion ? `${t.tipoEval || "Evaluación"} · ${t.dest.nombre}` : t.dest.nombre, color: t.dest.color, tipo: t.evaluacion ? "evaluacion" : "tarea", app: "semestre", completar: t.id });
  }
  return items;
}

export function recordatorios(m) {
  const r = [];
  if (m.vencidas.length) r.push({ nivel: "alerta", app: "semestre", texto: `Tienes ${m.vencidas.length} tarea${m.vencidas.length === 1 ? "" : "s"} atrasada${m.vencidas.length === 1 ? "" : "s"}` });
  for (const t of m.evaluaciones) {
    const n = diferenciaDias(m.hoy, t.fecha);
    if (n <= 3) r.push({ nivel: n <= 1 ? "alerta" : "aviso", app: "semestre", texto: `${t.tipoEval} ${fechaRelativa(t.fecha, m.hoy)}: ${t.titulo}`, orden: n });
  }
  return r;
}

// Resumen corto para la tarjeta pequeña de Inicio.
export function mini(m) {
  const pendientes = m.vencidas.length + m.deHoy.length;
  const ev = m.evaluaciones[0];
  const detalle = ev ? `${ev.tipoEval} ${fechaRelativa(ev.fecha, m.hoy)}`
    : pendientes ? `${pendientes} para hoy${m.vencidas.length ? ` · ${m.vencidas.length} atrasada${m.vencidas.length === 1 ? "" : "s"}` : ""}`
    : "Nada pendiente hoy";
  if (m.papa !== null) return { cifra: decimal(m.papa, 2), unidad: "PAPA", detalle };
  if (m.promedio !== null) return { cifra: decimal(m.promedio, 2), unidad: "promedio", detalle };
  return { cifra: String(pendientes), unidad: pendientes === 1 ? "tarea hoy" : "tareas hoy", detalle };
}
