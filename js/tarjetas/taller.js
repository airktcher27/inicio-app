// Tarjeta de Taller: lo que te toca entre tus proyectos, tus 3 activos y cómo está el EliteDesk.
// Lee taller-datos (lo escribe el revisor nocturno y el ayudante del EliteDesk). Se abre en taller.html.
import { urlApp } from "../fuentes.js";
import { escapar } from "../nucleo.js";
import { desdeRegistros, resumen } from "../taller-modelo.js";

export async function resumir(lectura, { ahora = Date.now() } = {}) {
  return resumen(desdeRegistros(lectura.registros), ahora);
}

export function pintar(m) {
  if (!m.hayDatos) return `<p class="vacio-chico">Todavía no hay revisión. Corre el revisor una vez en el repo taller y <a href="${escapar(urlApp("taller"))}">abre Taller</a>.</p>`;
  const sv = m.servidor;
  return `<div class="lineas">
      <div><span>Te toca</span><b>${m.abiertos ? `${m.abiertos} pendiente${m.abiertos > 1 ? "s" : ""}${m.rapidos ? ` <span class="sutil">· ${m.rapidos} de un minuto</span>` : ""}` : "Nada"}</b></div>
      <div><span>EliteDesk</span><b>${escapar(sv.texto)}</b></div>
      ${m.fallan.length ? `<div><span>Con fallas</span><b>${escapar(m.fallan.join(", "))}</b></div>` : ""}
    </div>
    ${m.activos.length ? `<div class="subtitulo">Tus activos</div><ul class="filas">${m.activos.map((p) => `<li class="fila-simple"><a class="fila-texto" href="${escapar(urlApp("taller"))}">
      <span class="fila-titulo">${escapar(p.n)}</span><span class="fila-meta">${escapar(p.meta || "")}${p.pendientes ? ` · ${p.pendientes} pendiente${p.pendientes > 1 ? "s" : ""}` : ""}</span></a></li>`).join("")}</ul>` : ""}`;
}

export const agenda = () => [];

export function recordatorios(m) {
  if (!m?.hayDatos) return [];
  const r = [];
  if (m.servidor.luz === "ro" || m.servidor.luz === "am") r.push({ nivel: "aviso", app: "taller", texto: `EliteDesk: ${m.servidor.texto.toLowerCase()}` });
  if (m.fallan.length) r.push({ nivel: "info", app: "taller", texto: `Falla una Action en ${m.fallan.join(", ")}` });
  return r;
}

export function mini(m) {
  if (!m.hayDatos) return { cifra: "—", unidad: "", detalle: "Sin revisión todavía" };
  return { cifra: String(m.abiertos), unidad: "pendientes", detalle: m.servidor.texto };
}
