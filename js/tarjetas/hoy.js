// Tarjeta de Hoy: lo que elegiste para hoy, si ya lo registraste y lo que hiciste. Usa los archivos de la app
// (…/hoy-app/js/registros.js, modelo.js y nucleo.js) sin escribir nada en ella.
import { urlApp } from "../fuentes.js";
import { escapar } from "../nucleo.js";

export const titulo = "Tu foco de hoy";

export async function resumir(lectura, { ahora = Date.now() } = {}) {
  const base = urlApp("hoy") + "js/";
  const [{ desdeRegistros }, H, N] = await Promise.all([import(base + "registros.js"), import(base + "modelo.js"), import(base + "nucleo.js")]);
  const datos = H.normalizarDatos(desdeRegistros(lectura.registros.filter((r) => !r.deleted)));
  const hoy = N.fechaDe(ahora), manana = N.sumarDias(hoy, 1);
  const dia = H.diaDe(datos, hoy);
  const nombre = (id) => H.frenteDe(datos, id).nombre;
  const regs = H.registrosDe(datos, hoy);
  const minAhora = N.minutosDe(ahora);
  const pregunta = N.aMin(datos.ajustes.horaPregunta || "20:00");
  return {
    eligio: H.eligio(dia),
    foco: dia.foco ? { frente: nombre(dia.foco.frente), texto: dia.foco.texto || "", inicio: dia.foco.inicio || null, hora: dia.foco.inicio ? (dia.foco.fin ? N.rangoBonito(dia.foco.inicio, dia.foco.fin) : N.horaBonita(dia.foco.inicio)) : "", hecho: H.focoHecho(datos, hoy) } : null,
    tambien: (dia.tambien || []).map((t) => ({ frente: nombre(t.frente), texto: t.texto, hecho: !!t.hecho || regs.some((r) => r.de === t.id) })),
    registros: regs.map((r) => ({ hora: r.hora, frente: nombre(r.frente), texto: r.texto })),
    hoyNo: !!dia.hoyNo,
    mananaElegida: H.eligio(H.diaDe(datos, manana)),
    tocaElegirManana: minAhora >= pregunta && !H.eligio(H.diaDe(datos, manana)),
  };
}

const enlace = (hash) => escapar(urlApp("hoy") + hash);

export function pintar(m) {
  const foco = m.foco
    ? `<li class="fila-simple"><a class="fila-texto" href="${enlace(m.foco.hecho ? "#hoy" : "#registrar")}">
        <span class="fila-titulo">${m.foco.hecho ? "✓ " : ""}${escapar(m.foco.frente)}${m.foco.texto ? `: ${escapar(m.foco.texto)}` : ""}</span>
        <span class="fila-meta">Tu foco${m.foco.hora ? ` · ${escapar(m.foco.hora)}` : ""}${m.foco.hecho ? "" : " · toca para registrar"}</span></a></li>`
    : "";
  return `${m.eligio ? `<ul class="filas">${foco}${m.tambien.map((t) => `<li class="fila-simple"><span class="fila-texto"><span class="fila-titulo">${t.hecho ? "✓ " : ""}${escapar(t.frente)}${t.texto ? `: ${escapar(t.texto)}` : ""}</span><span class="fila-meta">Si alcanza</span></span></li>`).join("")}</ul>`
      : `<p class="vacio-chico">${m.hoyNo ? "Hoy dijiste «hoy no»." : `Todavía no eliges qué hacer hoy. <a href="${enlace("#elegir-hoy")}">Elegir</a>`}</p>`}
    <div class="lineas">
      <div><span>Registraste hoy</span><b>${m.registros.length || "nada todavía"}</b></div>
      ${m.tocaElegirManana ? `<div><span>Mañana</span><b><a href="${enlace("#elegir")}">Elige qué harás</a></b></div>` : m.mananaElegida ? `<div><span>Mañana</span><b>Ya elegiste ✓</b></div>` : ""}
    </div>`;
}

export function agenda(m) {
  if (!m.foco) return [];
  return [{ hora: m.foco.inicio || null, titulo: `Foco: ${m.foco.frente}${m.foco.texto ? ` · ${m.foco.texto}` : ""}`, detalle: m.foco.hecho ? "✓" : "Hoy", tipo: "hoy", app: "hoy", color: "var(--acento)", hecho: m.foco.hecho }];
}

export function recordatorios(m) {
  const r = [];
  if (!m.eligio && !m.hoyNo) r.push({ nivel: "info", app: "hoy", texto: "Hoy: todavía no eliges qué hacer hoy" });
  if (m.tocaElegirManana) r.push({ nivel: "info", app: "hoy", texto: "Hoy: elige qué harás mañana" });
  return r;
}

export function mini(m) {
  return { cifra: m.foco ? (m.foco.hecho ? "✓" : "…") : "—", unidad: "", detalle: m.foco ? `${m.foco.frente}${m.foco.hecho ? " hecho" : ""}` : "Sin elegir" };
}
