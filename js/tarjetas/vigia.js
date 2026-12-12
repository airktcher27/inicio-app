// Tarjeta «Mis apps»: lo que el revisor de Vigía encontró sobre tus apps (registro misapps/estado).
// Si una página no responde o una de sus GitHub Actions falla o se atrasa, sale aquí y en Recordatorios.
import { urlApp } from "../fuentes.js";
import { escapar, hace } from "../nucleo.js";

export const titulo = "Mis apps";
const FALLA = new Set(["failure", "timed_out", "startup_failure"]);
const POR_DEFECTO = ["inicio-app", "finanzas-app", "semestre-app", "gym-app", "biblioteca-app", "notas-app", "vigia-app", "viaje-app", "paideia-app", "periodico-app"];

export async function resumir(lectura, { ahora = Date.now() } = {}) {
  const vivos = lectura.registros.filter((r) => !r.deleted);
  const m = vivos.find((r) => r.col === "misapps" && r.id === "estado");
  const aj = vivos.find((r) => r.col === "ajustes" && r.id === "general") || {};
  if (aj.misAppsActivo === false) return { pausado: true };
  if (!m) return { sinDatos: true };
  const lista = Array.isArray(aj.misApps) && aj.misApps.length ? aj.misApps.filter((a) => a.activo !== false).map((a) => a.carpeta) : POR_DEFECTO;
  const apps = [];
  const problemas = [];
  for (const carpeta of lista) {
    const e = m.apps?.[carpeta];
    const nombre = e?.nombre || carpeta.replace(/-app$/, "").replace(/^./, (c) => c.toUpperCase());
    if (e) {
      const nivel = e.ok ? "bien" : e.fallos >= 2 ? "mal" : "duda";
      apps.push({ carpeta, nombre, nivel });
      if (nivel === "mal") problemas.push({ nivel: "alerta", texto: `${nombre} no responde${e.caidaDesde ? ` desde ${hace(e.caidaDesde, ahora)}` : ""}`, carpeta });
    }
    for (const w of m.acciones?.[carpeta]?.workflows || []) {
      if (FALLA.has(w.conclusion)) problemas.push({ nivel: "alerta", texto: `${nombre}: falló «${w.nombre}» (${hace(w.t, ahora)})`, url: w.url, carpeta });
      else if (w.atrasado) problemas.push({ nivel: "aviso", texto: `${nombre}: «${w.nombre}» no corre a su hora`, url: w.url, carpeta });
    }
  }
  return { apps, problemas, revisadaEn: m.revisadaEn || 0, enLinea: apps.filter((a) => a.nivel === "bien").length };
}

export function pintar(m) {
  if (m.pausado) return `<p class="vacio-chico">Mis apps está en pausa en Vigía.</p>`;
  if (m.sinDatos) return `<p class="vacio-chico">Vigía aún no revisa tus apps. Se hace solo en su próxima ronda (cada 5 minutos) si su revisor está activo.</p>`;
  const partes = [];
  partes.push(`<div class="lineas"><div><span>En línea</span><b>${m.enLinea} de ${m.apps.length}</b></div></div>`);
  partes.push(`<div class="apps-puntos">${m.apps.map((a) => `<span class="app-punto" data-nivel="${a.nivel}" title="${escapar(a.nombre)}"><span class="punto"></span>${escapar(a.nombre)}</span>`).join("")}</div>`);
  if (m.problemas.length) {
    partes.push(`<div class="subtitulo">Para revisar</div><ul class="filas">${m.problemas.map((p) => `<li class="fila-recordatorio" data-nivel="${p.nivel}">
      <span class="icono-nivel" aria-hidden="true">${p.nivel === "alerta" ? "!" : "•"}</span>
      <span class="fila-texto"><span class="fila-titulo">${escapar(p.texto)}</span>${p.url ? `<a class="fila-meta" href="${escapar(p.url)}" target="_blank" rel="noopener">Ver en GitHub</a>` : ""}</span></li>`).join("")}</ul>`);
  }
  if (m.revisadaEn) partes.push(`<p class="nota-pie">Revisado por Vigía ${escapar(hace(m.revisadaEn))}. <a href="${escapar(urlApp("vigia"))}#apps">Ver detalle</a></p>`);
  return partes.join("");
}

export const agenda = () => [];

export function recordatorios(m) {
  if (!m?.problemas) return [];
  return m.problemas.map((p) => ({ nivel: p.nivel, app: "vigia", orden: 1, texto: p.texto }));
}
