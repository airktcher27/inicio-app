// Inicio: tu página de inicio. Resume Semestre, Finanzas, Gym y Biblioteca leyendo sus datos (sin tocarlos),
// junta la agenda de hoy y los recordatorios, y muestra el estado de sincronización de todo.
import { crearDocumento, ESTADOS } from "./comun/documento.js";
import { aRegistros, desdeRegistros } from "./registros.js";
import { APPS, urlApp, leerApp, tamanoRepo, credencialesConocidas } from "./fuentes.js";
import {
  VERSION, ESQUEMA, estado, $, $$, nuevoId, clonar, escapar, preferencia, guardarPreferencia,
  hoyISO, fechaLarga, saludo, diferenciaDias, hace, horaBonita, enDias, deISO, MESES, capital,
} from "./nucleo.js";
import * as semestre from "./tarjetas/semestre.js";
import * as finanzas from "./tarjetas/finanzas.js";
import * as gym from "./tarjetas/gym.js";
import * as biblioteca from "./tarjetas/biblioteca.js";
import * as notas from "./tarjetas/notas.js";
import * as viaje from "./tarjetas/viaje.js";
import * as vigia from "./tarjetas/vigia.js";
import * as rumbo from "./tarjetas/rumbo.js";
import * as dictamen from "./tarjetas/dictamen.js";
import * as instrumentos from "./tarjetas/instrumentos.js";
import * as saber from "./tarjetas/saber.js";
import * as alacena from "./tarjetas/alacena.js";
import * as tesis from "./tarjetas/tesis.js";
import * as pulso from "./tarjetas/pulso.js";
import * as vineta from "./tarjetas/vineta.js";
import * as paideia from "./tarjetas/paideia.js";
import * as predio from "./tarjetas/predio.js";
import * as hoy from "./tarjetas/hoy.js";
import * as taller from "./tarjetas/taller.js";
import { iniciarAcciones, abrirMenu, abrirAccion, completarTarea } from "./acciones.js";
import * as umbral from "./umbral.js";
import * as pc from "./pc.js";
import { buscar, pintarResultados } from "./buscador.js";
import { buscarEnEco, abrirEnEco, pintarEco } from "./eco.js";
import { estadoPermiso, pedirPermiso, ajustesAvisos, guardarAjustesAvisos, revisarAvisos, probarAviso } from "./avisos.js";

const MODULOS = { hoy, taller, semestre, paideia, finanzas, gym, alacena, biblioteca, tesis, dictamen, instrumentos, saber, notas, pulso, vineta, viaje, vigia, rumbo, predio };
const TARJETAS = {
  agenda: "Hoy",
  recordatorios: "Recordatorios",
  hoy: "Tu día (Hoy)",
  taller: "Taller",
  semestre: "Semestre",
  finanzas: "Finanzas",
  gym: "Gym",
  alacena: "Alacena",
  tesis: "Tesis",
  dictamen: "Dictamen",
  instrumentos: "Instrumentos",
  saber: "Saber",
  biblioteca: "Biblioteca",
  notas: "Notas",
  pulso: "Pulso",
  vineta: "Viñeta",
  paideia: "Paideia",
  viaje: "Viaje",
  umbral: "Umbral",
  pc: "Tu PC",
  vigia: "Mis apps",
  rumbo: "Rumbo",
  predio: "Predio",
  accesos: "Accesos directos",
  sistema: "Estado de tus apps",
};
const ORDEN_INICIAL = ["agenda", "hoy", "recordatorios", "taller", "viaje", "umbral", "pc", "semestre", "paideia", "finanzas", "gym", "alacena", "biblioteca", "tesis", "dictamen", "instrumentos", "saber", "notas", "pulso", "vineta", "rumbo", "predio", "vigia", "accesos", "sistema"];

// Estilos del sistema de diseño "Apps de Mateo" (los colores están en css/temas.css).
const ESTILOS = [
  { id: "sereno", nombre: "Sereno", muestra: ["#f2ede3", "#33452f", "#dce3d0", "#fbf8f2"],
    letra: "Fraunces, Georgia, serif", peso: 400,
    fuentes: "family=Fraunces:opsz,wght@9..144,400;9..144,500&family=Manrope:wght@400;500;600;700" },
  { id: "daylight", nombre: "Daylight", muestra: ["#f7f5f0", "#7c84d6", "#f7de7e", "#1d2252"],
    letra: "Outfit, system-ui, sans-serif", peso: 500,
    fuentes: "family=Outfit:wght@300;400;500;600" },
  { id: "panel", nombre: "Panel", muestra: ["#161714", "#ee6b2f", "#d6d9c2", "#2e2f29"],
    letra: "'Space Grotesk', system-ui, sans-serif", peso: 600,
    fuentes: "family=Space+Grotesk:wght@400;500;600;700&family=DotGothic16" },
  { id: "gatitos", nombre: "Gatitos", muestra: ["#fbf7f0", "#1e1b33", "#f9c393", "#ffffff"],
    letra: "Fredoka, Nunito, sans-serif", peso: 600,
    fuentes: "family=Fredoka:wght@400;500;600;700&family=Nunito:wght@400;600;700;800" },
  { id: "tinta", nombre: "Tinta", muestra: ["#ffffff", "#111111", "#e4e3de", "#111111"],
    letra: "Montserrat, Nunito, sans-serif", peso: 800,
    fuentes: "family=Montserrat:wght@500;600;700;800&family=Nunito:wght@400;600;700;800" },
  // Sobrio viene de la base común (diseno-apps): su letra va dentro de la app, sin Google Fonts.
  window.Apariencia?.ESTILO_SOBRIO || { id: "sobrio", nombre: "Sobrio", muestra: ["#edf4fd", "#12161b", "#d4e6ff", "#ffffff"],
    letra: "'Plus Jakarta Sans', system-ui, sans-serif", peso: 700, fuentes: null },
];

// Ids fijos: dos dispositivos que empiezan de cero no duplican los accesos.
function datosIniciales() {
  return {
    esquema: ESQUEMA,
    ajustes: { estilo: "sereno", nombre: "Mateo", tarjetas: ORDEN_INICIAL, ocultas: [] },
    accesos: [
      { id: "acc-semestre", nombre: "Semestre", url: "../semestre-app/", icono: "✓" },
      { id: "acc-finanzas", nombre: "Finanzas", url: "../finanzas-app/", icono: "💰" },
      { id: "acc-gym", nombre: "Gym", url: "../gym-app/", icono: "🏋️" },
      { id: "acc-biblioteca", nombre: "Biblioteca", url: "../biblioteca-app/", icono: "📚" },
      { id: "acc-notas", nombre: "Notas", url: "../notas-app/", icono: "📝" },
      { id: "acc-paideia", nombre: "Paideia", url: "../paideia-app/", icono: "Π" },
      { id: "acc-sia", nombre: "SIA UNAL", url: "https://sia.unal.edu.co", icono: "🎓" },
      { id: "acc-github", nombre: "GitHub", url: "https://github.com/airktcher27", icono: "🐙" },
      { id: "acc-mateostack", nombre: "mateostack", url: "https://mateostack.duckdns.org", icono: "🖥️" },
    ],
    cuentas: [],
  };
}

function normalizar(d) {
  if (!d || typeof d !== "object") return datosIniciales();
  const ini = datosIniciales();
  d.ajustes = { ...ini.ajustes, ...(d.ajustes || {}) };
  if (!ESTILOS.some((x) => x.id === d.ajustes.estilo)) d.ajustes.estilo = "sereno";
  const orden = (d.ajustes.tarjetas || []).filter((t) => TARJETAS[t]);
  // Tarjetas nuevas (p. ej. Notas): van detrás de la que las precede en el orden de fábrica.
  ORDEN_INICIAL.forEach((t, i) => {
    if (orden.includes(t)) return;
    const antes = orden.indexOf(ORDEN_INICIAL[i - 1]);
    orden.splice(antes >= 0 ? antes + 1 : orden.length, 0, t);
  });
  d.ajustes.tarjetas = orden;
  d.ajustes.ocultas = (d.ajustes.ocultas || []).filter((t) => TARJETAS[t]);
  d.accesos ||= [];
  d.cuentas ||= [];
  return d;
}

// ---------- sincronización de lo propio ----------
let listo = false;
const sync = await crearDocumento({
  app: "inicio",
  version: VERSION,
  inicial: datosIniciales,
  aRegistros,
  desdeRegistros,
  pedirContrasena,
  alCambiar: ({ estado: e, mensaje, datosCambiaron }) => {
    if (!listo) return;
    if (datosCambiaron) {
      estado.datos = normalizar(clonar(sync.datos));
      aplicarApariencia();
      pintar();
    }
    pintarAvisoSync(e, mensaje);
    if ($("#dialogo-ajustes").open) pintarAjustesSync();
  },
});
estado.datos = normalizar(clonar(sync.datos));

function guardar() {
  sync.guardar(clonar(estado.datos));
}

// ---------- apariencia (modo por dispositivo, estilo sincronizado) ----------
const K_TEMA = "inicio:tema";
const TEMAS = ["auto", "claro", "oscuro", "negro"];
function temaDispositivo() {
  try {
    const t = localStorage.getItem(K_TEMA);
    if (TEMAS.includes(t)) return t;
  } catch {}
  return "auto";
}
function aplicarApariencia() {
  const estilo = ESTILOS.find((x) => x.id === estado.datos.ajustes.estilo) || ESTILOS[0];
  const tema = temaDispositivo();
  const modo = tema !== "auto" ? tema : matchMedia("(prefers-color-scheme: light)").matches ? "claro" : "oscuro";
  const raiz = document.documentElement;
  raiz.dataset.estilo = estilo.id;
  raiz.dataset.modo = modo;
  raiz.dataset.tema = modo === "claro" ? "claro" : "oscuro";
  const enlace = $("#fuentes-estilo");
  if (enlace && estilo.fuentes) {
    const href = `https://fonts.googleapis.com/css2?${estilo.fuentes}&display=swap`;
    if (enlace.href !== href) enlace.href = href;
  } else if (enlace) enlace.removeAttribute("href");
  const fondo = getComputedStyle(raiz).getPropertyValue("--bg").trim() || "#1a1d18";
  $('meta[name="theme-color"]').setAttribute("content", fondo);
  try {
    localStorage.setItem("inicio:apariencia", JSON.stringify({ tema, estilo: estilo.id, fondo }));
    localStorage.setItem("apps:estilo", estilo.id); // las demás apps de este dispositivo arrancan con este estilo
  } catch {}
}
matchMedia("(prefers-color-scheme: light)").addEventListener("change", () => aplicarApariencia());

// ---------- movimiento (base común diseno-apps: js/movimiento.js) ----------
// Cifra que cuenta al llegar a ella (efecto 7). Solo si el número escrito se puede volver a escribir
// idéntico al terminar; si no (montos ocultos, "4/5", "—"…), queda quieta.
const FORMATOS_CUENTA = {};
function cuenta(texto) {
  const m = /^([^\d]*?)(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d+))?([^\d]*)$/.exec(String(texto));
  if (!m || estado.ocultarMontos && /[$•]/.test(texto)) return "";
  const dec = m[3] ? m[3].length : 0;
  const valor = Number(m[2].replace(/\./g, "") + (m[3] ? `.${m[3]}` : ""));
  const f = (FORMATOS_CUENTA[dec] ||= new Intl.NumberFormat("es-CO", { minimumFractionDigits: dec, maximumFractionDigits: dec }));
  if (!isFinite(valor) || m[1] + f.format(valor) + m[4] !== String(texto)) return "";
  return ` data-mv-cuenta="${valor}" data-mv-decimales="${dec}" data-mv-prefijo="${escapar(m[1])}" data-mv-sufijo="${escapar(m[4])}"`;
}
// Cambio de estilo o modo: el color nuevo se extiende desde el botón (efecto 11).
function conTransicionDeTema(evento, cambio) {
  if (window.Movimiento?.cambiarTema) window.Movimiento.cambiarTema(evento, cambio); else cambio();
}
// Al tocar «Marcar como hecha», el check se dibuja de una vez, antes de que la tarea salga de la lista (efecto 12).
function dibujarCheck(boton) {
  const trazo = boton.querySelector("svg path");
  if (trazo) { trazo.classList.add("mv-trazo"); trazo.setAttribute("pathLength", "1"); }
  boton.classList.add("marcando");
}
// El tono de Sobrio o el movimiento cambiaron (aquí o en otra app): el color de la barra del sistema sigue al fondo.
document.addEventListener("apariencia:cambio", () => aplicarApariencia());

// ---------- montos ocultos ----------
const OJO = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
const OJO_NO = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3l18 18"/><path d="M10.6 5.1A10.6 10.6 0 0 1 12 5c6.5 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.2M6.6 6.6A17.4 17.4 0 0 0 2 12s3.5 7 10 7a9.6 9.6 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';
function pintarBotonMontos() {
  const b = $("#boton-montos");
  const on = estado.ocultarMontos;
  b.innerHTML = on ? OJO_NO : OJO;
  b.setAttribute("aria-pressed", String(on));
  b.title = on ? "Mostrar montos" : "Ocultar montos";
  b.setAttribute("aria-label", b.title);
}
estado.ocultarMontos = preferencia("ocultarMontos", false);
$("#boton-montos").addEventListener("click", () => {
  estado.ocultarMontos = !estado.ocultarMontos;
  guardarPreferencia("ocultarMontos", estado.ocultarMontos);
  pintarBotonMontos();
  pintarTablero();
});

// ---------- lectura de las apps ----------
const lecturas = {}; // id → { lectura, modelo, error, tamano }
let leyendo = null;
let ultimaRemota = preferencia("ultimaRemota", 0);
let errorLectura = false;

async function leerTodas({ remoto = false } = {}) {
  if (leyendo) return leyendo;
  leyendo = (async () => {
    const hoy = hoyISO();
    const ctx = { hoy, ahora: Date.now() };
    pintarBotonActualizar(remoto ? "sincronizando" : null);
    errorLectura = false;
    await Promise.all(Object.keys(APPS).map(async (id) => {
      const x = (lecturas[id] ||= {});
      try {
        x.lectura = await leerApp(id, { remoto: remoto && navigator.onLine !== false });
        x.error = null;
        x.modelo = x.lectura.existe ? await MODULOS[id].resumir(x.lectura, ctx) : null;
      } catch (e) {
        console.error(id, e);
        x.error = e.message || String(e);
        x.modelo = null;
        errorLectura = true;
      }
      if (remoto) x.tamano = await tamanoRepo(id);
    }));
    if (remoto) {
      ultimaRemota = Date.now();
      guardarPreferencia("ultimaRemota", ultimaRemota);
    }
    pintarBotonActualizar();
    pintarTablero();
  })();
  try { return await leyendo; } finally { leyendo = null; }
}

// Relee una sola app (después de una acción rápida).
async function leerUna(id) {
  const x = (lecturas[id] ||= {});
  try {
    x.lectura = await leerApp(id);
    x.error = null;
    x.modelo = x.lectura.existe ? await MODULOS[id].resumir(x.lectura, { hoy: hoyISO(), ahora: Date.now() }) : null;
  } catch (e) {
    console.error(id, e);
    x.error = e.message || String(e);
  }
  pintarTablero();
}

function pintarBotonActualizar(forzado) {
  const b = $("#boton-actualizar");
  const fallos = Object.values(lecturas).some((x) => x.lectura?.remoto && !x.lectura.remoto.ok);
  const e = forzado || (errorLectura || fallos ? "error" : navigator.onLine === false ? "sin-conexion" : "sincronizado");
  b.dataset.estado = e;
  $(".texto", b).textContent = e === "sincronizando" ? "Actualizando…" : e === "error" ? "Revisar" : e === "sin-conexion" ? "Sin conexión" : ultimaRemota ? (Date.now() - ultimaRemota < 120000 ? "Al día" : capital(hace(ultimaRemota))) : "Actualizar";
  b.title = ultimaRemota ? `Lo último de GitHub: ${new Date(ultimaRemota).toLocaleString("es-CO")}. Toca para actualizar.` : "Traer lo último de tus apps";
}
$("#boton-actualizar").addEventListener("click", () => leerTodas({ remoto: true }));

// ---------- portada: fecha y saludo ----------
function pintarPortada() {
  const hoy = hoyISO();
  const nombre = (estado.datos.ajustes.nombre || "").trim();
  $("#saludo").textContent = `${saludo()}${nombre ? `, ${nombre}.` : "."}`;
  $("#fecha-hoy").textContent = fechaLarga(hoy);
  pintarDestacada();
}

// ---------- tarjeta destacada: la cuenta regresiva más cercana (o cómo va el día) ----------
const DECORADO = `<svg class="decorado" viewBox="0 0 220 150" aria-hidden="true">
  <g class="deco-sereno" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round">
    <path d="M40 150C80 105 125 70 205 22"/><path d="M98 98c-22-6-36-24-35-50 25 4 39 22 35 50z"/><path d="M132 72c-3-22 7-43 32-50 4 25-9 43-32 50z"/><path d="M126 106c18-14 43-14 58 4-18 14-43 14-58-4z"/>
  </g>
  <g class="deco-daylight"><circle cx="160" cy="46" r="24"/><path d="M40 150l56-58 36 30 42-50 66 78z"/><path d="M96 150l64-50 34 22 46-26v54z"/></g>
  <g class="deco-panel">${Array.from({ length: 21 }, (_, i) => `<circle cx="${70 + (i % 7) * 22}" cy="${22 + Math.floor(i / 7) * 20}" r="3"/>`).join("")}</g>
</svg>`;

function progresoDia() {
  const items = itemsAgenda();
  const ahora = new Date();
  const minAhora = ahora.getHours() * 60 + ahora.getMinutes();
  const aMin = (h) => { const [x, y] = h.split(":").map(Number); return x * 60 + y; };
  const hechos = items.filter((i) => i.hecho || (i.tipo === "clase" && i.fin && aMin(i.fin) <= minAhora)).length;
  return { hechos, total: items.length };
}

function pintarDestacada() {
  const hoy = hoyISO();
  const cuentas = estado.datos.cuentas.filter((c) => c.fecha && c.fecha >= hoy);
  const [primera, ...resto] = cuentas;
  const cuando = (n) => n === 0 ? { cifra: "¡Hoy!", unidad: "" } : n === 1 ? { cifra: "Mañana", unidad: "" } : { cifra: String(n), unidad: "días" };
  let tarjeta;
  if (primera) {
    const n = diferenciaDias(hoy, primera.fecha);
    const d = deISO(primera.fecha);
    const c = cuando(n);
    tarjeta = `<button type="button" class="destacada mv-vivo" data-cuenta="${escapar(primera.id)}" title="Editar cuenta regresiva">
      ${DECORADO}
      <span class="destacada-texto">
        <span class="etiqueta-destacada">Cuenta regresiva</span>
        <span class="destacada-titulo">${escapar(primera.icono && !/^⏳$/.test(primera.icono) ? `${primera.icono} ` : "")}${escapar(primera.nombre)}</span>
        <span class="destacada-detalle">${d.getDate()} de ${MESES[d.getMonth()]}</span>
      </span>
      <span class="destacada-cifra ${c.unidad ? "" : "palabra"}">${c.unidad ? `<span${cuenta(c.cifra)}>${c.cifra}</span><small>${c.unidad}</small>` : c.cifra}</span>
    </button>`;
  } else {
    const { hechos, total } = progresoDia();
    const pct = total ? hechos / total : 0;
    const r = 34;
    tarjeta = `<div class="destacada sin-cuenta">
      ${DECORADO}
      <span class="destacada-texto">
        <span class="etiqueta-destacada">Tu día</span>
        <span class="destacada-titulo">${total ? (hechos === total ? "Todo listo por hoy." : `Te queda${total - hechos === 1 ? "" : "n"} ${total - hechos} para hoy.`) : "Día libre en tu agenda."}</span>
        <span class="destacada-detalle">${total ? `${hechos} de ${total} hechas` : "Agrega una cuenta regresiva para verla aquí."}</span>
      </span>
      <svg class="anillo" viewBox="0 0 84 84" aria-hidden="true"><circle cx="42" cy="42" r="${r}" class="anillo-pista"/><circle cx="42" cy="42" r="${r}" class="anillo-relleno mv-anillo" pathLength="100" style="--valor:${(pct * 100).toFixed(1)}" transform="rotate(-90 42 42)"/><text x="42" y="47" text-anchor="middle"${cuenta(`${Math.round(pct * 100)}%`)}>${Math.round(pct * 100)}%</text></svg>
    </div>`;
  }
  const chips = resto.map((c) => {
    const n = diferenciaDias(hoy, c.fecha);
    const x = cuando(n);
    return `<button type="button" class="cuenta mv-presiona ${n <= 7 ? "pronto" : ""}" data-cuenta="${escapar(c.id)}">
      <span class="cuenta-texto"><b>${x.cifra}${x.unidad ? ` ${x.unidad}` : ""}</b><span>${escapar(c.nombre)}</span></span></button>`;
  }).join("");
  $("#destacada").innerHTML = `${tarjeta}<div class="cuentas">${chips}<button type="button" class="cuenta nueva mv-presiona" data-cuenta="nueva">＋ Cuenta regresiva</button></div>`;
}

// ---------- acciones rápidas ----------
const ICONOS_ACCION = {
  tarea: '<path d="M5 12.5l4.2 4.2L19 7"/>',
  gasto: '<path d="M12 4v16M16.5 7.5c-.8-1.3-2.5-2-4.5-2-2.6 0-4.3 1.3-4.3 3.1 0 4.4 9 2.3 9 6.8 0 1.9-1.9 3.2-4.7 3.2-2.2 0-4-.8-4.8-2.3"/>',
  comida: '<path d="M7 3v8a3 3 0 0 0 6 0V3M10 11v10M17 3c-2 2-2 6 0 8v10"/>',
  peso: '<path d="M5 20h14l-2-12H7zM9 8a3 3 0 0 1 6 0"/>',
};
function pintarAcciones() {
  const opciones = [
    { id: "tarea", app: "semestre", nombre: "Tarea" },
    { id: "gasto", app: "finanzas", nombre: "Gasto" },
    { id: "comida", app: "gym", nombre: "Comida" },
    { id: "peso", app: "gym", nombre: "Peso" },
  ];
  $("#acciones-rapidas").innerHTML = opciones.map((o) => {
    const ok = !!lecturas[o.app]?.lectura?.existe;
    return `<button type="button" class="accion-rapida mv-presiona" data-abrir-accion="${o.id}" ${ok ? "" : "disabled"} title="${ok ? `${o.nombre} a ${APPS[o.app].nombre}` : `Abre ${APPS[o.app].nombre} una vez en este dispositivo`}">
      <span class="accion-icono"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONOS_ACCION[o.id]}</svg></span>
      <span class="accion-nombre">${o.nombre}</span></button>`;
  }).join("");
}

// ---------- resumen: una tarjeta pequeña por app ----------
function pintarResumen() {
  const a = estado.datos.ajustes;
  // Viaje solo aparece en el resumen cuando hay un viaje próximo o en curso.
  const ids = [...(lecturas.viaje?.modelo?.viaje ? ["viaje"] : []), "finanzas", "semestre", "gym", "biblioteca"].filter((id) => !a.ocultas.includes(id) && !sinAbrir(id));
  $("#resumen-apps").innerHTML = ids.map((id) => {
    const app = APPS[id];
    const x = lecturas[id];
    let r = null;
    if (x?.modelo && MODULOS[id].mini) { try { r = MODULOS[id].mini(x.modelo); } catch (e) { console.error(e); } }
    const cuerpo = r
      ? `<span class="mini-cifra"><span${id === "finanzas" && estado.ocultarMontos ? "" : cuenta(r.cifra)}>${escapar(r.cifra)}</span>${r.unidad ? ` <small>${escapar(r.unidad)}</small>` : ""}</span>
         ${r.pct != null ? `<span class="pista"><span class="relleno mv-llena ${r.pct > 1.05 ? "mal" : ""}" style="width:${Math.min(1, Math.max(0, r.pct)) * 100}%"></span></span>` : ""}
         <span class="mini-detalle">${escapar(r.detalle || "")}</span>`
      : `<span class="mini-detalle">${!x ? "Cargando…" : x.error ? "No se pudo leer" : "Ábrela una vez en este dispositivo"}</span>`;
    return `<a class="mini-app mv-vivo" href="#tarjeta-${id}" data-ir="${id}"><span class="mini-etiqueta">${escapar(app.nombre)}</span>${cuerpo}</a>`;
  }).join("");
}

// ---------- tablero ----------
const ESTADO_ORDEN = { alerta: 0, aviso: 1, info: 2 };

function cabeza(id, titulo, extra = "") {
  const app = APPS[id];
  return `<div class="tarjeta-cabeza">
    ${app ? `<span class="app-icono" style="--c:${app.color}">${escapar(app.icono)}</span>` : ""}
    <h2>${escapar(titulo)}</h2>${extra}
    <div class="espaciador"></div>
    ${app ? `<a class="abrir" href="${escapar(urlApp(id))}">Abrir ›</a>` : ""}
  </div>`;
}

// Apps que nunca se han abierto en este dispositivo: en vez de una tarjeta vacía por cada una, van juntas en una sola.
const sinAbrir = (id) => Boolean(lecturas[id] && !lecturas[id].error && !lecturas[id].lectura?.existe);
function tarjetaSinAbrir(ids) {
  return `<article class="tarjeta" id="tarjeta-sin-abrir"><div class="tarjeta-cabeza"><h2>Por abrir aquí</h2></div><div class="tarjeta-cuerpo">
    <p class="vacio-chico">Abre cada app una vez en este dispositivo y su resumen aparecerá aquí.</p>
    <div class="apps-por-abrir">${ids.map((id) => `<a class="chip" id="tarjeta-${id}" href="${escapar(urlApp(id))}">${escapar(APPS[id].nombre)}</a>`).join("")}</div></div></article>`;
}

function tarjetaApp(id) {
  const x = lecturas[id];
  const app = APPS[id];
  let cuerpo;
  if (!x) cuerpo = `<p class="vacio-chico">Cargando…</p>`;
  else if (x.error) cuerpo = `<p class="vacio-chico">No pude leer ${escapar(app.nombre)}: ${escapar(x.error)}</p>`;
  else if (!x.lectura?.existe) cuerpo = `<p class="vacio-chico">Todavía no has abierto ${escapar(app.nombre)} en este dispositivo. <a href="${escapar(urlApp(id))}">Ábrela</a> una vez y aparecerá aquí.</p>`;
  else {
    try { cuerpo = MODULOS[id].pintar(x.modelo); } catch (e) { console.error(e); cuerpo = `<p class="vacio-chico">No pude mostrar ${escapar(app.nombre)}.</p>`; }
  }
  return `<article class="tarjeta" id="tarjeta-${id}" data-tarjeta="${id}">${cabeza(id, MODULOS[id].titulo || app.nombre)}<div class="tarjeta-cuerpo">${cuerpo}</div></article>`;
}

function itemsAgenda() {
  const items = [];
  for (const id of Object.keys(MODULOS)) {
    const m = lecturas[id]?.modelo;
    if (!m) continue;
    try { items.push(...MODULOS[id].agenda(m)); } catch (e) { console.error(e); }
  }
  return items;
}

const MARCA = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 8.3l2.6 2.6L12 5.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

function tarjetaAgenda() {
  const items = itemsAgenda();
  const ahora = new Date();
  const minAhora = ahora.getHours() * 60 + ahora.getMinutes();
  const aMin = (h) => { const [a, b] = h.split(":").map(Number); return a * 60 + b; };
  const conHora = items.filter((i) => i.hora).sort((a, b) => a.hora.localeCompare(b.hora));
  const sinHora = items.filter((i) => !i.hora);
  const { hechos, total } = progresoDia();
  const fila = (i) => {
    const pasado = i.hora && aMin(i.fin || i.hora) + (i.fin ? 0 : 30) < minAhora;
    const ahoraMismo = i.hora && i.fin && aMin(i.hora) <= minAhora && minAhora < aMin(i.fin);
    const hecho = i.hecho || (i.tipo === "clase" && i.fin && aMin(i.fin) <= minAhora);
    const marca = hecho
      ? `<span class="punto-hoy hecho" title="Hecho">${MARCA}</span>`
      : i.completar
        ? `<button type="button" class="punto-hoy" style="--c:${i.color || "var(--acento)"}" data-completar="${escapar(i.completar)}" aria-label="Completar: ${escapar(i.titulo)}" title="Marcar como hecha">${MARCA}</button>`
        : `<span class="punto-hoy" style="--c:${i.color || "var(--acento)"}"></span>`;
    return `<li class="fila-hoy ${pasado && !hecho ? "pasado" : ""} ${hecho ? "hecha" : ""} ${ahoraMismo ? "ahora" : ""}" data-tipo="${i.tipo}">
      <span class="hora">${i.hora ? escapar(horaBonita(i.hora)) : "Hoy"}</span>
      ${marca}
      <span class="fila-texto"><span class="fila-titulo">${escapar(i.titulo)}${ahoraMismo ? ` <span class="etiqueta-ahora">ahora</span>` : ""}</span>
        <span class="fila-meta">${i.hora && i.fin ? `${escapar(horaBonita(i.hora))} – ${escapar(horaBonita(i.fin))}${i.detalle ? " · " : ""}` : ""}${escapar(i.detalle || "")}</span></span>
    </li>`;
  };
  const cuerpo = items.length
    ? `<ol class="linea-hoy">${[...conHora, ...sinHora].map(fila).join("")}</ol>`
    : `<div class="vacio-hoy"><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>
        <p>Nada agendado para hoy.</p>
        ${lecturas.semestre?.lectura?.existe ? `<button type="button" class="boton boton-chico" data-abrir-accion="tarea">＋ Tarea para hoy</button>` : ""}</div>`;
  return `<article class="tarjeta tarjeta-hoy" id="tarjeta-agenda" data-tarjeta="agenda">
    <div class="tarjeta-cabeza"><h2>Hoy</h2><div class="espaciador"></div>${total ? `<span class="avance-hoy">${hechos} de ${total} hechas</span>` : ""}</div>
    <div class="tarjeta-cuerpo">${cuerpo}</div></article>`;
}

function recordatoriosSistema() {
  const r = [];
  for (const [id, x] of Object.entries(lecturas)) {
    const l = x.lectura;
    if (!l?.existe) continue;
    const nombre = APPS[id].nombre;
    if (l.remoto && !l.remoto.ok) {
      const txt = { BAD_TOKEN: "el token de GitHub no sirve (vencido o inválido)", OTRA_CLAVE: "cambió la contraseña de cifrado", WRONG_KEY: "la contraseña guardada ya no abre los datos", FORBIDDEN: "GitHub rechazó el token", SIN_CONEXION: null }[l.remoto.error];
      if (txt) r.push({ nivel: "alerta", app: id, texto: `${nombre}: ${txt}. Ábrela para arreglarlo.` });
      else if (txt === undefined) r.push({ nivel: "alerta", app: id, texto: `${nombre}: no pude leer GitHub (${l.remoto.mensaje || l.remoto.error})` });
    }
    if (l.configurada && l.pendiente && l.ultimaSync && Date.now() - l.ultimaSync > 864e5) r.push({ nivel: "aviso", app: id, texto: `${nombre} tiene cambios sin subir desde ${hace(l.ultimaSync)}` });
    else if (l.configurada && l.ultimaSync && Date.now() - l.ultimaSync > 7 * 864e5) r.push({ nivel: "info", app: id, texto: `${nombre} no se sincroniza en este dispositivo desde ${hace(l.ultimaSync)}` });
    if (l.configurada && !l.conClave) r.push({ nivel: "aviso", app: id, texto: `${nombre} no tiene la contraseña en este dispositivo: ábrela para escribirla` });
    if (x.tamano && x.tamano.kb > 700 * 1024) r.push({ nivel: "aviso", app: id, texto: `El repo de ${nombre} pesa ${(x.tamano.kb / 1024).toFixed(0)} MB (GitHub recomienda menos de 1 GB)` });
  }
  const hoy = hoyISO();
  for (const c of estado.datos.cuentas) {
    if (!c.fecha || c.fecha < hoy) continue;
    const n = diferenciaDias(hoy, c.fecha);
    if (n <= 3) r.push({ nivel: n <= 1 ? "aviso" : "info", app: null, orden: n, texto: `${c.icono ? c.icono + " " : ""}${c.nombre}: ${enDias(n)}` });
  }
  return r;
}

function listaRecordatorios() {
  const r = [...recordatoriosSistema(), ...recordatoriosPc()];
  for (const id of Object.keys(MODULOS)) {
    const m = lecturas[id]?.modelo;
    if (!m) continue;
    try { r.push(...MODULOS[id].recordatorios(m)); } catch (e) { console.error(e); }
  }
  return r.sort((a, b) => ESTADO_ORDEN[a.nivel] - ESTADO_ORDEN[b.nivel] || (a.orden ?? 99) - (b.orden ?? 99));
}

function tarjetaRecordatorios() {
  const r = listaRecordatorios();
  const cuerpo = r.length
    ? `<ul class="filas">${r.map((x) => `<li class="fila-recordatorio" data-nivel="${x.nivel}">
        <span class="icono-nivel" aria-hidden="true">${x.nivel === "alerta" ? "!" : x.nivel === "aviso" ? "•" : "i"}</span>
        <span class="fila-texto"><span class="fila-titulo">${escapar(x.texto)}</span>${x.app ? `<span class="fila-meta">${escapar(APPS[x.app]?.nombre || "")}</span>` : ""}</span></li>`).join("")}</ul>`
    : `<p class="vacio-chico">Todo en orden. ✓</p>`;
  return `<article class="tarjeta" data-tarjeta="recordatorios">${cabeza("recordatorios", "Recordatorios", r.length ? `<span class="contador">${r.length}</span>` : "")}<div class="tarjeta-cuerpo">${cuerpo}</div></article>`;
}

function tarjetaAccesos() {
  const editando = modoEdicionAccesos;
  const tiles = estado.datos.accesos.map((a, i) => `<div class="acceso-envoltura">
    <a class="acceso" href="${escapar(a.url)}" ${/^https?:/i.test(a.url) ? 'target="_blank" rel="noopener"' : ""} data-acceso="${escapar(a.id)}">
      <span class="acceso-icono">${escapar(a.icono || "🔗")}</span><span class="acceso-nombre">${escapar(a.nombre)}</span></a>
    ${editando ? `<div class="acceso-edicion">
      <button type="button" data-mover-acceso="${i}" data-dir="-1" aria-label="Mover antes" ${i === 0 ? "disabled" : ""}>‹</button>
      <button type="button" data-editar-acceso="${escapar(a.id)}" aria-label="Editar">✎</button>
      <button type="button" data-mover-acceso="${i}" data-dir="1" aria-label="Mover después" ${i === estado.datos.accesos.length - 1 ? "disabled" : ""}>›</button></div>` : ""}
  </div>`).join("");
  const extra = `<button type="button" class="boton fantasma boton-chico" data-accion="editar-accesos">${editando ? "Listo" : "Editar"}</button>`;
  return `<article class="tarjeta" data-tarjeta="accesos">${cabeza("accesos", "Accesos directos", extra)}<div class="tarjeta-cuerpo">
    <div class="accesos ${editando ? "editando" : ""}">${tiles}${editando ? `<button type="button" class="acceso nuevo" data-accion="nuevo-acceso"><span class="acceso-icono">＋</span><span class="acceso-nombre">Agregar</span></button>` : ""}</div>
  </div></article>`;
}

function tarjetaSistema() {
  const filas = Object.entries(APPS).map(([id, app]) => {
    const x = lecturas[id];
    const l = x?.lectura;
    let e = "sin-configurar", txt = "Cargando…";
    if (x?.error) { e = "error"; txt = "No se pudo leer"; }
    else if (l) {
      if (!l.existe) { e = "sin-configurar"; txt = "No se ha abierto en este dispositivo"; }
      else if (!l.configurada) { e = "sin-configurar"; txt = "Sin conectar a GitHub en este dispositivo"; }
      else if (!l.conClave) { e = "bloqueado"; txt = "Falta la contraseña en este dispositivo"; }
      else if (l.remoto && !l.remoto.ok && l.remoto.error !== "SIN_CONEXION") { e = "error"; txt = l.remoto.mensaje || "Error al leer GitHub"; }
      else if (l.pendiente) { e = "pendiente"; txt = `Cambios sin subir · última vez ${hace(l.ultimaSync)}`; }
      else { e = "sincronizado"; txt = `Sincronizada ${hace(l.ultimaSync)}`; }
    }
    const t = x?.tamano;
    const pct = t ? Math.min(1, t.kb / (1024 * 1024)) : 0;
    return `<li class="fila-sistema">
      <span class="estado-sync" data-estado="${e}"><span class="punto"></span></span>
      <span class="fila-texto"><span class="fila-titulo">${escapar(app.nombre)}</span><span class="fila-meta">${escapar(txt)}</span>
        ${t ? `<span class="espacio"><span class="pista"><span class="relleno mv-llena ${pct > 0.7 ? "cuidado" : ""}" style="width:${Math.max(pct * 100, 0.8)}%"></span></span><span>${t.kb < 1024 ? `${t.kb} KB` : `${(t.kb / 1024).toFixed(1)} MB`} de 1 GB</span></span>` : ""}</span>
    </li>`;
  });
  const c = sync.config;
  const propio = `<li class="fila-sistema">
    <span class="estado-sync" data-estado="${sync.estado}"><span class="punto"></span></span>
    <span class="fila-texto"><span class="fila-titulo">Inicio</span><span class="fila-meta">${c ? escapar(TEXTO_SYNC[sync.estado] || sync.estado) + (sync.ultimaSincronizacion ? ` · ${hace(sync.ultimaSincronizacion)}` : "") : "Sin conectar (accesos y cuentas solo en este dispositivo)"}</span></span>
  </li>`;
  return `<article class="tarjeta" data-tarjeta="sistema">${cabeza("sistema", "Estado de tus apps")}<div class="tarjeta-cuerpo">
    <ul class="filas">${filas.join("")}${propio}</ul>
    <p class="nota-pie">${!Object.values(lecturas).some((x) => x.lectura?.configurada) ? "Ninguna app está conectada a GitHub en este dispositivo: Inicio muestra lo guardado aquí."
      : ultimaRemota ? `Revisado en GitHub ${hace(ultimaRemota)}. El espacio es el del repo de datos de cada app.` : "Toca “Actualizar” arriba para revisar GitHub."}</p>
  </div></article>`;
}

// ---------- Umbral (modos de estudio; lee el resumen que publican el celular y el PC por ntfy) ----------
let lecturaUmbral = null; // { modelo, error, at }
async function leerUmbral() {
  if (!umbral.codigo()) { lecturaUmbral = null; pintarTablero(); return; }
  try {
    const msgs = await umbral.mensajes("24h");
    lecturaUmbral = { modelo: umbral.resumir(msgs || []), at: Date.now() };
  } catch (e) {
    lecturaUmbral = { ...(lecturaUmbral || {}), error: e.message || String(e), at: Date.now() };
  }
  if (!document.querySelector("dialog[open]")) pintarTablero();
}

function tarjetaUmbral() {
  const icono = `<span class="app-icono" style="--c:#5b6b4f">⌂</span>`;
  const cab = (extra = "") => `<div class="tarjeta-cabeza">${icono}<h2>Umbral</h2>${extra}<div class="espaciador"></div></div>`;
  let cuerpo;
  if (!umbral.codigo()) {
    cuerpo = `<p class="vacio-chico">Conecta Umbral para ver aquí tu modo activo y tu tiempo de estudio. Copia el código en el PC (Umbral → Ajustes → Celular).</p>
      <button type="button" class="boton boton-chico" data-accion="umbral-conectar">Pegar código</button>`;
  } else if (!lecturaUmbral) {
    cuerpo = `<p class="vacio-chico">Cargando…</p>`;
  } else if (!lecturaUmbral.modelo) {
    cuerpo = `<p class="vacio-chico">No pude leer Umbral: ${escapar(lecturaUmbral.error || "")}</p>`;
  } else {
    const m = lecturaUmbral.modelo;
    const partes = [];
    if (m.activo) {
      const hasta = m.activo.hasta ? `hasta las ${horaBonita(new Date(m.activo.hasta).toTimeString().slice(0, 5))}` : "sin límite";
      partes.push(`<div class="subtitulo">Ahora</div><ul class="filas"><li class="fila-simple"><span class="fila-texto">
        <span class="fila-titulo">${escapar(m.activo.nombre)}</span>
        <span class="fila-meta">${escapar(hasta)}${m.activo.tarea ? ` · para «${escapar(m.activo.tarea)}»` : ""}</span></span></li></ul>`);
    } else {
      partes.push(`<p class="vacio-chico">Sin modo activo.</p>
        <button type="button" class="boton boton-chico" data-accion="umbral-estudiar">Empezar Estudio…</button>`);
    }
    const filas = Object.entries(m.minutos).filter(([, n]) => n > 0)
      .map(([id, n]) => `<div><span>${escapar(m.nombres[id] || id)}</span><b>${n < 60 ? `${n} min` : `${Math.floor(n / 60)} h${n % 60 ? ` ${n % 60} min` : ""}`}</b></div>`);
    const nBloq = Object.values(m.bloqueos).reduce((a, b) => a + b, 0);
    if (nBloq) filas.push(`<div><span>Intentos bloqueados</span><b>${nBloq}</b></div>`);
    if (m.pases) filas.push(`<div><span>Pases</span><b>${m.aTiempo} a tiempo · ${m.tarde} tarde</b></div>`);
    partes.push(`<div class="subtitulo">Hoy</div>`);
    partes.push(filas.length ? `<div class="lineas">${filas.join("")}</div>` : `<p class="vacio-chico">Todavía nada hoy.</p>`);
    if (nBloq) {
      const top = Object.entries(m.bloqueos).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, n]) => `${escapar(k)} ×${n}`).join(" · ");
      partes.push(`<p class="vacio-chico">${top}</p>`);
    }
    if (!m.hay) partes.push(`<p class="vacio-chico">Aún no llega nada del celular ni del PC (activa la sincronización en Umbral).</p>`);
    else if (m.equipos.length) partes.push(`<p class="vacio-chico">Datos de: ${m.equipos.map((x) => escapar(x.equipo)).join(" y ")}${lecturaUmbral.error ? " · sin conexión" : ""}</p>`);
    cuerpo = partes.join("");
  }
  return `<article class="tarjeta" id="tarjeta-umbral" data-tarjeta="umbral">${cab()}<div class="tarjeta-cuerpo">${cuerpo}</div></article>`;
}


// ---------- Tu PC (el semáforo de tus equipos; lo publica el programa Semáforo por ntfy) ----------
let lecturaPc = null; // { equipos, error, at }
async function leerPc({ forzar = false } = {}) {
  if (!pc.codigo()) { lecturaPc = null; return; }
  if (!forzar && lecturaPc?.at && Date.now() - lecturaPc.at < 110e3) return;
  try {
    lecturaPc = { equipos: await pc.equipos(), at: Date.now() };
  } catch (e) {
    lecturaPc = { ...(lecturaPc || {}), error: e.message || String(e), at: Date.now() };
  }
  if (!document.querySelector("dialog[open]")) pintarTablero();
}

const NIVEL_PC = { verde: "sincronizado", amarillo: "pendiente", rojo: "error", gris: "sin-configurar" };
const TEXTO_NIVEL_PC = { verde: "Todo en orden", amarillo: "Algo para mirar", rojo: "Algo falla", gris: "Revisando…" };

function recordatoriosPc() {
  const r = [];
  for (const e of lecturaPc?.equipos || []) {
    if (e.viejo) continue;
    for (const p of e.partes || []) if (p.nivel === "rojo") r.push({ nivel: "alerta", app: null, orden: 1, texto: `${e.equipo}: ${p.nombre} · ${p.resumen}` });
    if (e.mantenimiento?.pendientes) r.push({ nivel: "info", app: null, orden: 5, texto: `${e.equipo}: ${e.mantenimiento.pendientes} cosa${e.mantenimiento.pendientes === 1 ? "" : "s"} en el mantenimiento semanal` });
  }
  return r;
}

function tarjetaPc() {
  const icono = `<span class="app-icono" style="--c:#4f7a5b">◐</span>`;
  const enlazar = `<button type="button" class="boton fantasma boton-chico" data-accion="pc-enlazar">${pc.codigo() ? "Código" : "Enlazar"}</button>`;
  const cab = `<div class="tarjeta-cabeza">${icono}<h2>Tu PC</h2><div class="espaciador"></div>${enlazar}</div>`;
  let cuerpo;
  if (!pc.codigo()) {
    cuerpo = `<p class="vacio-chico">Enlaza el Semáforo para ver aquí cómo están tus equipos: GPU, internet, Syncthing, disco y respaldos. Copia el código en el PC (Semáforo → Ajustes → Tarjeta «Tu PC» en Inicio).</p>`;
  } else if (!lecturaPc) {
    cuerpo = `<p class="vacio-chico">Cargando…</p>`;
  } else if (!lecturaPc.equipos) {
    cuerpo = `<p class="vacio-chico">No pude leer el Semáforo: ${escapar(lecturaPc.error || "")}</p>`;
  } else if (!lecturaPc.equipos.length) {
    cuerpo = `<p class="vacio-chico">Aún no llega nada de tus equipos en las últimas 24 horas. Revisa que el Semáforo esté abierto y tenga este mismo código.</p>`;
  } else {
    cuerpo = lecturaPc.equipos.map((e) => {
      const nivel = e.viejo ? "gris" : e.nivel || "gris";
      const raros = (e.partes || []).filter((p) => p.nivel === "rojo" || p.nivel === "amarillo");
      const filas = e.viejo ? "" : raros.length
        ? `<ul class="filas">${raros.map((p) => `<li class="fila-recordatorio" data-nivel="${p.nivel === "rojo" ? "alerta" : "aviso"}">
            <span class="icono-nivel" aria-hidden="true">${p.nivel === "rojo" ? "!" : "•"}</span>
            <span class="fila-texto"><span class="fila-titulo">${escapar(p.nombre)}</span><span class="fila-meta">${escapar(p.resumen || "")}</span></span></li>`).join("")}</ul>`
        : `<div class="lineas">${(e.partes || []).slice(0, 4).map((p) => `<div><span>${escapar(p.nombre)}</span><b>${escapar(p.resumen || "")}</b></div>`).join("")}</div>`;
      return `<div class="equipo-pc">
        <div class="fila-sistema"><span class="estado-sync" data-estado="${NIVEL_PC[nivel]}"><span class="punto"></span></span>
          <span class="fila-texto"><span class="fila-titulo">${escapar(e.equipo || "PC")}</span>
          <span class="fila-meta">${e.viejo ? `Sin noticias desde ${escapar(hace(e.t))} (apagado o sin internet)` : `${TEXTO_NIVEL_PC[nivel]} · ${escapar(hace(e.t))}`}</span></span></div>
        ${filas}
      </div>`;
    }).join("") + (lecturaPc.error ? `<p class="nota-pie">Sin conexión: esto es lo último que llegó.</p>` : "");
  }
  return `<article class="tarjeta" id="tarjeta-pc" data-tarjeta="pc">${cab}<div class="tarjeta-cuerpo">${cuerpo}</div></article>`;
}

let modoEdicionAccesos = false;

function pintarTablero() {
  const a = estado.datos.ajustes;
  const visibles = a.tarjetas.filter((t) => !a.ocultas.includes(t));
  $("#zona-hoy").innerHTML = visibles.includes("agenda") ? tarjetaAgenda() : "";
  const porAbrir = visibles.filter((t) => MODULOS[t] && sinAbrir(t));
  const html = visibles.filter((t) => t !== "agenda" && !porAbrir.includes(t)).map((t) => {
    if (t === "recordatorios") return tarjetaRecordatorios();
    if (t === "accesos") return tarjetaAccesos();
    if (t === "sistema") return tarjetaSistema();
    if (t === "umbral") return tarjetaUmbral();
    if (t === "pc") return tarjetaPc();
    return tarjetaApp(t);
  });
  if (porAbrir.length) html.push(tarjetaSinAbrir(porAbrir));
  $("#tablero").innerHTML = html.join("");
  for (const t of $("#tablero").children) t.classList.add("mv-aparece"); // aparecen al bajar (S1)
  pintarDestacada();
  pintarAcciones();
  pintarResumen();
}

function pintar() {
  pintarPortada();
  pintarTablero();
}

// ---------- accesos ----------
let accesoEditando = null;
function abrirAcceso(id = null) {
  accesoEditando = id;
  const f = $("#form-acceso");
  f.reset();
  const a = id ? estado.datos.accesos.find((x) => x.id === id) : null;
  $("#titulo-acceso").textContent = a ? "Editar acceso" : "Nuevo acceso";
  if (a) { f.icono.value = a.icono || ""; f.nombre.value = a.nombre; f.url.value = a.url; }
  $("#borrar-acceso").classList.toggle("oculto", !a);
  $("#error-acceso").textContent = "";
  $("#dialogo-acceso").showModal();
}
$("#form-acceso").addEventListener("submit", (e) => {
  e.preventDefault();
  const f = e.target;
  let url = f.url.value.trim();
  if (!/^(https?:\/\/|\.\.?\/|\/)/i.test(url)) url = "https://" + url;
  try { new URL(url, location.href); } catch { $("#error-acceso").textContent = "Revisa la dirección."; return; }
  const valores = { nombre: f.nombre.value.trim(), url, icono: f.icono.value.trim() || "🔗" };
  if (accesoEditando) Object.assign(estado.datos.accesos.find((x) => x.id === accesoEditando), valores);
  else estado.datos.accesos.push({ id: nuevoId(), ...valores });
  guardar();
  $("#dialogo-acceso").close();
  pintarTablero();
});
$("#borrar-acceso").addEventListener("click", () => {
  const a = estado.datos.accesos.find((x) => x.id === accesoEditando);
  if (!a || !confirm(`¿Borrar el acceso “${a.nombre}”?`)) return;
  estado.datos.accesos = estado.datos.accesos.filter((x) => x.id !== accesoEditando);
  guardar();
  $("#dialogo-acceso").close();
  pintarTablero();
});

// ---------- cuentas regresivas ----------
let cuentaEditando = null;
function abrirCuenta(id = null) {
  cuentaEditando = id;
  const f = $("#form-cuenta");
  f.reset();
  const c = id ? estado.datos.cuentas.find((x) => x.id === id) : null;
  $("#titulo-cuenta").textContent = c ? "Editar cuenta regresiva" : "Nueva cuenta regresiva";
  if (c) { f.icono.value = c.icono || ""; f.nombre.value = c.nombre; f.fecha.value = c.fecha; }
  f.fecha.min = hoyISO();
  $("#borrar-cuenta").classList.toggle("oculto", !c);
  $("#error-cuenta").textContent = "";
  $("#dialogo-cuenta").showModal();
}
$("#form-cuenta").addEventListener("submit", (e) => {
  e.preventDefault();
  const f = e.target;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f.fecha.value)) { $("#error-cuenta").textContent = "Elige una fecha."; return; }
  const valores = { nombre: f.nombre.value.trim(), fecha: f.fecha.value, icono: f.icono.value.trim() || "⏳" };
  if (cuentaEditando) Object.assign(estado.datos.cuentas.find((x) => x.id === cuentaEditando), valores);
  else estado.datos.cuentas.push({ id: nuevoId(), ...valores });
  estado.datos.cuentas.sort((a, b) => a.fecha.localeCompare(b.fecha));
  guardar();
  $("#dialogo-cuenta").close();
  pintar();
});
$("#borrar-cuenta").addEventListener("click", () => {
  const c = estado.datos.cuentas.find((x) => x.id === cuentaEditando);
  if (!c || !confirm(`¿Borrar la cuenta regresiva “${c.nombre}”?`)) return;
  estado.datos.cuentas = estado.datos.cuentas.filter((x) => x.id !== cuentaEditando);
  guardar();
  $("#dialogo-cuenta").close();
  pintar();
});

// ---------- ajustes ----------
function abrirAjustes() {
  $("#version").textContent = VERSION;
  $("#campo-nombre").value = estado.datos.ajustes.nombre || "";
  pintarAjustesApariencia();
  pintarOrdenTarjetas();
  pintarAjustesAvisos();
  pintarAjustesSync();
  $("#dialogo-ajustes").showModal();
}
function pintarAjustesAvisos() {
  const p = estadoPermiso();
  const a = ajustesAvisos();
  $("#info-avisos").textContent = {
    granted: "Activadas. Llegan con Inicio abierto o instalado (sin servidor no hay avisos con la página cerrada).",
    denied: "Bloqueadas en este navegador. Actívalas en los permisos del sitio.",
    default: "Aún no las has permitido.",
    "no-disponible": "Este navegador no permite notificaciones.",
  }[p];
  $("#aviso-tareas").checked = a.tareas;
  $("#aviso-resumen").checked = a.resumen;
  $("#hora-resumen").innerHTML = Array.from({ length: 13 }, (_, i) => i + 5).map((h) => `<option value="${h}" ${h === a.horaResumen ? "selected" : ""}>${horaBonita(`${String(h).padStart(2, "0")}:00`)}</option>`).join("");
  $("#botones-avisos").innerHTML = p === "default" ? `<button class="boton primario" data-accion="permitir-avisos">Permitir notificaciones</button>`
    : p === "granted" ? `<button class="boton" data-accion="probar-aviso">Probar</button>` : "";
}
for (const sel of ["#aviso-tareas", "#aviso-resumen", "#hora-resumen"]) {
  $(sel).addEventListener("change", () => {
    guardarAjustesAvisos({ tareas: $("#aviso-tareas").checked, resumen: $("#aviso-resumen").checked, horaResumen: Number($("#hora-resumen").value) });
  });
}

function pintarAjustesApariencia() {
  for (const b of $("#opciones-tema").children) b.setAttribute("aria-pressed", String(b.dataset.tema === temaDispositivo()));
  $("#seccion-tono").hidden = estado.datos.ajustes.estilo !== "sobrio";
  if (window.Apariencia) {
    if (!$("#seccion-tono").hidden) Apariencia.pintarTonos($("#opciones-tono"));
    Apariencia.pintarMovimiento($("#opciones-movimiento"));
  }
  const actual = estado.datos.ajustes.estilo;
  $("#opciones-estilo").innerHTML = ESTILOS.map((x) => `<button type="button" class="estilo-opcion" data-estilo="${x.id}" aria-pressed="${x.id === actual}">
    <span class="mini" style="background:${x.muestra[0]}" aria-hidden="true"><i style="background:${x.muestra[1]}"></i><i style="background:${x.muestra[2]}"></i><i style="background:${x.muestra[3]}"></i></span>
    <span class="nombre-estilo" style="font-family:${x.letra};font-weight:${x.peso}">${x.nombre}</span></button>`).join("");
}
function pintarOrdenTarjetas() {
  const a = estado.datos.ajustes;
  $("#orden-tarjetas").innerHTML = a.tarjetas.map((t, i) => `<li>
    <label class="casilla"><input type="checkbox" data-visible="${t}" ${a.ocultas.includes(t) ? "" : "checked"}> ${escapar(TARJETAS[t])}</label>
    <span class="espaciador"></span>
    <button type="button" class="boton boton-icono boton-chico" data-mover="${i}" data-dir="-1" aria-label="Subir ${escapar(TARJETAS[t])}" ${i === 0 ? "disabled" : ""}>↑</button>
    <button type="button" class="boton boton-icono boton-chico" data-mover="${i}" data-dir="1" aria-label="Bajar ${escapar(TARJETAS[t])}" ${i === a.tarjetas.length - 1 ? "disabled" : ""}>↓</button>
  </li>`).join("");
}
$("#boton-ajustes").addEventListener("click", abrirAjustes);
$("#opciones-tema").addEventListener("click", (e) => {
  const b = e.target.closest("[data-tema]");
  if (!b) return;
  try { localStorage.setItem(K_TEMA, b.dataset.tema); } catch {}
  conTransicionDeTema(e, aplicarApariencia);
  pintarAjustesApariencia();
});
$("#opciones-estilo").addEventListener("click", (e) => {
  const b = e.target.closest("[data-estilo]");
  if (!b) return;
  estado.datos.ajustes.estilo = b.dataset.estilo;
  conTransicionDeTema(e, aplicarApariencia);
  pintarAjustesApariencia();
  guardar();
});
$("#campo-nombre").addEventListener("change", (e) => {
  estado.datos.ajustes.nombre = e.target.value.trim();
  guardar();
  pintarPortada();
});
$("#orden-tarjetas").addEventListener("change", (e) => {
  const t = e.target.dataset.visible;
  if (!t) return;
  const a = estado.datos.ajustes;
  a.ocultas = e.target.checked ? a.ocultas.filter((x) => x !== t) : [...new Set([...a.ocultas, t])];
  guardar();
  pintarTablero();
});
$("#orden-tarjetas").addEventListener("click", (e) => {
  const b = e.target.closest("[data-mover]");
  if (!b) return;
  const lista = estado.datos.ajustes.tarjetas;
  const i = Number(b.dataset.mover), j = i + Number(b.dataset.dir);
  if (j < 0 || j >= lista.length) return;
  [lista[i], lista[j]] = [lista[j], lista[i]];
  guardar();
  pintarOrdenTarjetas();
  pintarTablero();
});

// ---------- sincronización: avisos, conectar y contraseña ----------
const TEXTO_SYNC = {
  [ESTADOS.SIN_CONFIGURAR]: "Sin conectar",
  [ESTADOS.BLOQUEADO]: "Falta contraseña",
  [ESTADOS.SINCRONIZADO]: "Sincronizado",
  [ESTADOS.PENDIENTE]: "Guardando…",
  [ESTADOS.SINCRONIZANDO]: "Sincronizando…",
  [ESTADOS.ERROR]: "Error",
  [ESTADOS.SIN_CONEXION]: "Sin conexión",
};

function pintarAvisoSync(e, mensaje) {
  const html = htmlAvisoSync(e, mensaje);
  const avisos = $("#avisos");
  if (avisos.dataset.html === html) return; // igual que antes: no se vuelve a animar
  avisos.dataset.html = html;
  avisos.innerHTML = html;
}
function htmlAvisoSync(e, mensaje) {
  if (e === ESTADOS.ERROR) {
    return `<div class="aviso alerta mv-aviso"><p><b>Inicio no se pudo sincronizar.</b> ${escapar(mensaje)} Tus cambios siguen en este dispositivo.</p>
      <button class="boton" data-accion="reintentar">Reintentar</button></div>`;
  } else if (e === ESTADOS.BLOQUEADO) {
    return `<div class="aviso alerta mv-aviso"><p>${escapar(mensaje || "Escribe tu contraseña de cifrado para sincronizar Inicio en este dispositivo.")}</p>
      <button class="boton primario" data-accion="desbloquear">Escribir contraseña</button></div>`;
  } else if (e === ESTADOS.SIN_CONFIGURAR && !preferencia("aviso-sync-oculto", false)) {
    return `<div class="aviso-conectar mv-aviso"><p>Sin copia en GitHub<span class="aviso-detalle">: tus accesos y cuentas regresivas están solo en este dispositivo</span></p>
      <button class="boton primario" data-accion="conectar">Conectar</button>
      <button class="boton fantasma" data-accion="ocultar-aviso-sync">Después</button></div>`;
  }
  return "";
}

function pintarAjustesSync() {
  const c = sync.config;
  const info = $("#info-sync");
  const botones = $("#botones-sync");
  if (!c) {
    info.textContent = "No está conectada. Los accesos, cuentas regresivas y tarjetas viven solo en este dispositivo.";
    botones.innerHTML = `<button class="boton primario" data-accion="conectar">Conectar con GitHub</button>`;
    return;
  }
  const cuando = sync.ultimaSincronizacion ? new Date(sync.ultimaSincronizacion).toLocaleString("es-CO") : "aún no";
  info.innerHTML = `Conectada a <code>${escapar(c.usuario)}/${escapar(c.repo)}</code> · ${escapar(TEXTO_SYNC[sync.estado])} · última revisión: ${escapar(cuando)}`;
  botones.innerHTML = `
    <button class="boton" data-accion="sincronizar-ya">Sincronizar ahora</button>
    ${sync.estado === ESTADOS.BLOQUEADO ? `<button class="boton" data-accion="desbloquear">Escribir contraseña</button>` : ""}
    <button class="boton" data-accion="conectar">Cambiar conexión</button>
    <button class="boton" data-accion="olvidar-clave">Olvidar contraseña aquí</button>
    <button class="boton peligro" data-accion="desconectar">Desconectar</button>`;
}

function abrirConectar() {
  const f = $("#form-conectar");
  const c = sync.config;
  const otra = credencialesConocidas();
  f.usuario.value = c?.usuario || otra?.owner || "";
  f.repo.value = c?.repo || "inicio-datos";
  f.token.value = "";
  $("#ayuda-token").innerHTML = otra && !c
    ? `Con permiso <b>Contents: Read and write</b> sobre <code>inicio-datos</code>. Si a tu token de ${escapar(otra.desde)} le agregaste ese repo, <button type="button" class="enlace" data-accion="usar-token">usa el mismo</button>.`
    : `Con permiso <b>Contents: Read and write</b> sobre <code>inicio-datos</code>.`;
  $("#error-conectar").textContent = "";
  $("#dialogo-conectar").showModal();
}

$("#form-conectar").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target;
  const boton = $("#boton-conectar-ok");
  boton.disabled = true;
  boton.textContent = "Probando…";
  $("#error-conectar").textContent = "";
  try {
    $("#dialogo-conectar").close();
    await sync.configurar({ usuario: f.usuario.value, repo: f.repo.value, token: f.token.value });
    f.token.value = "";
    if (sync.estado === ESTADOS.SINCRONIZADO) mostrarToast("Inicio quedó conectado con GitHub");
  } catch (err) {
    $("#error-conectar").textContent = err.message || String(err);
    $("#dialogo-conectar").showModal();
  } finally {
    boton.disabled = false;
    boton.textContent = "Conectar";
    pintarAjustesSync();
  }
});

function pedirContrasena({ isNew }) {
  return new Promise((resolver) => {
    const dlg = $("#dialogo-desbloquear");
    const f = $("#form-desbloquear");
    f.reset();
    $("#titulo-contrasena").textContent = isNew ? "Crea una contraseña de cifrado" : "Escribe tu contraseña de cifrado";
    $("#texto-contrasena").textContent = isNew
      ? "Cifra lo de Inicio antes de subirlo a GitHub. Usa la misma en el PC y en el celular (puede ser la de tus otras apps). Si la pierdes, no se puede recuperar."
      : "Es la contraseña con la que cifraste Inicio en tu otro dispositivo.";
    $("#repetir-contrasena").classList.toggle("oculto", !isNew);
    f.repetir.required = !!isNew;
    $("#error-desbloquear").textContent = "";
    const terminar = (valor) => {
      f.removeEventListener("submit", enviar);
      dlg.removeEventListener("close", cerrar);
      if (dlg.open) dlg.close();
      resolver(valor);
    };
    const enviar = (e) => {
      e.preventDefault();
      if (isNew && f.contrasena.value.length < 8) { $("#error-desbloquear").textContent = "Usa al menos 8 caracteres."; return; }
      if (isNew && f.contrasena.value !== f.repetir.value) { $("#error-desbloquear").textContent = "Las contraseñas no coinciden."; return; }
      terminar(f.contrasena.value);
    };
    const cerrar = () => terminar(null);
    f.addEventListener("submit", enviar);
    dlg.addEventListener("close", cerrar);
    dlg.showModal();
    f.contrasena.focus();
  });
}

// ---------- toast ----------
let temporizadorToast;
function mostrarToast(texto, { deshacer = null } = {}) {
  document.querySelector(".toast")?.remove();
  const t = document.createElement("div");
  t.className = "toast mv-aviso";
  t.setAttribute("role", "status");
  t.innerHTML = `<span>${escapar(texto)}</span>${deshacer ? "<button type=\"button\">Deshacer</button>" : ""}`;
  if (deshacer) $("button", t).onclick = () => { t.remove(); deshacer(); };
  (document.querySelector("dialog[open]") || document.body).append(t);
  clearTimeout(temporizadorToast);
  temporizadorToast = setTimeout(() => (window.Movimiento ? Movimiento.quitar(t) : t.remove()), deshacer ? 7000 : 4500);
}

// ---------- clics generales ----------
document.addEventListener("click", (e) => {
  if (e.target.closest("[data-cerrar]")) { e.target.closest("dialog")?.close(); return; }
  const completar = e.target.closest("[data-completar]");
  if (completar) {
    completar.disabled = true;
    dibujarCheck(completar);
    completarTarea(completar.dataset.completar).catch((err) => {
      completar.disabled = false;
      completar.classList.remove("marcando");
      mostrarToast(err.message || String(err));
    });
    return;
  }
  const accion = e.target.closest("[data-abrir-accion]");
  if (accion) { abrirAccion(accion.dataset.abrirAccion); return; }
  if (!e.target.closest(".buscador")) cerrarBusqueda();
  const cuenta = e.target.closest("[data-cuenta]");
  if (cuenta) { abrirCuenta(cuenta.dataset.cuenta === "nueva" ? null : cuenta.dataset.cuenta); return; }
  const editarAcc = e.target.closest("[data-editar-acceso]");
  if (editarAcc) { abrirAcceso(editarAcc.dataset.editarAcceso); return; }
  const moverAcc = e.target.closest("[data-mover-acceso]");
  if (moverAcc) {
    const l = estado.datos.accesos;
    const i = Number(moverAcc.dataset.moverAcceso), j = i + Number(moverAcc.dataset.dir);
    if (j >= 0 && j < l.length) { [l[i], l[j]] = [l[j], l[i]]; guardar(); pintarTablero(); }
    return;
  }
  if (modoEdicionAccesos && e.target.closest(".acceso[data-acceso]")) { e.preventDefault(); abrirAcceso(e.target.closest("[data-acceso]").dataset.acceso); return; }
  const b = e.target.closest("[data-accion]");
  if (!b) return;
  switch (b.dataset.accion) {
    case "editar-accesos": modoEdicionAccesos = !modoEdicionAccesos; pintarTablero(); break;
    case "nuevo-acceso": abrirAcceso(); break;
    case "conectar": abrirConectar(); break;
    case "pc-enlazar":
      pc.abrirEnlazar({ alListo: () => { lecturaPc = null; pintarTablero(); leerPc({ forzar: true }); } });
      break;
    case "umbral-conectar":
    case "umbral-estudiar":
      umbral.abrirEstudiar({ toast: mostrarToast });
      $("#dialogo-umbral")?.addEventListener("close", () => leerUmbral(), { once: true });
      break;
    case "usar-token": {
      const otra = credencialesConocidas();
      if (otra) { $("#form-conectar").token.value = otra.token; $("#form-conectar").usuario.value = otra.owner; }
      break;
    }
    case "desbloquear": sync.sincronizar({ interactivo: true }); break;
    case "reintentar": case "sincronizar-ya": sync.sincronizar({ interactivo: true }); break;
    case "ocultar-aviso-sync": {
      guardarPreferencia("aviso-sync-oculto", true);
      const aviso = $("#avisos .aviso");
      $("#avisos").dataset.html = "";
      if (aviso && window.Movimiento) Movimiento.quitar(aviso); else $("#avisos").innerHTML = "";
      break;
    }
    case "olvidar-clave":
      if (confirm("¿Olvidar la contraseña de Inicio en este dispositivo? Se pedirá otra vez al sincronizar.")) sync.olvidarContrasena();
      break;
    case "permitir-avisos":
      pedirPermiso().then(pintarAjustesAvisos);
      break;
    case "probar-aviso":
      probarAviso().then((ok) => { if (!ok) mostrarToast("El navegador no dejó mostrar la notificación."); });
      break;
    case "desconectar":
      if (confirm("¿Desconectar Inicio de GitHub en este dispositivo? Lo tuyo sigue aquí y en GitHub; solo deja de sincronizar.")) sync.desconectar();
      break;
  }
});

// ---------- buscador ----------
function cerrarBusqueda() {
  $("#resultados").classList.add("oculto");
}
let relojEco = null;
function pintarBusqueda() {
  const q = $("#campo-buscar").value;
  const caja = $("#resultados");
  clearTimeout(relojEco);
  if (q.trim().length < 2) { caja.classList.add("oculto"); return; }
  const grupos = buscar(q, { lecturas, datos: estado.datos });
  caja.innerHTML = pintarResultados(grupos, q);
  caja.classList.remove("oculto");
  // Eco (en el PC) busca por significado en lecturas, subrayados, clases y notas
  relojEco = setTimeout(async () => {
    const res = await buscarEnEco(q);
    if (!res?.length || $("#campo-buscar").value !== q) return;
    caja.innerHTML = (grupos.length ? pintarResultados(grupos, q) : "") + pintarEco(res);
  }, 300);
}
$("#resultados").addEventListener("click", (e) => {
  const a = e.target.closest("[data-eco]");
  if (!a) return;
  e.preventDefault();
  abrirEnEco(a.dataset.eco).then(mostrarToast).catch(() => mostrarToast("Eco no respondió. ¿Está abierto en este PC?"));
});
$("#campo-buscar").addEventListener("input", pintarBusqueda);
$("#campo-buscar").addEventListener("focus", pintarBusqueda);
$("#campo-buscar").addEventListener("keydown", (e) => {
  if (e.key === "Escape") { e.target.value = ""; cerrarBusqueda(); e.target.blur(); }
  if (e.key === "ArrowDown") { e.preventDefault(); $("#resultados .resultado")?.focus(); }
  if (e.key === "Enter") { const r = $("#resultados .resultado"); if (r) r.click(); }
});
$("#resultados").addEventListener("keydown", (e) => {
  const todos = [...$("#resultados").querySelectorAll(".resultado")];
  const i = todos.indexOf(document.activeElement);
  if (e.key === "ArrowDown") { e.preventDefault(); todos[Math.min(i + 1, todos.length - 1)]?.focus(); }
  if (e.key === "ArrowUp") { e.preventDefault(); (i <= 0 ? $("#campo-buscar") : todos[i - 1]).focus(); }
  if (e.key === "Escape") { cerrarBusqueda(); $("#campo-buscar").focus(); }
});

// Atajos de teclado (en el PC): "/" busca, "n" abre las acciones rápidas.
document.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector("dialog[open]")) return;
  if (/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName)) return;
  if (e.key === "/") { e.preventDefault(); $("#campo-buscar").focus(); }
  if (e.key === "n" || e.key === "N") { e.preventDefault(); abrirMenu(); }
});

$("#boton-agregar").addEventListener("click", () => abrirMenu());
iniciarAcciones({ lecturas, releer: leerUna, toast: mostrarToast });

function revisarNotificaciones() {
  const tareas = lecturas.semestre?.modelo?.conRecordatorio || [];
  revisarAvisos({ tareas, recordatorios: listaRecordatorios() }).catch(() => {});
}

// Cerrar un diálogo tocando el fondo oscuro.
for (const d of $$("dialog")) {
  d.addEventListener("click", (e) => { if (e.target === d) d.close(); });
}

// ---------- arranque ----------
aplicarApariencia();
pintarBotonMontos();
pintar();
listo = true;
pintarAvisoSync(sync.estado);
sync.iniciar();

// Primero lo que ya está en el dispositivo (instantáneo); luego lo último de GitHub si hace rato no se revisa.
await leerTodas();
revisarNotificaciones();
leerUmbral();
leerPc();
const MIN_REMOTA = 5 * 60 * 1000;
if (navigator.onLine !== false && Date.now() - ultimaRemota > MIN_REMOTA) leerTodas({ remoto: true });

// Al volver a la página: relee lo local (por si usaste otra app) y GitHub si pasó un rato.
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState !== "visible") return;
  pintarPortada();
  leerTodas({ remoto: navigator.onLine !== false && Date.now() - ultimaRemota > MIN_REMOTA });
  leerUmbral();
  leerPc();
});
window.addEventListener("online", () => leerTodas({ remoto: true }));
window.addEventListener("offline", () => pintarBotonActualizar());

// Cada minuto: hora del saludo, cambio de día y la clase que está "ahora".
let diaPintado = hoyISO();
setInterval(() => {
  if (document.visibilityState !== "visible") return;
  if (hoyISO() !== diaPintado) { diaPintado = hoyISO(); leerTodas(); }
  pintarPortada();
  pintarBotonActualizar();
  if (!$("#dialogo-ajustes").open && !document.querySelector("dialog[open]")) pintarTablero();
  revisarNotificaciones();
  leerUmbral();
  leerPc();
}, 60000);

// Instalable y con copia sin conexión.
if ("serviceWorker" in navigator && location.protocol !== "file:") {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}
