// Buscador global: tareas y materias, movimientos y deudas, alimentos y ejercicios, libros, y tus accesos y cuentas regresivas.
// Busca en lo que Inicio ya leyó de cada app (no hace consultas nuevas).
import { APPS, urlApp } from "./fuentes.js";
import { escapar, dinero } from "./nucleo.js";

const plano = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const digitos = (t) => String(t || "").replace(/\D/g, "");

export function buscar(consulta, { lecturas, datos }) {
  const q = plano(consulta).trim();
  if (q.length < 2) return [];
  const palabras = q.split(/\s+/);
  const qNum = digitos(consulta);
  const esMonto = qNum.length >= 3 && /^[\s$.,\d]+$/.test(consulta);
  const coincide = (x) => {
    if (esMonto && x.monto != null) {
      const d = x.moneda === "USD" ? 2 : 0;
      const entero = String(Math.round(Math.abs(x.monto) / 10 ** d));
      if (entero.startsWith(qNum)) return true;
    }
    const t = plano(x.texto || x.titulo);
    return palabras.every((p) => t.includes(p));
  };
  const grupos = [];
  for (const id of Object.keys(APPS)) {
    const b = lecturas[id]?.modelo?.buscables || [];
    const encontrados = b.filter(coincide);
    // Primero lo pendiente y lo que empieza por la búsqueda.
    encontrados.sort((a, c) => (a.hecha === true) - (c.hecha === true) || plano(c.titulo).startsWith(q) - plano(a.titulo).startsWith(q));
    if (encontrados.length) grupos.push({ id, nombre: APPS[id].nombre, color: APPS[id].color, icono: APPS[id].icono, total: encontrados.length, items: encontrados.slice(0, 6) });
  }
  const propios = [
    ...(datos.accesos || []).map((a) => ({ titulo: a.nombre, texto: `${a.nombre} ${a.url}`, detalle: "Acceso directo", url: a.url, externo: /^https?:/i.test(a.url) })),
    ...(datos.cuentas || []).map((c) => ({ titulo: c.nombre, texto: c.nombre, detalle: `Cuenta regresiva · ${c.fecha}`, cuenta: c.id })),
  ].filter(coincide);
  if (propios.length) grupos.push({ id: "inicio", nombre: "Inicio", color: "var(--acento)", icono: "⌂", total: propios.length, items: propios.slice(0, 6) });
  return grupos;
}

export function pintarResultados(grupos, consulta) {
  if (!grupos.length) return `<p class="vacio-chico">Nada con “${escapar(consulta)}”.</p>`;
  return grupos.map((g) => `<div class="grupo-busqueda">
    <div class="subtitulo"><span class="app-icono mini" style="--c:${g.color}">${escapar(g.icono)}</span> ${escapar(g.nombre)} <span class="contador">${g.total}</span></div>
    <ul class="filas">${g.items.map((x) => {
      // Cada app puede dar el enlace exacto (p. ej. una sección de Tesis o una ficha de Instrumentos).
      const href = x.url || (g.id === "inicio" ? "#" : urlApp(g.id) + (x.hash || ""));
      const attrs = x.cuenta ? `href="#" data-cuenta="${escapar(x.cuenta)}"` : `href="${escapar(href)}"${x.externo ? ' target="_blank" rel="noopener"' : ""}`;
      return `<li><a class="resultado ${x.hecha ? "hecho" : ""}" ${attrs}>
        <span class="fila-texto"><span class="fila-titulo">${escapar(x.titulo)}</span><span class="fila-meta">${escapar(x.detalle || "")}</span></span>
        ${x.monto != null ? `<span class="monto">${dinero(x.monto, x.moneda)}</span>` : ""}</a></li>`;
    }).join("")}</ul>${g.total > g.items.length ? `<p class="mas">y ${g.total - g.items.length} más en ${escapar(g.nombre)}</p>` : ""}</div>`).join("");
}
