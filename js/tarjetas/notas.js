// Tarjeta de Notas: recordatorios pendientes y las notas que tocaste hace poco.
// Usa el formato de la propia app (…/notas-app/js/registros.js y nucleo.js).
import { urlApp } from "../fuentes.js";
import { escapar, hace, fechaRelativa, horaBonita, sumarDias } from "../nucleo.js";

export async function resumir(lectura, { hoy }) {
  const base = urlApp("notas") + "js/";
  const [{ desdeRegistros }, nucleo] = await Promise.all([import(base + "registros.js"), import(base + "nucleo.js")]);
  const d = desdeRegistros(lectura.registros);
  nucleo.estado.datos = { cuadernos: d.cuadernos || [], notas: d.notas || [] };
  const vivas = nucleo.estado.datos.notas.filter((n) => !n.papelera);
  const cuaderno = (n) => {
    const c = nucleo.buscarCuaderno(n.cuadernoId);
    return { nombre: c?.nombre || "", color: c?.color || "var(--texto-3)", ruta: nucleo.ruta(n.cuadernoId).join(" › ") };
  };
  const esPizarra = (n) => n.tipo === "pizarra";
  const cuerpo = (n) => (nucleo.cuerpoDe ? nucleo.cuerpoDe(n) : esPizarra(n) ? n.texto || "" : nucleo.textoPlano(n.md));
  const resumen = (n) => ({ id: n.id, titulo: nucleo.tituloDe(n), editada: n.editada, pizarra: esPizarra(n) ? n.modo || "tablero" : null, ...cuaderno(n) });
  const miniaturas = lectura.extra?.miniaturas || {};
  const pizarras = vivas.filter(esPizarra);
  const pendientes = vivas.filter((n) => n.recordatorio && !n.recordatorio.hecho)
    .map((n) => ({ ...resumen(n), fecha: n.recordatorio.fecha, hora: n.recordatorio.hora || null }))
    .sort((a, b) => (a.fecha + (a.hora || "99")).localeCompare(b.fecha + (b.hora || "99")));
  return {
    hoy,
    total: vivas.length,
    vencidos: pendientes.filter((r) => r.fecha < hoy),
    deHoy: pendientes.filter((r) => r.fecha === hoy),
    proximos: pendientes.filter((r) => r.fecha > hoy && r.fecha <= sumarDias(hoy, 7)),
    hechosHoy: vivas.filter((n) => n.recordatorio?.hecho && n.recordatorio.fecha === hoy)
      .map((n) => ({ ...resumen(n), fecha: n.recordatorio.fecha, hora: n.recordatorio.hora || null })),
    recientes: [...vivas].sort((a, b) => b.editada - a.editada).slice(0, 4).map(resumen),
    totalPizarras: pizarras.length,
    pizarras: [...pizarras].sort((a, b) => b.editada - a.editada).slice(0, 4)
      .map((n) => ({ ...resumen(n), miniatura: miniaturas[n.id] || null })),
    buscables: vivas.map((n) => ({
      titulo: nucleo.tituloDe(n),
      texto: `${nucleo.tituloDe(n)} ${cuerpo(n)} ${(n.etiquetas || []).join(" ")} ${cuaderno(n).ruta}`,
      detalle: [esPizarra(n) ? "Pizarra" : "", cuaderno(n).ruta, ...(n.etiquetas || []).map((e) => `#${e}`)].filter(Boolean).join(" · "),
      hash: `#nota=${n.id}`,
    })),
  };
}

const MARCA = { mano: "Pizarra a mano", tablero: "Tablero" };
const miniaturaSegura = (u) => (typeof u === "string" && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(u) ? u : "");

const enlace = (id) => `${urlApp("notas")}#nota=${encodeURIComponent(id)}`;

export function pintar(m) {
  const partes = [];
  const avisos = [...m.vencidos, ...m.deHoy, ...m.proximos].slice(0, 5);
  if (avisos.length) {
    partes.push(`<div class="subtitulo">Recordatorios</div><ul class="filas">${avisos.map((r) => `<li class="fila-simple">
      <a class="fila-texto" href="${escapar(enlace(r.id))}"><span class="fila-titulo">${escapar(r.titulo)}</span>
      <span class="fila-meta"><b style="color:${r.fecha < m.hoy ? "var(--riesgo)" : "inherit"}">${escapar(fechaRelativa(r.fecha, m.hoy))}${r.hora ? ` ${escapar(horaBonita(r.hora))}` : ""}</b> · ${escapar(r.nombre)}</span></a></li>`).join("")}</ul>`);
  }
  if (m.pizarras?.length) {
    partes.push(`<div class="subtitulo">Pizarras</div><ul class="pizarras-inicio">${m.pizarras.map((n) => {
      const img = miniaturaSegura(n.miniatura);
      return `<li><a href="${escapar(enlace(n.id))}" title="${escapar(n.titulo)}">
        <span class="pizarra-inicio-imagen${img ? "" : " sin-imagen"}">${img ? `<img src="${img}" alt="" loading="lazy">` : escapar(MARCA[n.pizarra] || "Pizarra")}</span>
        <span class="pizarra-inicio-titulo">${escapar(n.titulo)}</span>
        <span class="fila-meta">${escapar(MARCA[n.pizarra] || "Pizarra")} · ${escapar(hace(n.editada))}</span></a></li>`;
    }).join("")}</ul>`);
  }
  partes.push(`<div class="subtitulo">Recientes</div>`);
  partes.push(m.recientes.length
    ? `<ul class="filas">${m.recientes.map((n) => `<li class="fila-simple"><a class="fila-texto" href="${escapar(enlace(n.id))}">
        <span class="fila-titulo">${escapar(n.titulo)}</span><span class="fila-meta">${n.pizarra ? `${escapar(MARCA[n.pizarra] || "Pizarra")} · ` : ""}${escapar(n.ruta)} · ${escapar(hace(n.editada))}</span></a></li>`).join("")}</ul>`
    : `<p class="vacio-chico">Aún no hay notas.</p>`);
  partes.push(`<div class="lineas"><div><span>Notas</span><b>${m.total}</b></div>${m.totalPizarras ? `<div><span>Pizarras</span><b>${m.totalPizarras}</b></div>` : ""}</div>`);
  return partes.join("");
}

// Los recordatorios de hoy van en "Hoy".
export function agenda(m) {
  const item = (r, hecho) => ({ tipo: "nota", hora: r.hora, titulo: r.titulo, detalle: `Nota · ${r.nombre}`, color: r.color, hecho });
  return [...m.deHoy.map((r) => item(r, false)), ...(m.hechosHoy || []).map((r) => item(r, true))];
}

export function recordatorios(m) {
  return m.vencidos.map((r) => ({ nivel: "aviso", app: "notas", orden: 1, texto: `Pendiente desde ${fechaRelativa(r.fecha, m.hoy)}: ${r.titulo}` }));
}

export function mini(m) {
  const siguiente = m.deHoy[0] || m.proximos[0];
  const n = m.vencidos.length + m.deHoy.length;
  return { cifra: String(m.total), unidad: "notas", detalle: n ? `${n} recordatorio${n === 1 ? "" : "s"} para hoy` : siguiente ? `${siguiente.titulo} · ${fechaRelativa(siguiente.fecha, m.hoy)}` : "" };
}
