// Tarjeta de Gym: semana de entrenamientos, racha, comida de hoy y último peso.
import { urlApp } from "../fuentes.js";
import { escapar, aISO, sumarDias, inicioSemana, decimal, entero, diferenciaDias, deISO } from "../nucleo.js";

const LETRAS = ["L", "M", "X", "J", "V", "S", "D"];
const fechaDe = (iso) => aISO(new Date(iso));

export async function resumir(lectura, { hoy, ahora }) {
  const { desdeRegistros } = await import(urlApp("gym") + "js/registros.js");
  const d = desdeRegistros(lectura.registros);
  const a = d.ajustes || {};
  const meta = Number(a.metaSemanal) || 4;
  const nombreDia = new Map((d.dias || []).map((x) => [x.id, x.nombre]));
  const terminadas = (d.sesiones || []).filter((s) => s.fin && (s.fecha || s.inicio));
  const enCurso = (d.sesiones || []).find((s) => !s.fin && s.inicio) || null;
  const porFecha = new Map();
  for (const s of terminadas) {
    const f = s.fecha || fechaDe(s.inicio);
    if (!porFecha.has(f)) porFecha.set(f, []);
    porFecha.get(f).push(nombreDia.get(s.diaId) || s.nombre || "Entrenamiento");
  }
  const lunes = inicioSemana(hoy);
  const semana = LETRAS.map((letra, i) => {
    const f = sumarDias(lunes, i);
    return { letra, fecha: f, hecho: porFecha.has(f), hoy: f === hoy, futuro: f > hoy };
  });
  const enSemana = semana.filter((x) => x.hecho).length;

  // Racha: semanas seguidas cumpliendo la meta (la actual cuenta si ya se cumplió).
  let racha = enSemana >= meta ? 1 : 0;
  for (let w = 1; w < 104; w++) {
    const l = sumarDias(lunes, -7 * w);
    let n = 0;
    for (let i = 0; i < 7; i++) if (porFecha.has(sumarDias(l, i))) n++;
    if (n >= meta) racha++;
    else break;
  }

  const comidasHoy = (d.comidas || []).filter((c) => c.fecha === hoy);
  const kcal = comidasHoy.reduce((t, c) => t + (Number(c.kcal) || 0), 0);
  const proteina = comidasHoy.reduce((t, c) => t + (Number(c.proteina) || 0), 0);

  const pesos = (d.cuerpo || []).filter((m) => m.peso > 0 && m.fecha).sort((x, y) => x.fecha.localeCompare(y.fecha));
  const ultimo = pesos[pesos.length - 1] || null;
  let cambio = null;
  if (ultimo) {
    const antes = [...pesos].reverse().find((p) => diferenciaDias(p.fecha, ultimo.fecha) >= 25);
    if (antes) cambio = { kg: ultimo.peso - antes.peso, dias: diferenciaDias(antes.fecha, ultimo.fecha) };
  }

  const hoyEntreno = porFecha.get(hoy) || [];
  const quedanDias = 7 - ((deISO(hoy).getDay() + 6) % 7) - 1; // días después de hoy en la semana
  const alimentos = (d.alimentos || []).map((x) => ({ id: x.id, nombre: x.nombre, modo: x.modo, unidad: x.unidad, kcal: x.kcal, proteina: x.proteina, porcion: x.porcion }))
    .sort((x, y) => x.nombre.localeCompare(y.nombre, "es"));
  const plantillas = (d.plantillas || []).map((p) => ({ id: p.id, nombre: p.nombre, items: p.items || [] })).sort((x, y) => x.nombre.localeCompare(y.nombre, "es"));
  const buscables = [
    ...alimentos.map((x) => ({ titulo: x.nombre, texto: x.nombre, detalle: `Alimento · ${x.kcal} kcal y ${x.proteina} g de proteína por ${x.modo === "unidad" ? "unidad" : "100 g"}`, hash: "" })),
    ...plantillas.map((p) => ({ titulo: p.nombre, texto: p.nombre, detalle: "Comida guardada", hash: "" })),
    ...(d.dias || []).flatMap((dia) => (dia.ejercicios || []).map((e) => ({ titulo: e.nombre, texto: `${e.nombre} ${dia.nombre}`, detalle: `Ejercicio · ${dia.nombre}`, hash: "" }))),
  ];
  return {
    alimentos, plantillas, buscables, pesoHoy: (d.cuerpo || []).find((m) => m.fecha === hoy)?.id || null,
    hoy, ahora, meta, semana, enSemana, racha, enCurso: enCurso ? { nombre: nombreDia.get(enCurso.diaId) || "Entrenamiento", inicio: enCurso.inicio } : null,
    hoyEntreno, quedanDias,
    comida: { kcal, proteina, metaKcal: Number(a.metaKcal) || null, metaProteina: Number(a.metaProteina) || null, registros: comidasHoy.length },
    peso: ultimo ? { kg: ultimo.peso, fecha: ultimo.fecha, cambio } : null,
  };
}

const barra = (pct, estado = "") => `<div class="pista"><div class="relleno mv-llena ${estado}" style="width:${Math.min(1, Math.max(0, pct)) * 100}%"></div></div>`;

export function pintar(m) {
  const c = m.comida;
  return `
    ${m.enCurso ? `<div class="aviso-chico">Entrenamiento en curso: <b>${escapar(m.enCurso.nombre)}</b></div>` : ""}
    <div class="semana-gym">${m.semana.map((x) => `<div class="dia-gym ${x.hecho ? "hecho" : ""} ${x.hoy ? "es-hoy" : ""} ${x.futuro ? "futuro" : ""}" title="${x.fecha}">
      <span class="punto-gym">${x.hecho ? "✓" : ""}</span><span>${x.letra}</span></div>`).join("")}</div>
    <div class="lineas">
      <div><span>Esta semana</span><b>${m.enSemana} de ${m.meta}</b></div>
      <div><span>Racha</span><b>${m.racha} semana${m.racha === 1 ? "" : "s"}</b></div>
      ${m.hoyEntreno.length ? `<div><span>Hoy</span><b>${escapar(m.hoyEntreno.join(", "))} ✓</b></div>` : ""}
    </div>
    <div class="subtitulo">Comida de hoy</div>
    ${c.registros || c.metaKcal ? `
      <div class="medidor"><div class="medidor-texto"><span>${entero(c.kcal)}${c.metaKcal ? ` / ${entero(c.metaKcal)}` : ""} kcal</span>${c.metaKcal ? `<span>${Math.round((c.kcal / c.metaKcal) * 100)} %</span>` : ""}</div>${c.metaKcal ? barra(c.kcal / c.metaKcal, c.kcal > c.metaKcal * 1.05 ? "mal" : "") : ""}</div>
      <div class="medidor"><div class="medidor-texto"><span>${decimal(c.proteina, 0)}${c.metaProteina ? ` / ${entero(c.metaProteina)}` : ""} g de proteína</span>${c.metaProteina ? `<span>${Math.round((c.proteina / c.metaProteina) * 100)} %</span>` : ""}</div>${c.metaProteina ? barra(c.proteina / c.metaProteina, c.proteina >= c.metaProteina ? "bien" : "") : ""}</div>`
      : `<p class="vacio-chico">Nada anotado hoy.</p>`}
    ${m.peso ? `<div class="lineas"><div><span>Peso</span><b>${decimal(m.peso.kg, 1)} kg${m.peso.cambio ? ` <span class="sutil">(${m.peso.cambio.kg > 0 ? "+" : ""}${decimal(m.peso.cambio.kg, 1)} en ${m.peso.cambio.dias} días)</span>` : ""}</b></div></div>` : ""}`;
}

export function agenda(m) {
  if (m.enCurso) return [{ hora: new Date(m.enCurso.inicio).toTimeString().slice(0, 5), titulo: `Entrenando: ${m.enCurso.nombre}`, detalle: "en curso", tipo: "gym", app: "gym", color: "var(--bien)" }];
  return m.hoyEntreno.map((n) => ({ hora: null, titulo: `Entrenaste: ${n}`, detalle: "✓", tipo: "gym", app: "gym", color: "var(--bien)", hecho: true }));
}

export function recordatorios(m) {
  const r = [];
  const faltan = m.meta - m.enSemana;
  const posibles = m.quedanDias + (m.hoyEntreno.length ? 0 : 1);
  if (faltan > 0 && posibles <= faltan + 1) {
    r.push({ nivel: posibles < faltan ? "info" : "aviso", app: "gym", texto: posibles < faltan
      ? `Esta semana no alcanzas la meta de ${m.meta} entrenamientos (llevas ${m.enSemana})`
      : `Te falta${faltan === 1 ? "" : "n"} ${faltan} entrenamiento${faltan === 1 ? "" : "s"} y quedan ${posibles} día${posibles === 1 ? "" : "s"} de la semana` });
  }
  const hora = new Date(m.ahora).getHours();
  if (m.comida.metaKcal && m.comida.registros === 0 && hora >= 14) r.push({ nivel: "info", app: "gym", texto: "Hoy no has anotado comida" });
  if (m.peso && diferenciaDias(m.peso.fecha, m.hoy) >= 7) r.push({ nivel: "info", app: "gym", texto: `Tu último peso es de hace ${diferenciaDias(m.peso.fecha, m.hoy)} días` });
  return r;
}

// Resumen corto para la tarjeta pequeña de Inicio.
export function mini(m) {
  const c = m.comida;
  const detalle = `${m.enSemana} de ${m.meta} entrenos esta semana`;
  if (c.metaKcal) return { cifra: entero(c.kcal), unidad: `/ ${entero(c.metaKcal)} kcal`, detalle, pct: c.kcal / c.metaKcal };
  return { cifra: `${m.enSemana}/${m.meta}`, unidad: "entrenos", detalle: m.racha ? `Racha de ${m.racha} semana${m.racha === 1 ? "" : "s"}` : "Esta semana" };
}
