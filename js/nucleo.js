// Núcleo de Inicio: estado, utilidades, fechas y formato de montos.

export const VERSION = "0.13.0";
export const ESQUEMA = 1;

export const estado = {
  datos: null, // lo propio de Inicio (accesos, cuentas regresivas, ajustes): se sincroniza con inicio-datos
  apps: {}, // lo leído de cada app: { semestre: { estado, resumen, error }, ... }
  ocultarMontos: false,
};

// ---------- utilidades ----------
export const $ = (sel, raiz = document) => raiz.querySelector(sel);
export const $$ = (sel, raiz = document) => [...raiz.querySelectorAll(sel)];
export const nuevoId = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
export const clonar = (o) => JSON.parse(JSON.stringify(o));

export function escapar(texto) {
  return String(texto ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

export function preferencia(clave, porDefecto) {
  try {
    const v = localStorage.getItem(`inicio:${clave}`);
    return v === null ? porDefecto : JSON.parse(v);
  } catch {
    return porDefecto;
  }
}
export function guardarPreferencia(clave, valor) {
  try { localStorage.setItem(`inicio:${clave}`, JSON.stringify(valor)); } catch {}
}

// ---------- fechas (ISO local AAAA-MM-DD) ----------
export const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
export const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

export function aISO(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
export const hoyISO = (ahora = new Date()) => aISO(ahora);
export function deISO(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}
export function sumarDias(iso, n) {
  const d = deISO(iso);
  d.setDate(d.getDate() + n);
  return aISO(d);
}
export const diferenciaDias = (desde, hasta) => Math.round((deISO(hasta) - deISO(desde)) / 864e5);
export const capital = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

// Lunes de la semana de `iso`.
export function inicioSemana(iso) {
  const d = deISO(iso);
  return sumarDias(iso, -((d.getDay() + 6) % 7));
}

export function fechaLarga(iso) {
  const d = deISO(iso);
  return `${capital(DIAS[d.getDay()])} ${d.getDate()} de ${MESES[d.getMonth()]} de ${d.getFullYear()}`;
}

// "hoy", "mañana", "ayer", "el jueves", "15 dic"
export function fechaRelativa(iso, hoy = hoyISO()) {
  const n = diferenciaDias(hoy, iso);
  if (n === 0) return "hoy";
  if (n === 1) return "mañana";
  if (n === -1) return "ayer";
  const d = deISO(iso);
  if (n > 1 && n < 7) return `el ${DIAS[d.getDay()]}`;
  if (n < -1 && n > -7) return `el ${DIAS[d.getDay()]} pasado`;
  return `${d.getDate()} ${MESES[d.getMonth()].slice(0, 3)}${d.getFullYear() !== deISO(hoy).getFullYear() ? ` ${d.getFullYear()}` : ""}`;
}

export function enDias(n) {
  if (n === 0) return "hoy";
  if (n === 1) return "mañana";
  if (n === -1) return "ayer";
  return n > 0 ? `en ${n} días` : `hace ${-n} días`;
}

export function horaBonita(hhmm) {
  if (!hhmm) return "";
  const [h, m] = hhmm.split(":").map(Number);
  const h12 = h % 12 || 12;
  return `${h12}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h < 12 ? "a. m." : "p. m."}`;
}

export function hace(ms) {
  if (!ms) return "nunca";
  const min = Math.round((Date.now() - ms) / 60000);
  if (min < 1) return "hace un momento";
  if (min < 60) return `hace ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `hace ${h} h`;
  const d = Math.round(h / 24);
  return `hace ${d} día${d === 1 ? "" : "s"}`;
}

export function saludo(ahora = new Date()) {
  const h = ahora.getHours();
  if (h < 5) return "Buenas noches";
  if (h < 12) return "Buenos días";
  if (h < 19) return "Buenas tardes";
  return "Buenas noches";
}

// ---------- montos ----------
// Los montos de Finanzas vienen en unidades menores (centavos). COP sin decimales, USD con 2.
const DECIMALES = { COP: 0, USD: 2 };
export function dinero(menor, moneda = "COP") {
  if (estado.ocultarMontos) return `${moneda === "USD" ? "US$" : "$"} •••••`;
  const d = DECIMALES[moneda] ?? 2;
  try {
    return new Intl.NumberFormat("es-CO", { style: "currency", currency: moneda, minimumFractionDigits: d, maximumFractionDigits: d }).format((menor || 0) / 10 ** d);
  } catch {
    return `${((menor || 0) / 10 ** d).toFixed(d)} ${moneda}`;
  }
}

export const decimal = (n, digitos = 1) =>
  n === null || n === undefined || Number.isNaN(n) ? "—" : Number(n).toLocaleString("es-CO", { minimumFractionDigits: digitos, maximumFractionDigits: digitos });
export const entero = (n) => Math.round(n || 0).toLocaleString("es-CO");
