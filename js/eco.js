// Eco: el buscador por significado que corre en el PC (127.0.0.1:47820).
// Si Eco está abierto en este equipo, el buscador de Inicio le pregunta y muestra «Por idea · Eco».
// Solo en el PC: en el celular no hay Eco local.
import { escapar } from "./nucleo.js";

const ECO = "http://127.0.0.1:47820";
const NOMBRES = { pdf: "Lectura", subrayado: "Subrayado", clase: "Clase", nota: "Nota", paideia: "Paideia" };
let apagadoHasta = 0; // tras un fallo no se insiste durante un minuto

export const ecoPosible = () => !/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);

async function pedir(ruta, opciones = {}, ms = 2500) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(ECO + ruta, { ...opciones, signal: ctl.signal, cache: "no-store" });
    if (!r.ok) throw new Error(`Eco respondió ${r.status}`);
    return await r.json();
  } finally {
    clearTimeout(t);
  }
}

export async function buscarEnEco(consulta, n = 6) {
  if (!ecoPosible() || Date.now() < apagadoHasta || consulta.trim().length < 3) return null;
  try {
    const j = await pedir(`/buscar?q=${encodeURIComponent(consulta)}&n=${n}`);
    return j.resultados || [];
  } catch {
    apagadoHasta = Date.now() + 60000;
    return null;
  }
}

export async function abrirEnEco(id) {
  const j = await pedir("/abrir", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: Number(id) }) }, 8000);
  return j.mensaje || (j.ok ? "Abierto" : "No se pudo abrir");
}

export function pintarEco(resultados) {
  if (!resultados?.length) return "";
  return `<div class="grupo-busqueda">
    <div class="subtitulo"><span class="app-icono mini" style="--c:var(--acento)">◎</span> Por idea · Eco <span class="contador">${resultados.length}</span></div>
    <ul class="filas">${resultados.map((r) => {
      const meta = [NOMBRES[r.fuente] || r.fuente, r.donde, r.grupo].filter(Boolean).join(" · ");
      const texto = r.texto.length > 160 ? r.texto.slice(0, 160) + "…" : r.texto;
      return `<li><a class="resultado" href="#" data-eco="${escapar(String(r.id))}">
        <span class="fila-texto"><span class="fila-titulo">${escapar(r.titulo)}</span><span class="fila-meta">${escapar(meta)}</span><span class="fila-meta">${escapar(texto)}</span></span></a></li>`;
    }).join("")}</ul></div>`;
}
