// Tarjeta de Predio: cuántas buenas ofertas de apartamentos hay en tus zonas y rangos, las mejores de compra
// y si el revisor dejó de leer Fincaraíz. Lee el resumen que deja el revisor (resumen/ultimo) y tus marcas.
import { urlApp } from "../fuentes.js";
import { escapar, hace } from "../nucleo.js";

export const titulo = "Predio";

const millones = (n) => `$${(n / 1e6).toLocaleString("es-CO", { maximumFractionDigits: n >= 1e8 ? 0 : 1 })} M`;
const pct = (x) => `${Math.round(x * 100)} %`;

export async function resumir(lectura) {
  const vivos = lectura.registros.filter((r) => !r.deleted);
  const uno = (col, id) => vivos.find((r) => r.col === col && r.id === id) || null;
  const marcas = Object.fromEntries(vivos.filter((r) => r.col === "marcas").map((r) => [r.id, r]));
  const res = uno("resumen", "ultimo");
  const rev = uno("revisor", "ultimo");
  const top = (res?.top || []).filter((x) => marcas[x.id]?.estado !== "descartado");
  return {
    hayDatos: !!res,
    compra: res?.compra || 0,
    arriendo: res?.arriendo || 0,
    activos: res?.activos || 0,
    sinRango: !!res?.sinRango,
    bloqueado: !!res?.bloqueado,
    top: top.slice(0, 3),
    sinVer: top.filter((x) => !marcas[x.id]?.vista).length,
    guardados: Object.values(marcas).filter((m) => m.estado === "guardado").length,
    leidoEn: rev?.leidoEn || res?.t || 0,
  };
}

const enlace = (hash = "") => `${urlApp("predio")}${hash}`;

export function pintar(m) {
  if (!m.hayDatos) return `<p class="vacio-chico">Aún no hay lecturas. <a href="${escapar(enlace())}">Abre Predio</a> y toca «Buscar ahora».</p>`;
  const partes = [];
  if (m.bloqueado) partes.push(`<p class="vacio-chico">Fincaraíz bloqueó la lectura y Predio dejó de leerlo. <a href="${escapar(enlace())}">Ver en Predio</a></p>`);
  if (m.sinRango) partes.push(`<p class="vacio-chico">Pon tu rango de compra en <a href="${escapar(enlace())}">Predio</a> para ver buenas ofertas.</p>`);
  partes.push(`<div class="lineas">
    <div><span>Buenas ofertas de compra</span><b>${m.compra}</b></div>
    <div><span>Buenos arriendos</span><b>${m.arriendo}</b></div>
    <div><span>Guardados</span><b>${m.guardados}</b></div></div>`);
  if (m.top.length) {
    partes.push(`<ul class="filas">${m.top.map((x) => `<li><span class="fila-texto"><a class="fila-titulo" href="${escapar(enlace(`#i=${encodeURIComponent(x.id)}`))}">${escapar(x.barrio || "Apartamento")} · ${escapar(millones(x.precio))}</a><span class="fila-meta">${x.m2} m²${x.hab != null ? ` · ${x.hab} hab` : ""} · ${escapar(pct(x.d))} bajo sus parecidos</span></span></li>`).join("")}</ul>`);
  }
  partes.push(`<p class="nota-pie">${m.leidoEn ? `Leído ${escapar(hace(m.leidoEn))} · ` : ""}${m.activos.toLocaleString("es-CO")} avisos en tus zonas · <a href="${escapar(enlace())}">Abrir Predio</a> · <a href="${escapar(enlace("#mercado"))}">Mercado</a></p>`);
  return partes.join("");
}

export function mini(m) {
  return {
    cifra: String(m.compra),
    unidad: m.compra === 1 ? "buena oferta" : "buenas ofertas",
    detalle: m.bloqueado ? "Fincaraíz bloqueó la lectura" : m.guardados ? `${m.guardados} ${m.guardados === 1 ? "guardado" : "guardados"}` : "de apartamentos",
  };
}

export function agenda() {
  return [];
}

export function recordatorios(m) {
  const r = [];
  if (m.bloqueado) r.push({ nivel: "aviso", app: "predio", orden: 5, texto: "Predio dejó de leer Fincaraíz porque el sitio bloqueó la lectura" });
  if (m.sinVer) r.push({ nivel: "info", app: "predio", orden: 6, texto: `Predio encontró ${m.sinVer === 1 ? "una buena oferta" : `${m.sinVer} buenas ofertas`} de apartamento que aún no miras` });
  return r;
}
