// Taller: tu mesa de proyectos. Lee taller-datos (lo deja el revisor cada noche y el EliteDesk cada 15 min)
// y guarda ahí lo que marcas, anotas o cambias en la revisión de la semana.
import { crearDocumento, ESTADOS } from "./comun/documento.js";
import * as M from "./taller-modelo.js";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const VERSION = "0.24.0";
const DIAS_S = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const MESES_L = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const MES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
// Fechas en hora de Colombia (UTC−5 fijo).
const isoCO = (ms = Date.now()) => new Date(ms - 5 * 3600e3).toISOString().slice(0, 10);
const horaCO = (ms) => { const d = new Date(ms - 5 * 3600e3); let h = d.getUTCHours(); const m = String(d.getUTCMinutes()).padStart(2, "0"); const pm = h >= 12; h = h % 12 || 12; return `${h}:${m} ${pm ? "p. m." : "a. m."}`; };
const fechaLarga = (iso) => { const d = new Date(iso + "T12:00:00Z"); return `${DIAS_S[d.getUTCDay()][0].toUpperCase()}${DIAS_S[d.getUTCDay()].slice(1)} ${d.getUTCDate()} de ${MESES_L[d.getUTCMonth()]}`; };
const fecha = (s) => Number(s.slice(8)) + " " + MES[Number(s.slice(5, 7)) - 1];

// ---------- preferencias de este navegador ----------
const PREF = "taller:vista";
let pref = { filtro: "todo", orden: "atencion", zen: false };
try { pref = { ...pref, ...(JSON.parse(localStorage.getItem(PREF)) || {}) }; } catch {}
const guardarPref = () => { try { localStorage.setItem(PREF, JSON.stringify(pref)); } catch {} };

// ---------- datos ----------
let listo = false;
const sync = await crearDocumento({
  app: "taller",
  version: VERSION,
  inicial: M.datosIniciales,
  aRegistros: M.aRegistros,
  desdeRegistros: M.desdeRegistros,
  pedirContrasena,
  alCambiar: ({ estado, mensaje, datosCambiaron }) => {
    pintarSync(estado, mensaje);
    if (listo && datosCambiaron && !escribiendo()) cargar();
  },
});
let datos, P = [], T = [], byId = {}, servidor = null, revisor = null, repos = {};
function cargar() {
  datos = JSON.parse(JSON.stringify(sync.datos));
  ({ P, T, servidor, revisor, repos } = M.vista(datos));
  byId = Object.fromEntries(P.map((p) => [p.id, p]));
  todo();
}
function guardar(nuevos) { datos = nuevos; sync.guardar(JSON.parse(JSON.stringify(datos))); ({ P, T, servidor, revisor, repos } = M.vista(datos)); byId = Object.fromEntries(P.map((p) => [p.id, p])); }
const escribiendo = () => ["INPUT", "SELECT", "TEXTAREA"].includes(document.activeElement?.tagName) && document.activeElement.id !== "q";

const st = { q: "" };
const estado = (p) => p.s;
const pend = (id) => T.filter((t) => t.pr === id && !t.hecho);
const salud = (p) => { const l = pend(p.id); if (l.some((t) => t.k === "falla")) return "bad"; return l.length ? "gold" : "ok"; };
const COLP = { ok: "var(--ok)", gold: "var(--gold)", bad: "var(--bad)" };
const KIND = { etiqueta: "Etiquetas", rama: "Ramas", secreto: "Secretos", falla: "Fallas", servidor: "Servidor", central: "Central", orden: "Orden" };
const AREA = { uni: "Universidad y psicología", lect: "Lectura y aprendizaje", vida: "Día a día", eq: "Equipos y servidor" };
const HOY = () => Date.parse(isoCO());
const dias = (p) => (p.p ? Math.max(0, Math.round((HOY() - Date.parse(p.p)) / 864e5)) : null);
const hace = (n) => (n === null ? "sin repo" : n === 0 ? "hoy" : n === 1 ? "ayer" : `hace ${n} días`);

// ---------- mesa ----------
function resumenK(l) {
  const c = {}; l.forEach((t) => { c[t.k] = (c[t.k] || 0) + 1; });
  const nom = { etiqueta: ["etiqueta", "etiquetas"], rama: ["ramas", "ramas"], secreto: ["secretos", "secretos"], falla: ["falla", "fallas"], servidor: ["servidor", "servidor"], central: ["central", "central"], orden: ["orden", "orden"] };
  return Object.keys(c).map((k) => `<span class="${k === "falla" ? "f" : ""}">${c[k] > 1 && !["secreto", "rama"].includes(k) ? c[k] + " " : ""}${(nom[k] || [k, k])[c[k] > 1 ? 1 : 0]}</span>`).join("");
}
function tile(p) {
  const l = pend(p.id), sal = salud(p), act = estado(p) === "activo", d = dias(p);
  const talla = act ? "big" : l.length ? "med" : "";
  const fr = d === null ? 0 : Math.max(6, 100 - d * 5);
  let h = `<button type="button" class="tile ${talla} ${sal}" data-p="${esc(p.id)}" aria-label="${esc(p.n)}: ${l.length} pendientes, ${esc(hace(d))}">`;
  h += `<span class="nm"><i class="dot"></i>${esc(p.n)}</span>`;
  if (l.length && !act) h += `<span class="cnt">${l.length}</span>`;
  if (act) {
    h += `<span class="cnt">${l.length || ""}</span><span class="meta">${esc(p.meta || "")}</span>`;
    h += `<ul class="pend">${l.slice(0, 3).map((t) => `<li>${esc(t.tx)}</li>`).join("")}${l.length > 3 ? `<li>y ${l.length - 3} más</li>` : ""}</ul>`;
    h += `<span class="mt">${esc(p.t)} · ${esc(hace(d))}</span>`;
  } else if (l.length) h += `<span class="mt">${esc(hace(d))}</span><span class="tags">${resumenK(l)}</span>`;
  else h += `<span class="mt">Al día · ${esc(hace(d))}</span>`;
  return h + `<span class="fr"><i style="width:${fr}%"></i></span></button>`;
}
function peso(p) { const l = pend(p.id); return (estado(p) === "activo" ? 1000 : 0) + (salud(p) === "bad" ? 100 : 0) + l.length * 10 - (dias(p) || 0) / 100; }
function mesa() {
  const L = P.filter((p) => ["activo", "mant"].includes(estado(p)) && (!st.q || p.n.toLowerCase().includes(st.q) || T.some((t) => t.pr === p.id && t.tx.toLowerCase().includes(st.q))));
  const el = $("mesa"), antes = {};
  el.querySelectorAll(".tile").forEach((t) => { antes[t.dataset.p] = t.getBoundingClientRect(); });
  let h = "";
  if (pref.orden === "area") {
    Object.keys(AREA).forEach((a) => {
      const g = L.filter((p) => p.area === a).sort((x, y) => peso(y) - peso(x));
      if (g.length) h += `<div class="area"><b>${AREA[a]}</b>${g.length} proyecto${g.length > 1 ? "s" : ""}</div>` + g.map(tile).join("");
    });
  } else {
    const g = L.slice().sort(pref.orden === "reciente" ? (x, y) => (dias(x) ?? 999) - (dias(y) ?? 999) : (x, y) => peso(y) - peso(x));
    h = g.map(tile).join("");
  }
  el.classList.toggle("porarea", pref.orden === "area");
  el.innerHTML = h || `<div class="area">${st.q ? "Nada coincide con la búsqueda" : "Todavía no hay proyectos"}</div>`;
  document.querySelectorAll(".orden button").forEach((x) => x.setAttribute("aria-pressed", x.dataset.o === pref.orden));
  if (reduce || !el.animate) return;
  el.querySelectorAll(".tile").forEach((t, i) => {
    const a = antes[t.dataset.p], b = t.getBoundingClientRect();
    if (a) { const dx = a.left - b.left, dy = a.top - b.top; if (dx || dy) t.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: "none" }], { duration: 520, easing: "cubic-bezier(.2,.8,.2,1)" }); }
    else t.animate([{ opacity: 0, transform: "scale(.94)" }, { opacity: 1, transform: "none" }], { duration: 420, delay: Math.min(i * 18, 400), easing: "cubic-bezier(.2,.8,.2,1)", fill: "backwards" });
  });
}
document.querySelector(".orden").addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b) return;
  pref.orden = b.dataset.o; guardarPref(); mesa();
});
let soloP = "";
$("mesa").addEventListener("click", (e) => {
  const t = e.target.closest(".tile"); if (!t) return;
  soloP = t.dataset.p; pref.filtro = "todo"; chips(); lista();
  $("toca").scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
});
$("soloX").addEventListener("click", () => { soloP = ""; lista(); });

// ---------- te toca ----------
function filtrados() {
  return T.filter((t) => (!t.hecho || t.id === ultimo) && (!soloP || t.pr === soloP) && (pref.filtro === "todo" || (pref.filtro === "solo" ? t.a : t.k === pref.filtro)) &&
    (!st.q || t.tx.toLowerCase().includes(st.q) || (byId[t.pr]?.n || "").toLowerCase().includes(st.q)));
}
function chips() {
  const ab = T.filter((t) => !t.hecho);
  const op = [["todo", "Todo", ab.length], ["solo", "Detectado solo", ab.filter((t) => t.a).length]]
    .concat(Object.keys(KIND).map((k) => [k, KIND[k], ab.filter((t) => t.k === k).length]).filter((x) => x[2]));
  if (!op.some((x) => x[0] === pref.filtro)) pref.filtro = "todo";
  $("chips").innerHTML = op.map(([k, n, c]) => `<button type="button" class="chip" data-f="${k}" aria-pressed="${pref.filtro === k}">${n}<em>${c}</em></button>`).join("");
}
const ORD_EST = ["activo", "mant", "pausa", "idea"];
function lista() {
  $("solo").classList.toggle("on", !!soloP);
  $("soloT").textContent = soloP ? "Solo " + (byId[soloP]?.n || soloP) : "";
  const L = filtrados(), grupos = {};
  L.forEach((t) => (grupos[t.pr] ||= []).push(t));
  const orden = Object.keys(grupos).sort((a, b) => ORD_EST.indexOf(estado(byId[a] || {})) - ORD_EST.indexOf(estado(byId[b] || {})) || grupos[b].length - grupos[a].length);
  $("lista").innerHTML = orden.length ? orden.map((id) => {
    const p = byId[id] || { n: id };
    return `<div class="grupo"><h3><i style="background:${COLP[byId[id] ? salud(p) : "gold"]}"></i>${esc(p.n)}</h3>` + grupos[id].map((t) =>
      `<div class="it${t.hecho ? " hecho" : ""}" data-t="${esc(t.id)}">
        <button type="button" class="ck" aria-label="Marcar como hecho: ${esc(t.tx)}" aria-pressed="${t.hecho}"><span><svg viewBox="0 0 14 14"><path d="M2.5 7.5l3 3 6-7"/></svg></span></button>
        <div class="tx">${esc(t.tx)}</div>
        <div class="der"><span class="min">${t.m} min</span><span class="tipo ${t.a ? "auto" : "mano"}">${t.a ? "detectado" : "anotado"}</span></div>
        ${t.por ? `<div class="por">${esc(t.por)}</div>` : ""}
        ${t.c ? `<div class="cmd"><code>${esc(t.c)}</code><button type="button" data-copy="${esc(t.id)}">Copiar</button></div>` : ""}
        ${t.enlace && /^https:\/\/github\.com\//.test(t.enlace) ? `<div class="enl"><a href="${esc(t.enlace)}" target="_blank" rel="noopener">Ver la corrida en GitHub</a></div>` : ""}
      </div>`).join("") + `</div>`;
  }).join("") : `<div class="vacio">Nada por aquí. Buen momento para descansar.</div>`;
}
function resumen() {
  const ab = T.filter((t) => !t.hecho), rap = ab.filter((t) => t.m <= 1).length;
  const semana = T.filter((t) => t.hecho && t.hechoEn && t.hechoEn > Date.now() - 7 * 864e5).length;
  $("cuenta").textContent = `${ab.length} abiertos · ${ab.filter((t) => t.a).length} detectados solos`;
  $("progi").style.width = (semana + ab.length ? (semana / (semana + ab.length)) * 100 : 0) + "%";
  $("progt").textContent = semana ? `Esta semana cerraste ${semana}.${rap ? ` ${rap} más se hacen en un minuto.` : ""}` : rap ? `${rap} se hacen en un minuto cada uno.` : "";
  $("titulo").textContent = ab.length ? `${ab.length} cosa${ab.length > 1 ? "s" : ""} te espera${ab.length > 1 ? "n" : ""}${rap ? `; ${rap} ${rap > 1 ? "son" : "es"} de un minuto` : ""}` : "Todo al día";
  const sel = document.querySelector("#anotar select"), v = sel.value;
  sel.innerHTML = P.filter((p) => p.s !== "idea").map((p) => `<option value="${esc(p.id)}">${esc(p.n)}</option>`).join("");
  if (v && byId[v]) sel.value = v; else if (soloP && byId[soloP]) sel.value = soloP;
}
let ultimo = null, ultimoDeshacer = null, tAviso = 0;
function marcar(id, hecho) { guardar(M.marcar(datos, id, hecho)); }
$("lista").addEventListener("click", (e) => {
  const cp = e.target.closest("[data-copy]");
  if (cp) {
    const t = T.find((x) => x.id === cp.dataset.copy);
    navigator.clipboard.writeText(t.c).then(() => { cp.textContent = "Copiado"; setTimeout(() => { cp.textContent = "Copiar"; }, 1400); }).catch(() => { cp.textContent = "Selecciona y copia"; });
    return;
  }
  const ck = e.target.closest(".ck"); if (!ck) return;
  const row = ck.closest(".it"), id = row.dataset.t, t = T.find((x) => x.id === id);
  if (t.hecho) { marcar(id, false); ultimo = null; todo(); return; }
  marcar(id, true);
  row.classList.add("hecho"); ck.setAttribute("aria-pressed", "true");
  ultimo = ultimoDeshacer = id; aviso("Hecho: " + t.tx);
  setTimeout(() => row.classList.add("sale"), reduce ? 0 : 450);
  setTimeout(() => { if (ultimo === id) ultimo = null; todo(); }, reduce ? 0 : 800);
});
function aviso(txt, deshacer = true) {
  $("avisoT").textContent = txt.length > 60 ? txt.slice(0, 58) + "…" : txt;
  $("deshacer").hidden = !deshacer;
  $("aviso").classList.add("on"); clearTimeout(tAviso);
  tAviso = setTimeout(() => $("aviso").classList.remove("on"), 4200);
}
$("deshacer").addEventListener("click", () => {
  const id = ultimoDeshacer; if (id) { marcar(id, false); ultimoDeshacer = null; todo(); if (pref.zen) zen(); }
  $("aviso").classList.remove("on");
});
$("chips").addEventListener("click", (e) => { const b = e.target.closest(".chip"); if (b) { pref.filtro = b.dataset.f; guardarPref(); chips(); lista(); } });
$("q").addEventListener("input", (e) => { st.q = e.target.value.trim().toLowerCase(); lista(); mesa(); });
addEventListener("keydown", (e) => { if (e.key === "/" && !escribiendo() && document.activeElement.id !== "q") { e.preventDefault(); $("q").focus(); } });
$("anotar").addEventListener("submit", (e) => {
  e.preventDefault();
  const f = e.target, texto = f.elements.texto.value.trim();
  if (!texto) return;
  guardar(M.anotar(datos, { proyecto: f.elements.proyecto.value, texto, minutos: f.elements.minutos.value }));
  f.elements.texto.value = ""; f.elements.texto.blur();
  aviso("Anotado: " + texto, false); todo();
});

// ---------- cómo está todo ----------
function instrumentos() {
  const sv = M.estadoServidor(servidor), s = sv.s || {};
  const ab = T.filter((t) => !t.hecho);
  const web = P.filter((p) => p.repo && !["servidor", "central"].includes(p.id));
  const fallan = [...new Set(ab.filter((t) => t.k === "falla").map((t) => t.pr))];
  const central = byId.central, pc = ab.filter((t) => t.pr === "central");
  const memUso = s.memoria ? (s.memoria.totalMB - s.memoria.disponibleMB) / 1024 : null;
  const INST = [
    { n: "EliteDesk", luz: sv.luz, lt: sv.texto,
      g: memUso != null ? memUso.toFixed(1).replace(".", ",") : "—", gu: s.memoria ? `de ${Math.round(s.memoria.totalMB / 1024)} GB` : "memoria",
      bar: s.memoria ? memUso / (s.memoria.totalMB / 1024) : 0,
      f: [["Servicios", s.contenedores ? (s.caidos?.length ? `caídos: ${s.caidos.join(", ")}` : `${s.contenedores.filter((c) => c.estado === "running").length} arriba`) : "sin dato"],
        ["Disco de datos", s.disco ? `${Math.round(s.disco.libreGB)} GB libres` : "sin dato"],
        ["Respaldo", s.respaldo ? `${s.respaldo.fecha || "?"}${s.respaldo.ok ? "" : " · falló"}` : "sin dato"],
        ["Modo central", s.contenedores ? (s.central ? "prendido" : "apagado") : "sin dato"]] },
    { n: "Apps y repos", luz: fallan.length ? "ro" : "", lt: fallan.length ? `${fallan.length} con fallas` : "Todo corre",
      g: String(web.length - fallan.length), gu: `de ${web.length} bien`, bar: web.length ? (web.length - fallan.length) / web.length : 0,
      f: [["Ramas de más", String(ab.filter((t) => t.k === "rama").length)], ["Secretos que faltan", String(ab.filter((t) => t.k === "secreto").length)],
        ["Etiquetas", String(ab.filter((t) => t.k === "etiqueta").length)], ["Con fallas", fallan.map((id) => byId[id]?.n || id).join(", ") || "ninguna"]] },
    { n: "Central de llamadas", luz: s.contenedores ? (s.central ? "" : "ap") : "ap", lt: s.contenedores ? (s.central ? "Prendida" : "Apagada") : "Sin dato",
      g: String(pc.length), gu: pc.length === 1 ? "pendiente" : "pendientes", bar: 0,
      f: [["Estado", central ? M.ESTADO_LARGO[central.s] : "—"], ["Meta", central?.meta || "—"], ["Último cambio", central ? hace(dias(central)) : "—"]] },
    { n: "Revisor nocturno", luz: revisor?.hora && Date.now() - revisor.hora < 36 * 3600e3 ? "" : "am", lt: revisor?.hora ? `Revisó ${isoCO(revisor.hora) === isoCO() ? "hoy" : fecha(isoCO(revisor.hora))}, ${horaCO(revisor.hora)}` : "Todavía no corre",
      g: String(revisor?.repos ?? "—"), gu: "repos", bar: 0,
      f: [["Avisos detectados", String(revisor?.avisos ?? "—")], ["Anotados por ti", String(ab.filter((t) => !t.a).length)], ["Versión", revisor?.version || "—"]] },
  ];
  $("inst").innerHTML = INST.map((i) => `<article class="ins">
    <div class="top"><h3>${esc(i.n)}</h3><span class="luz ${i.luz}"><i></i>${esc(i.lt)}</span></div>
    <div class="grande">${esc(i.g)}<small>${esc(i.gu)}</small></div>
    <div class="barra"><i data-w="${Math.max(0, Math.min(1, i.bar)) * 100}"></i></div>
    ${i.f.map(([a, b]) => `<div class="fil"><span>${esc(a)}</span><span>${esc(b)}</span></div>`).join("")}
  </article>`).join("");
  requestAnimationFrame(() => document.querySelectorAll(".ins [data-w]").forEach((b) => { b.style.width = b.dataset.w + "%"; }));
  const malos = [sv.luz === "ro" || sv.luz === "am" ? "el EliteDesk" : null, ...fallan.map((id) => byId[id]?.n || id)].filter(Boolean);
  $("instT").textContent = !sv.hay && !fallan.length ? "Cómo está todo" : malos.length ? `Revisa ${malos.slice(0, 3).join(", ")}${malos.length > 3 ? " y más" : ""}` : "Todo está bien";
}

// ---------- pulso ----------
let selDia = null;
function pulso() {
  const hoy = isoCO(), DIAS = [];
  for (let i = 19; i >= 0; i--) DIAS.push(isoCO(Date.parse(hoy + "T12:00:00Z") - i * 864e5 + 5 * 3600e3));
  const porDia = DIAS.map((d) => ({ d, r: Object.entries(repos).filter(([, x]) => (x.actualizado || "").slice(0, 10) === d).map(([id, x]) => x.repo || id) }));
  const maxN = Math.max(1, ...porDia.map((x) => x.r.length));
  if (!selDia || !DIAS.includes(selDia)) selDia = [...porDia].reverse().find((x) => x.r.length)?.d || hoy;
  $("dias").innerHTML = porDia.map((x) => `<button type="button" class="dia${x.d === selDia ? " sel" : ""}" data-d="${x.d}" aria-label="${fecha(x.d)}: ${x.r.length} repos"><span class="col" data-h="${(x.r.length / maxN) * 100}">${x.r.map(() => "<i></i>").join("")}</span><small>${Number(x.d.slice(8))}</small></button>`).join("");
  const s = porDia.find((x) => x.d === selDia);
  $("det").innerHTML = `<b>${fecha(selDia)}</b>` + (s.r.length ? s.r.map((n) => `<span>${esc(n)}</span>`).join("") : "<span>Sin cambios ese día</span>");
  requestAnimationFrame(() => document.querySelectorAll(".dia .col").forEach((c) => { c.style.height = `max(${Number(c.dataset.h) ? 14 : 4}px, ${c.dataset.h}%)`; }));
  const total = porDia.reduce((a, x) => a + x.r.length, 0);
  $("pulsoT").textContent = total ? `${total} repo${total > 1 ? "s" : ""} con cambios en los últimos 20 días` : "Tus repos, día a día";
}
$("dias").addEventListener("click", (e) => { const b = e.target.closest(".dia"); if (b) { selDia = b.dataset.d; pulso(); } });

// ---------- tablero de estados ----------
const COLS = [["activo", "Activos", "Máximo 3, con meta y fin."], ["mant", "Mantenimiento", "Terminado; solo avisa si algo falla."], ["pausa", "En pausa", "Con plan, sin fecha."], ["idea", "Ideas", "Esperan a que se libere un lugar."]];
function tablero() {
  $("tab").innerHTML = COLS.map(([k, n, d]) => {
    const L = P.filter((p) => estado(p) === k);
    return `<div class="colu${k === "activo" ? " act" : ""}"><h3>${n}<small>${L.length}${k === "activo" ? " de 3" : ""}</small></h3><p>${d}</p><div class="pc">${L.map((p) => `<span class="pj"><i style="background:${COLP[salud(p)]}"></i>${esc(p.n)}</span>`).join("")}</div></div>`;
  }).join("");
}

// ---------- revisión de la semana ----------
const dlg = $("rev");
let paso = 0, elegidos = [];
function rvPintar() {
  dlg.querySelectorAll(".pasos i").forEach((i, n) => i.classList.toggle("on", n <= paso));
  $("rvAtras").style.visibility = paso && paso < 3 ? "visible" : "hidden";
  $("rvSig").textContent = paso === 2 ? "Guardar semana" : paso === 3 ? "Cerrar" : "Siguiente";
  const c = $("rvC");
  if (paso === 0) {
    const hechos = T.filter((t) => t.hecho && t.hechoEn > Date.now() - 7 * 864e5);
    c.innerHTML = `<h2 id="rvT">Lo que cerraste esta semana</h2><p>${hechos.length ? `${hechos.length} pendiente${hechos.length > 1 ? "s" : ""} en los últimos 7 días.` : "Esta semana no marcaste pendientes como hechos. No pasa nada: sigue con lo que viene."}</p><div class="rvl">${hechos.slice(0, 24).map((t) => `<button type="button" disabled>${esc(t.tx)}</button>`).join("")}</div>`;
  }
  if (paso === 1) c.innerHTML = `<h2 id="rvT">Elige tus 3 activos</h2><p>Lo demás queda en mantenimiento, en pausa o como idea. Puedes elegir hasta 3.</p><div class="rvl" id="rvl">${P.filter((p) => p.id !== "taller" || byId.taller.repo).map((p) => `<button type="button" data-p="${esc(p.id)}" aria-pressed="${elegidos.includes(p.id)}">${esc(p.n)}</button>`).join("")}</div>`;
  if (paso === 2) { const ideas = P.filter((p) => estado(p) === "idea" && !elegidos.includes(p.id)); c.innerHTML = `<h2 id="rvT">Tu cola de ideas</h2><p>${ideas.length ? `${ideas.length} idea${ideas.length > 1 ? "s" : ""} esperan. No hace falta decidir nada hoy; solo mirarlas.` : "No tienes ideas en espera."}</p><div class="rvl">${ideas.map((p) => `<button type="button" disabled>${esc(p.n)}</button>`).join("")}</div>`; }
  if (paso === 3) c.innerHTML = `<div class="fin"><svg viewBox="0 0 90 90" aria-hidden="true"><circle cx="45" cy="45" r="40" fill="var(--golds)"/><path d="M27 46l12 12 24-27" fill="none" stroke="var(--gold)" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="70" stroke-dashoffset="70"><animate attributeName="stroke-dashoffset" to="0" dur=".6s" fill="freeze"/></path></svg><h2 id="rvT">Semana lista</h2><p>${elegidos.length} activo${elegidos.length === 1 ? "" : "s"} para la semana: ${esc(elegidos.map((id) => byId[id]?.n || id).join(", ") || "ninguno")}.</p></div>`;
}
$("rvC").addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b || b.disabled || !b.dataset.p) return;
  const id = b.dataset.p, k = elegidos.indexOf(id);
  if (k >= 0) elegidos.splice(k, 1);
  else if (elegidos.length >= 3) { b.classList.remove("no"); void b.offsetWidth; b.classList.add("no"); return; }
  else elegidos.push(id);
  b.setAttribute("aria-pressed", elegidos.includes(id));
});
$("abrirRev").addEventListener("click", () => { paso = 0; elegidos = P.filter((p) => estado(p) === "activo").map((p) => p.id); rvPintar(); dlg.showModal(); });
$("rvAtras").addEventListener("click", () => { if (paso > 0) { paso--; rvPintar(); } });
$("rvSig").addEventListener("click", () => {
  if (paso === 2) {
    let d = datos;
    for (const p of P) {
      if (!d.proyectos?.[p.id]) continue;
      if (elegidos.includes(p.id) && p.s !== "activo") d = M.cambiarEstado(d, p.id, "activo");
      else if (!elegidos.includes(p.id) && p.s === "activo") d = M.cambiarEstado(d, p.id, "pausa");
    }
    if (d !== datos) { guardar(d); todo(); }
  }
  if (paso === 3) { dlg.close(); return; }
  paso++; rvPintar();
});

// ---------- modo zen ----------
function zen() {
  const r = M.resumen(datos);
  const ab = T.filter((t) => !t.hecho), est = (id) => byId[id]?.s;
  const n = ab.slice().sort((a, b) => (est(a.pr) === "activo" ? 0 : 1) - (est(b.pr) === "activo" ? 0 : 1) || a.m - b.m).slice(0, 3);
  $("zenF").textContent = fechaLarga(isoCO());
  $("zenT").textContent = n.length ? (n.length === 3 ? "Tres cosas para hoy" : n.length === 2 ? "Dos cosas para hoy" : "Una cosa para hoy") : "Nada pendiente hoy";
  $("zenL").innerHTML = n.map((t) => `<li data-t="${esc(t.id)}"><button type="button" class="ck" aria-label="Marcar como hecho: ${esc(t.tx)}"><span><svg viewBox="0 0 14 14"><path d="M2.5 7.5l3 3 6-7"/></svg></span></button><div class="tx">${esc(t.tx)}</div><span class="min">${t.m} min</span><div class="por">${esc(byId[t.pr]?.n || t.pr)}</div></li>`).join("");
  const resto = ab.length - n.length;
  $("zenQ").textContent = resto > 0 ? `Quedan ${resto} más; aparecen cuando termines estas.` : "";
  $("zenA").innerHTML = r.activos.map((p) => `<div><b>${esc(p.n)}</b><span>${esc(p.meta || p.pendientes + " pendientes")}</span></div>`).join("") || `<div><span>Elige tus activos en la revisión de la semana.</span></div>`;
  const malos = [...(r.servidor.luz === "ro" || r.servidor.luz === "am" ? ["el EliteDesk"] : []), ...r.fallan];
  $("zenC").className = "calma" + (malos.length ? " am" : "");
  $("zenC").innerHTML = `<i></i>${malos.length ? "Todo en orden, salvo " + esc(malos.join(" y ")) + "." : "Todo en orden en el servidor y en tus apps."}`;
}
$("zenL").addEventListener("click", (e) => {
  const ck = e.target.closest(".ck"); if (!ck) return;
  const li = ck.closest("li"), id = li.dataset.t, t = T.find((x) => x.id === id);
  marcar(id, true);
  li.querySelector(".ck span").style.cssText = "background:var(--ok);border-color:var(--ok)";
  li.querySelector("svg").style.strokeDashoffset = "0";
  ultimoDeshacer = id; aviso("Hecho: " + t.tx);
  setTimeout(() => li.classList.add("sale"), reduce ? 0 : 350);
  setTimeout(() => { zen(); todo(); }, reduce ? 0 : 750);
});
function modoZen(on) {
  pref.zen = on; guardarPref();
  document.body.classList.toggle("zen", on);
  $("zenB").setAttribute("aria-pressed", on);
  if (on) zen(); else todo();
  scrollTo(0, 0);
}
$("zenB").addEventListener("click", () => modoZen(!pref.zen));
addEventListener("keydown", (e) => { if ((e.key === "z" || e.key === "Z") && !e.ctrlKey && !e.metaKey && !escribiendo() && document.activeElement.id !== "q" && !document.querySelector("dialog[open]")) modoZen(!pref.zen); });

// ---------- todo junto ----------
function todo() {
  const conectado = !!sync.config, hay = P.length > 1 || T.length > 0;
  $("bienvenida").hidden = conectado && hay;
  document.querySelector("main").hidden = !hay;
  $("zenB").hidden = $("abrirRev").hidden = document.querySelector(".busca").hidden = !hay;
  if (!conectado) { $("bvT").textContent = "Conecta Taller"; $("bvB").hidden = false; $("bvL").hidden = false; }
  else if (!hay) {
    $("bvT").textContent = sync.estado === ESTADOS.BLOQUEADO ? "Falta la contraseña de Taller" : "Esperando la primera revisión";
    $("bvP").textContent = sync.estado === ESTADOS.BLOQUEADO ? "Escríbela para descifrar lo que dejó el revisor." : "Cuando el revisor corra por primera vez (Actions → Revisar proyectos → Run workflow en el repo taller), aquí aparecerán tus proyectos.";
    $("bvL").hidden = true; $("bvB").textContent = sync.estado === ESTADOS.BLOQUEADO ? "Escribir contraseña" : "Revisar ahora"; $("bvB").hidden = false;
  }
  $("hoy").textContent = fechaLarga(isoCO()) + (revisor?.hora ? ` · revisado ${isoCO(revisor.hora) === isoCO() ? "hoy" : fecha(isoCO(revisor.hora))}, ${horaCO(revisor.hora)}` : "");
  if (!hay) return;
  chips(); lista(); resumen(); mesa(); tablero(); instrumentos(); pulso();
  if (pref.zen) zen();
}

// ---------- sincronización ----------
const TEXTO = { [ESTADOS.SIN_CONFIGURAR]: "Conectar", [ESTADOS.BLOQUEADO]: "Desbloquear", [ESTADOS.SINCRONIZADO]: "Al día", [ESTADOS.PENDIENTE]: "Guardando", [ESTADOS.SINCRONIZANDO]: "Sincronizando", [ESTADOS.ERROR]: "Error", [ESTADOS.SIN_CONEXION]: "Sin conexión" };
const LUZ = { [ESTADOS.SINCRONIZADO]: "ok", [ESTADOS.ERROR]: "mal", [ESTADOS.SIN_CONEXION]: "mal", [ESTADOS.PENDIENTE]: "va", [ESTADOS.SINCRONIZANDO]: "va" };
function pintarSync(e = sync.estado, msj = sync.mensaje) {
  $("syncT").textContent = TEXTO[e] || e;
  $("syncB").dataset.e = LUZ[e] || "";
  $("syncB").title = msj || "";
}
function abrirConectar() {
  const f = $("fConectar"), c = sync.config;
  if (c) { f.elements.usuario.value = c.usuario; f.elements.repo.value = c.repo; }
  $("dcErr").textContent = "";
  $("dConectar").showModal();
}
async function botonSync() {
  if (!sync.config) return abrirConectar();
  await sync.sincronizar({ interactivo: true });
}
$("syncB").addEventListener("click", botonSync);
$("bvB").addEventListener("click", botonSync);
$("dcNo").addEventListener("click", () => $("dConectar").close());
$("fConectar").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target;
  $("dConectar").close();
  try {
    await sync.configurar({ usuario: f.elements.usuario.value.trim(), repo: f.elements.repo.value.trim(), token: f.elements.token.value.trim() });
    f.elements.token.value = "";
    cargar();
  } catch (err) {
    $("dcErr").textContent = err.message || String(err);
    $("dConectar").showModal();
  }
});
function pedirContrasena({ isNew }) {
  return new Promise((resolver) => {
    const d = $("dClave"), f = $("fClave");
    f.reset();
    $("dkP").textContent = isNew
      ? "Taller todavía no tiene datos en GitHub. Usa la misma contraseña que pondrás en el secreto TALLER_CLAVE del repo taller y en el EliteDesk."
      : "La de Taller: la misma del secreto TALLER_CLAVE.";
    const fin = (v) => { f.removeEventListener("submit", ok); d.removeEventListener("close", no); if (d.open) d.close(); resolver(v); };
    const ok = (e) => { e.preventDefault(); fin(f.elements.clave.value); };
    const no = () => fin(null);
    f.addEventListener("submit", ok);
    d.addEventListener("close", no);
    $("dkNo").onclick = () => fin(null);
    d.showModal();
  });
}
addEventListener("focus", () => { if (sync.config) sync.sincronizar(); });

// ---------- arranque ----------
listo = true;
cargar();
pintarSync();
if (pref.zen) modoZen(true);
if (sync.config) sync.iniciar();
