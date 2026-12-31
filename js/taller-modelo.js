// Taller · el modelo de los datos que deja el revisor nocturno en taller-datos (y lo que marcas en la página Taller).
// Lo usan la página taller.html y la tarjeta de Taller en Inicio. Sin navegador.
//
// Colecciones (las escribe el revisor de airktcher27/taller y el ayudante del EliteDesk):
//   proyectos  uno por proyecto de registro.yaml (estado, área, frente, meta…; estadoDe "inicio" si lo cambiaste aquí)
//   pendientes los que anotaste tú (registro.yaml o esta página): texto, por, minutos, hecho
//   auto       los que el revisor detecta solo: ramas, Actions que fallan, secretos, etiquetas (solo programas nativos)
//   repos      lo que vio en cada repo: último cambio, ramas, fallos
//   revisor    { ultima: hora de la última revisión }
//   servidor   { elitedesk: memoria, disco, respaldo, contenedores caídos, hora del reporte }

export const COLECCIONES = ["proyectos", "pendientes", "auto", "repos", "revisor", "servidor"];
export const datosIniciales = () => Object.fromEntries(COLECCIONES.map((c) => [c, {}]));

export function aRegistros(d) {
  const out = [];
  for (const [col, mapa] of Object.entries(d || {})) {
    if (!mapa || typeof mapa !== "object") continue;
    for (const [id, v] of Object.entries(mapa)) out.push({ ...v, col, id });
  }
  return out;
}

export function desdeRegistros(registros) {
  const d = datosIniciales();
  for (const r of registros || []) {
    if (r.deleted) continue;
    const { col, id, updatedAt, dev, deleted, trash, ...v } = r;
    (d[col] ||= {})[id] = v;
  }
  return d;
}

const ESTADO_CORTO = { activo: "activo", mantenimiento: "mant", pausa: "pausa", idea: "idea" };
export const ESTADO_LARGO = { activo: "activo", mant: "mantenimiento", pausa: "pausa", idea: "idea" };
const AREA_CORTA = { universidad: "uni", lectura: "lect", "dia-a-dia": "vida", equipos: "eq" };
const TIPO = { web: "App web", windows: "Windows", android: "Android", servidor: "Servidor", central: "Central", otro: "Proyecto" };
// Tipo de un pendiente anotado a mano: sale del frente de su proyecto.
const KIND_MANO = { servidor: "servidor", central: "central" };

/** Lo que pintan la página y la tarjeta: proyectos (P) y pendientes (T) con el formato de la mesa. */
export function vista(d) {
  const proyectos = d.proyectos || {}, repos = d.repos || {};
  const P = Object.entries(proyectos).map(([id, p]) => ({
    id,
    n: p.nombre || id,
    t: TIPO[p.tipo] || "Proyecto",
    s: ESTADO_CORTO[p.estado] || "mant",
    p: (repos[id]?.actualizado || "").slice(0, 10),
    meta: p.meta || "",
    area: AREA_CORTA[p.area] || "vida",
    frente: p.frente || "",
    repo: p.repo || "",
  })).sort((a, b) => a.n.localeCompare(b.n, "es"));
  const conocidos = new Set(P.map((p) => p.id));
  // "taller" puede no estar en el registro: el revisor le cuelga los repos sin anotar.
  if (!conocidos.has("taller")) { P.push({ id: "taller", n: "Taller", t: "Proyecto", s: "mant", p: "", meta: "", area: "eq", frente: "apps", repo: "taller" }); conocidos.add("taller"); }
  const T = [];
  for (const [id, x] of Object.entries(d.auto || {})) {
    if (!conocidos.has(x.proyecto)) continue;
    T.push({ id: `auto/${id}`, col: "auto", rid: id, pr: x.proyecto, k: x.tipo || "orden", a: 1, m: Number(x.minutos) || 5, tx: x.texto || id, por: x.por || "", c: x.comando || "", enlace: x.enlace || "", hecho: !!x.hecho, hechoEn: x.hechoEn || null, desde: x.desde || null });
  }
  for (const [id, x] of Object.entries(d.pendientes || {})) {
    const pr = conocidos.has(x.proyecto) ? x.proyecto : "taller";
    const frente = proyectos[pr]?.frente;
    T.push({ id: `pendientes/${id}`, col: "pendientes", rid: id, pr, k: KIND_MANO[frente] || "orden", a: 0, m: Number(x.minutos) || 5, tx: x.texto || "", por: x.por || "", c: x.comando || "", enlace: "", hecho: !!x.hecho, hechoEn: x.hechoEn || null, desde: x.creado || null });
  }
  T.sort((a, b) => (a.desde || 0) - (b.desde || 0));
  return { P, T, servidor: d.servidor?.elitedesk || null, revisor: d.revisor?.ultima || null, repos };
}

/** Resumen corto para la tarjeta de Inicio y el modo zen. */
export function resumen(d, ahora = Date.now()) {
  const { P, T, servidor, revisor } = vista(d);
  const abiertos = T.filter((t) => !t.hecho);
  const estado = new Map(P.map((p) => [p.id, p.s]));
  const activos = P.filter((p) => p.s === "activo");
  const fallan = [...new Set(abiertos.filter((t) => t.k === "falla").map((t) => t.pr))].map((id) => P.find((p) => p.id === id)?.n || id);
  const siguientes = abiertos.slice().sort((a, b) => (estado.get(a.pr) === "activo" ? 0 : 1) - (estado.get(b.pr) === "activo" ? 0 : 1) || a.m - b.m).slice(0, 3);
  return {
    hayDatos: P.length > 1 || T.length > 0,
    abiertos: abiertos.length,
    rapidos: abiertos.filter((t) => t.m <= 1).length,
    activos: activos.map((p) => ({ id: p.id, n: p.n, meta: p.meta, pendientes: abiertos.filter((t) => t.pr === p.id).length })),
    fallan,
    siguientes: siguientes.map((t) => ({ tx: t.tx, m: t.m, pr: P.find((p) => p.id === t.pr)?.n || t.pr })),
    servidor: estadoServidor(servidor, ahora),
    revisor: revisor?.hora || null,
  };
}

/** Cómo está el EliteDesk según su último reporte (cada 15 min). */
export function estadoServidor(s, ahora = Date.now()) {
  if (!s || !s.hora) return { hay: false, luz: "ap", texto: "Sin reporte todavía" };
  const min = Math.round((ahora - s.hora) / 60000);
  if (min > 40) return { hay: true, luz: "am", texto: `No reporta desde hace ${min >= 120 ? Math.round(min / 60) + " h" : min + " min"}`, min, s };
  if (s.caidos?.length) return { hay: true, luz: "ro", texto: `${s.caidos.length} servicio${s.caidos.length > 1 ? "s" : ""} caído${s.caidos.length > 1 ? "s" : ""}`, min, s };
  if (s.respaldo && !s.respaldo.ok) return { hay: true, luz: "ro", texto: "Falló el último respaldo", min, s };
  return { hay: true, luz: "", texto: min <= 1 ? "Reportó hace un momento" : `Reportó hace ${min} min`, min, s };
}

/** Marca o desmarca un pendiente. Devuelve una copia de los datos. */
export function marcar(d, tid, hecho, ahora = Date.now()) {
  const [col, id] = tid.split(/\/(.*)/s);
  const x = d[col]?.[id];
  if (!x) return d;
  const n = { ...d, [col]: { ...d[col], [id]: { ...x, hecho, ...(hecho ? { hechoEn: ahora } : { hechoEn: null }) } } };
  return n;
}

/** Cambia el estado de un proyecto; el revisor lo respeta porque queda con estadoDe "inicio". */
export function cambiarEstado(d, id, estadoCorto, ahora = Date.now()) {
  const p = d.proyectos?.[id];
  if (!p) return d;
  return { ...d, proyectos: { ...d.proyectos, [id]: { ...p, estado: ESTADO_LARGO[estadoCorto] || estadoCorto, estadoDe: "inicio", cambioEstado: ahora } } };
}

/** Anota un pendiente tuyo. */
export function anotar(d, { proyecto, texto, minutos = 5 }, ahora = Date.now()) {
  const id = "i-" + ahora.toString(36) + Math.random().toString(36).slice(2, 6);
  return { ...d, pendientes: { ...d.pendientes, [id]: { proyecto, texto: texto.trim(), por: "Anotado en Taller", minutos: Number(minutos) || 5, hecho: false, creado: ahora } } };
}
