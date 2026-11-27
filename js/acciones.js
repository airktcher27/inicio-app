// Acciones rápidas desde Inicio: tarea nueva (Semestre), gasto o ingreso (Finanzas), comida y peso (Gym),
// y marcar una tarea como hecha. Cada una escribe en la app correspondiente (ver escritura.js).
import { escribir, registrosDe, TEXTO_SUBIDA } from "./escritura.js";
import { APPS, urlApp } from "./fuentes.js";
import { $, escapar, nuevoId, hoyISO, preferencia, guardarPreferencia, fechaRelativa, horaBonita, decimal, entero, dinero } from "./nucleo.js";

let ctx = null; // { lecturas, releer(id), toast(texto, { deshacer }) }
export function iniciarAcciones(c) {
  ctx = c;
}

const modelo = (id) => ctx.lecturas[id]?.modelo || null;
const disponible = (id) => !!ctx.lecturas[id]?.lectura?.existe;

async function terminar(id, res, hecho, deshacer) {
  await ctx.releer(id);
  const extra = res.subido ? "" : ` · ${TEXTO_SUBIDA[res.motivo] || `no se pudo subir (${res.mensaje || res.motivo}); se subirá al abrir la app`}`;
  ctx.toast(`${hecho}${extra}`, deshacer ? { deshacer } : {});
}

// ---------- menú ----------
export function abrirMenu() {
  const opciones = [
    { id: "tarea", app: "semestre", icono: "✓", nombre: "Tarea", detalle: "a Semestre" },
    { id: "gasto", app: "finanzas", icono: "$", nombre: "Gasto o ingreso", detalle: "a Finanzas" },
    { id: "comida", app: "gym", icono: "🍽", nombre: "Comida", detalle: "a Gym" },
    { id: "peso", app: "gym", icono: "⚖", nombre: "Peso", detalle: "a Gym" },
  ];
  $("#menu-acciones").innerHTML = opciones.map((o) => `<button type="button" class="opcion-accion" data-abrir-accion="${o.id}" ${disponible(o.app) ? "" : "disabled"}>
    <span class="app-icono" style="--c:${APPS[o.app].color}">${o.icono}</span>
    <span class="fila-texto"><b>${o.nombre}</b><span class="fila-meta">${disponible(o.app) ? o.detalle : `Abre ${APPS[o.app].nombre} una vez en este dispositivo`}</span></span></button>`).join("");
  $("#dialogo-menu").showModal();
}

export function abrirAccion(id) {
  $("#dialogo-menu").close();
  ({ tarea: abrirTarea, gasto: abrirGasto, comida: abrirComida, peso: abrirPeso })[id]?.();
}

// ---------- tarea (Semestre) ----------
let interpretarFecha = null;
async function cargarFechasSemestre() {
  if (!interpretarFecha) interpretarFecha = (await import(urlApp("semestre") + "js/fechas.js")).interpretarFecha;
  return interpretarFecha;
}

function abrirTarea() {
  const m = modelo("semestre");
  const f = $("#form-tarea");
  f.reset();
  f.destino.innerHTML = agrupar(m?.destinos || [{ valor: JSON.stringify({ tipo: "bandeja" }), nombre: "Bandeja de entrada", grupo: "" }]);
  const ultimo = preferencia("ultimoDestino", null);
  if (ultimo && [...f.destino.options].some((o) => o.value === ultimo)) f.destino.value = ultimo;
  f.prioridad.value = "4";
  $("#vista-fecha").textContent = "Sin fecha";
  $("#error-tarea").textContent = "";
  cargarFechasSemestre().catch(() => {});
  $("#dialogo-tarea").showModal();
  f.titulo.focus();
}

function agrupar(opciones) {
  const grupos = new Map();
  for (const o of opciones) {
    if (!grupos.has(o.grupo)) grupos.set(o.grupo, []);
    grupos.get(o.grupo).push(o);
  }
  return [...grupos].map(([g, os]) => {
    const html = os.map((o) => `<option value="${escapar(o.valor)}">${escapar(o.nombre)}</option>`).join("");
    return g ? `<optgroup label="${escapar(g)}">${html}</optgroup>` : html;
  }).join("");
}

function fechaDeTarea() {
  const t = $("#form-tarea").cuando.value.trim();
  if (!t) return { fecha: null, hora: null, ok: true };
  if (!interpretarFecha) return { fecha: null, hora: null, ok: false };
  const r = interpretarFecha(t, hoyISO());
  return r ? { fecha: r.fecha || null, hora: r.hora || null, ok: true } : { fecha: null, hora: null, ok: false };
}

$("#form-tarea").cuando.addEventListener("input", async () => {
  await cargarFechasSemestre().catch(() => {});
  const r = fechaDeTarea();
  $("#vista-fecha").textContent = !r.ok ? "No entiendo esa fecha" : r.fecha ? `${fechaRelativa(r.fecha)}${r.hora ? `, ${horaBonita(r.hora)}` : ""} (${r.fecha})` : "Sin fecha";
  $("#vista-fecha").classList.toggle("vencida", !r.ok);
});
$("#form-tarea").addEventListener("click", (e) => {
  const b = e.target.closest("[data-cuando]");
  if (!b) return;
  const f = $("#form-tarea");
  f.cuando.value = b.dataset.cuando;
  f.cuando.dispatchEvent(new Event("input"));
});

$("#form-tarea").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target;
  await cargarFechasSemestre().catch(() => {});
  const { fecha, hora, ok } = fechaDeTarea();
  if (!ok) { $("#error-tarea").textContent = "No entiendo la fecha. Prueba “mañana”, “viernes 3pm” o “15 dic”."; return; }
  const titulo = f.titulo.value.trim();
  if (!titulo) return;
  const destino = JSON.parse(f.destino.value);
  guardarPreferencia("ultimoDestino", f.destino.value);
  const id = nuevoId();
  // Mismos campos que una tarea creada en Semestre.
  const tarea = { col: "tareas", id, titulo, descripcion: "", fecha, hora, prioridad: Number(f.prioridad.value) || 4, recordatorio: null,
    destino, evaluacion: null, hecha: false, hechaEn: null, creada: new Date().toISOString() };
  $("#dialogo-tarea").close();
  const res = await escribir("semestre", [tarea]);
  await terminar("semestre", res, `Tarea agregada${fecha ? ` para ${fechaRelativa(fecha)}` : ""}`);
});

// Marcar una tarea como hecha (con deshacer).
export async function completarTarea(id) {
  const actual = (await registrosDe("semestre")).find((r) => r.col === "tareas" && r.id === id);
  if (!actual) return;
  const res = await escribir("semestre", [{ ...actual, hecha: true, hechaEn: new Date().toISOString() }]);
  await terminar("semestre", res, `Hecha: ${actual.titulo}`, async () => {
    const r2 = await escribir("semestre", [{ ...actual, hecha: false, hechaEn: null }]);
    await terminar("semestre", r2, "Tarea pendiente otra vez");
  });
}

// ---------- gasto o ingreso (Finanzas) ----------
let parseAmount = null;
function abrirGasto() {
  const m = modelo("finanzas");
  const f = $("#form-gasto");
  f.reset();
  if (!m?.cuentas?.length) { ctx.toast("Primero crea una cuenta en Finanzas."); return; }
  f.cuenta.innerHTML = m.cuentas.map((c) => `<option value="${escapar(c.id)}">${escapar(c.nombre)}${c.moneda !== "COP" ? ` (${c.moneda})` : ""}</option>`).join("");
  const ultima = preferencia("ultimaCuenta", null);
  if (ultima && m.cuentas.some((c) => c.id === ultima)) f.cuenta.value = ultima;
  f.fecha.value = hoyISO();
  f.fecha.max = hoyISO();
  ponerTipo("gasto");
  $("#error-gasto").textContent = "";
  import(urlApp("finanzas") + "money.js").then((x) => { parseAmount = x.parseAmount; }).catch(() => {});
  $("#dialogo-gasto").showModal();
  f.monto.focus();
}
function ponerTipo(tipo) {
  const m = modelo("finanzas");
  const f = $("#form-gasto");
  f.tipo.value = tipo;
  for (const b of $("#tipo-mov").children) b.setAttribute("aria-pressed", String(b.dataset.tipo === tipo));
  const cats = (m?.categorias || []).filter((c) => c.tipo === tipo);
  const ultima = preferencia(`ultimaCategoria-${tipo}`, null);
  f.categoria.innerHTML = `<option value="">Sin categoría</option>` + cats.map((c) => `<option value="${escapar(c.id)}">${escapar(c.nombre)}</option>`).join("");
  if (ultima && cats.some((c) => c.id === ultima)) f.categoria.value = ultima;
}
$("#tipo-mov").addEventListener("click", (e) => {
  const b = e.target.closest("[data-tipo]");
  if (b) ponerTipo(b.dataset.tipo);
});

$("#form-gasto").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target;
  const m = modelo("finanzas");
  const cuenta = m.cuentas.find((c) => c.id === f.cuenta.value);
  if (!parseAmount) parseAmount = (await import(urlApp("finanzas") + "money.js")).parseAmount;
  const monto = parseAmount(f.monto.value, cuenta.moneda);
  if (!monto || monto <= 0) { $("#error-gasto").textContent = "Escribe un monto mayor que cero."; return; }
  if (!f.fecha.value) { $("#error-gasto").textContent = "Elige una fecha."; return; }
  guardarPreferencia("ultimaCuenta", cuenta.id);
  if (f.categoria.value) guardarPreferencia(`ultimaCategoria-${f.tipo.value}`, f.categoria.value);
  // Mismos campos que un movimiento creado en Finanzas.
  const mov = { col: "movs", id: crypto.randomUUID(), kind: f.tipo.value, date: f.fecha.value, accountId: cuenta.id, amount: monto,
    categoryId: f.categoria.value || "", note: f.nota.value.trim(), createdAt: Date.now() };
  $("#dialogo-gasto").close();
  const res = await escribir("finanzas", [mov]);
  await terminar("finanzas", res, `${f.tipo.value === "gasto" ? "Gasto" : "Ingreso"} de ${dinero(monto, cuenta.moneda)} anotado en ${cuenta.nombre}`);
});

// ---------- comida (Gym) ----------
const MOMENTOS = [
  { clave: "desayuno", nombre: "Desayuno" },
  { clave: "almuerzo", nombre: "Almuerzo" },
  { clave: "cena", nombre: "Cena" },
  { clave: "merienda", nombre: "Merienda" },
];
const momentoPorHora = (h) => (h < 11 ? "desayuno" : h < 16 ? "almuerzo" : h < 19 ? "merienda" : "cena");
const nutrientes = (a, cantidad) => {
  if (!a || !(cantidad > 0)) return { kcal: 0, proteina: 0 };
  const factor = a.modo === "unidad" ? cantidad : cantidad / 100;
  return { kcal: Math.round((a.kcal || 0) * factor), proteina: Math.round((a.proteina || 0) * factor * 10) / 10 };
};

function abrirComida() {
  const m = modelo("gym");
  const f = $("#form-comida");
  f.reset();
  f.momento.innerHTML = MOMENTOS.map((x) => `<option value="${x.clave}">${x.nombre}</option>`).join("");
  f.momento.value = momentoPorHora(new Date().getHours());
  f.que.innerHTML = (m?.plantillas?.length ? `<optgroup label="Comidas guardadas">${m.plantillas.map((p) => `<option value="p:${escapar(p.id)}">${escapar(p.nombre)}</option>`).join("")}</optgroup>` : "")
    + `<optgroup label="Alimentos">${(m?.alimentos || []).map((a) => `<option value="a:${escapar(a.id)}">${escapar(a.nombre)}</option>`).join("")}</optgroup>`;
  const ultimo = preferencia("ultimaComida", null);
  if (ultimo && [...f.que.options].some((o) => o.value === ultimo)) f.que.value = ultimo;
  $("#error-comida").textContent = "";
  actualizarComida(true);
  $("#dialogo-comida").showModal();
}

function itemsComida() {
  const m = modelo("gym");
  const f = $("#form-comida");
  const [tipo, id] = f.que.value.split(/:(.*)/s);
  const porId = new Map((m?.alimentos || []).map((a) => [a.id, a]));
  if (tipo === "p") {
    const p = m.plantillas.find((x) => x.id === id);
    return (p?.items || []).map((i) => ({ alimento: porId.get(i.alimentoId), cantidad: i.cantidad })).filter((i) => i.alimento);
  }
  const a = porId.get(id);
  return a ? [{ alimento: a, cantidad: Number(String(f.cantidad.value).replace(",", ".")) }] : [];
}

function actualizarComida(reiniciar = false) {
  const m = modelo("gym");
  const f = $("#form-comida");
  const esPlantilla = f.que.value.startsWith("p:");
  $("#campo-cantidad").classList.toggle("oculto", esPlantilla);
  if (!esPlantilla && reiniciar) {
    const a = (m?.alimentos || []).find((x) => `a:${x.id}` === f.que.value);
    f.cantidad.value = a?.porcion || (a?.modo === "unidad" ? 1 : 100);
    $("#unidad-cantidad").textContent = a?.modo === "unidad" ? (a.unidad || "unidades") : "gramos";
  }
  const items = itemsComida();
  const t = items.reduce((s, i) => { const n = nutrientes(i.alimento, i.cantidad); return { kcal: s.kcal + n.kcal, proteina: s.proteina + n.proteina }; }, { kcal: 0, proteina: 0 });
  $("#vista-comida").innerHTML = items.length
    ? `<b>${entero(t.kcal)} kcal</b> · <b>${decimal(t.proteina, 1)} g</b> de proteína${esPlantilla ? `<br><span class="sutil">${items.map((i) => `${escapar(i.alimento.nombre)} ${i.cantidad} ${i.alimento.modo === "unidad" ? "u" : "g"}`).join(" · ")}</span>` : ""}`
    : "";
}
$("#form-comida").que.addEventListener("change", () => actualizarComida(true));
$("#form-comida").cantidad.addEventListener("input", () => actualizarComida());

$("#form-comida").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target;
  const items = itemsComida();
  if (!items.length || items.some((i) => !(i.cantidad > 0))) { $("#error-comida").textContent = "Revisa la cantidad."; return; }
  guardarPreferencia("ultimaComida", f.que.value);
  const fecha = hoyISO();
  const creada = new Date().toISOString();
  // Mismos campos que una comida anotada en Gym.
  const regs = items.map((i) => {
    const n = nutrientes(i.alimento, i.cantidad);
    return { col: "comidas", id: nuevoId(), fecha, momento: f.momento.value, alimentoId: i.alimento.id, nombre: i.alimento.nombre,
      modo: i.alimento.modo, unidad: i.alimento.unidad, cantidad: i.cantidad, kcal: n.kcal, proteina: n.proteina, creada };
  });
  $("#dialogo-comida").close();
  const res = await escribir("gym", regs);
  const kcal = regs.reduce((s, r) => s + r.kcal, 0);
  await terminar("gym", res, `${MOMENTOS.find((x) => x.clave === f.momento.value).nombre}: ${entero(kcal)} kcal anotadas`);
});

// ---------- peso (Gym) ----------
function abrirPeso() {
  const m = modelo("gym");
  const f = $("#form-peso");
  f.reset();
  if (m?.peso) f.peso.placeholder = decimal(m.peso.kg, 1);
  $("#error-peso").textContent = "";
  $("#nota-peso").textContent = m?.pesoHoy ? "Ya anotaste un peso hoy: se reemplaza." : "";
  $("#dialogo-peso").showModal();
  f.peso.focus();
}
$("#form-peso").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target;
  const kg = Number(String(f.peso.value).replace(",", "."));
  if (!(kg > 20 && kg < 400)) { $("#error-peso").textContent = "Revisa el peso (en kg)."; return; }
  const hoy = hoyISO();
  const existente = (await registrosDe("gym")).find((r) => r.col === "cuerpo" && r.fecha === hoy);
  const reg = existente ? { ...existente, peso: kg } : { col: "cuerpo", id: nuevoId(), fecha: hoy, peso: kg };
  $("#dialogo-peso").close();
  const res = await escribir("gym", [reg]);
  await terminar("gym", res, `Peso de hoy: ${decimal(kg, 1)} kg`);
});
