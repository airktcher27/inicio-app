// Tarjeta de Alacena: lo que vence pronto, qué puedes cocinar ya y cuántas cosas hay en la lista de mercado.
// Usa los mismos archivos de la app (…/alacena-app/js/registros.js y calculos.js).
import { urlApp } from "../fuentes.js";
import { escapar, diferenciaDias } from "../nucleo.js";

export async function resumir(lectura, { hoy }) {
  const base = urlApp("alacena") + "js/";
  const [{ desdeRegistros }, C] = await Promise.all([import(base + "registros.js"), import(base + "calculos.js")]);
  const d = desdeRegistros(lectura.registros.filter((r) => !r.deleted));
  const P = C.productos(d);
  const pronto = C.porVencer(d, hoy, 3).map((e) => ({
    nombre: e.nombre.replace(/ \(sobra\)$/, " (sobra)"),
    cantidad: e.productoId && P.get(e.productoId) ? C.cantidadTexto(P.get(e.productoId), e.cantidad) : `${e.cantidad} ${e.cantidad === 1 ? "porción" : "porciones"}`,
    dias: diferenciaDias(hoy, e.vence),
  }));
  const sug = C.sugerencias(d, { hoy });
  const listas = sug.filter((s) => s.estado === "tienes");
  const usan = listas.filter((s) => s.usaPronto.length);
  const lista = C.listaAbierta(d).filter((x) => !x.hecho);
  const plan = (d.plan || []).filter((p) => p.fecha === hoy && !p.hecho).map((p) => C.recetaDe(d, p.recetaId)?.nombre).filter(Boolean);
  return {
    hoy,
    hayDatos: (d.existencias || []).length > 0,
    pronto,
    listas: (usan.length ? usan : listas).slice(0, 3).map((s) => ({ id: s.receta.id, nombre: s.receta.nombre, kcal: s.kcal, proteina: s.proteina })),
    cuantasListas: listas.length,
    lista: lista.length,
    bajos: C.bajoMinimo(d).length,
    plan,
    buscables: C.buscables(d),
  };
}

const enlace = (hash = "#cocinar") => `${urlApp("alacena")}${hash}`;
const cuando = (n) => (n < 0 ? (n === -1 ? "venció ayer" : `venció hace ${-n} días`) : n === 0 ? "vence hoy" : n === 1 ? "vence mañana" : `vence en ${n} días`);

export function pintar(m) {
  if (!m.hayDatos) return `<p class="vacio-chico">La despensa está vacía. <a href="${escapar(enlace("#despensa"))}">Agrega lo que tienes</a> y aquí verás qué cocinar.</p>`;
  const partes = [];
  partes.push(`<div class="lineas">
    <div><span>Puedes cocinar ya</span><b>${m.cuantasListas} receta${m.cuantasListas === 1 ? "" : "s"}</b></div>
    <div><span>Lista de mercado</span><b>${m.lista ? `${m.lista} cosa${m.lista === 1 ? "" : "s"}` : "vacía"}${m.bajos ? ` <span class="sutil">· ${m.bajos} bajo el mínimo</span>` : ""}</b></div>
    ${m.plan.length ? `<div><span>Planeado para hoy</span><b>${escapar(m.plan.join(", "))}</b></div>` : ""}
  </div>`);
  if (m.pronto.length) {
    partes.push(`<div class="subtitulo">Usa primero</div><ul class="filas">${m.pronto.slice(0, 5).map((e) => `<li class="fila-simple"><a class="fila-texto" href="${escapar(enlace("#despensa"))}">
      <span class="fila-titulo">${e.dias <= 0 ? "⚠️" : "⏳"} ${escapar(e.nombre)}</span>
      <span class="fila-meta">${escapar(e.cantidad)} · ${cuando(e.dias)}</span></a></li>`).join("")}</ul>`);
  }
  if (m.listas.length) {
    partes.push(`<div class="subtitulo">${m.pronto.length ? "Con eso puedes cocinar" : "Para cocinar ya"}</div><ul class="filas">${m.listas.map((r) => `<li class="fila-simple"><a class="fila-texto" href="${escapar(enlace(`#receta=${r.id}`))}">
      <span class="fila-titulo">🍳 ${escapar(r.nombre)}</span>
      <span class="fila-meta">${r.kcal} kcal · ${String(r.proteina).replace(".", ",")} g proteína</span></a></li>`).join("")}</ul>`);
  }
  return partes.join("");
}

// Lo vencido o lo que vence hoy sale en Recordatorios.
export function recordatorios(m) {
  const urgentes = m.pronto.filter((e) => e.dias <= 0);
  if (!urgentes.length) return [];
  const nombres = urgentes.slice(0, 3).map((e) => e.nombre).join(", ") + (urgentes.length > 3 ? ` y ${urgentes.length - 3} más` : "");
  const vencidos = urgentes.some((e) => e.dias < 0);
  return [{ nivel: vencidos ? "aviso" : "info", app: "alacena", orden: 3, texto: `${vencidos ? "Revisa en la despensa" : "Usa hoy"}: ${nombres}` }];
}

export function mini(m) {
  if (!m.hayDatos) return { cifra: "—", unidad: "", detalle: "Despensa vacía" };
  return { cifra: String(m.pronto.length), unidad: m.pronto.length === 1 ? "vence pronto" : "vencen pronto", detalle: `${m.cuantasListas} receta${m.cuantasListas === 1 ? "" : "s"} lista${m.cuantasListas === 1 ? "" : "s"} · lista: ${m.lista}` };
}
