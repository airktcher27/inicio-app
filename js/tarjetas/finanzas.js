// Tarjeta de Finanzas: neto, gastos del mes y presupuesto, tarjetas de crédito, deudas y metas de ahorro.
// Usa los mismos cálculos de la app (…/finanzas-app/ledger.js e invest.js).
import { urlApp, preferenciaDeApp } from "../fuentes.js";
import { escapar, dinero, sumarDias, fechaRelativa, diferenciaDias, deISO } from "../nucleo.js";

export async function resumir(lectura, { hoy }) {
  const base = urlApp("finanzas");
  const [L, I] = await Promise.all([import(base + "ledger.js"), import(base + "invest.js")]);
  const all = lectura.registros;
  const live = L.live;
  const accounts = live(all, "cuentas").sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  const accById = new Map(accounts.map((a) => [a.id, a]));
  const realMovs = live(all, "movs");
  const movs = [...realMovs, ...L.interestMovs(realMovs, accById, hoy)];
  const debts = live(all, "deudas");
  const debtIds = new Set(debts.map((x) => x.id));
  const abonos = live(all, "abonos").filter((a) => debtIds.has(a.debtId));
  const ops = live(all, "inv");
  const prices = new Map(live(all, "precios").map((r) => [r.symbol, r]));
  const flows = [...L.debtFlows(debts, abonos), ...I.invFlows(ops)];
  const inv = I.valuePositions(I.computePositions(ops), prices, { fxNow: prices.get("USDCOP")?.price || 0, today: hoy });
  const balances = L.accountBalances(accounts, movs, flows);
  const debtTot = L.debtTotals(debts, abonos);
  const net = L.netSummary(accounts, balances, debtTot, inv.totals);
  const mes = hoy.slice(0, 7);
  const totales = L.monthTotals(movs, accById, mes);
  const vista = preferenciaDeApp("finanzas.view") || {};
  const monedas = Object.keys(net).filter((c) => !(vista.hiddenCurrencies || []).includes(c));

  // Presupuesto del mes (en pesos): lo gastado en las categorías con presupuesto.
  const cats = new Map(live(all, "categorias").map((c) => [c.id, c]));
  const presupuestos = live(all, "presupuestos").filter((b) => b.currency === "COP" && b.amount > 0);
  let presupuesto = null;
  if (presupuestos.length) {
    const gastado = L.categoryTotals(movs, accById, mes, "COP", "gasto");
    let total = 0, usado = 0;
    const categorias = [];
    for (const b of presupuestos) {
      const g = gastado.get(b.categoryId) || 0;
      total += b.amount;
      usado += g;
      const st = L.budgetState(g, b.amount);
      if (st && st.state !== "ok") categorias.push({ nombre: cats.get(b.categoryId)?.name || "Categoría", ...st, gastado: g, presupuesto: b.amount });
    }
    categorias.sort((a, b) => b.pct - a.pct);
    presupuesto = { total, usado, pct: total > 0 ? usado / total : 0, categorias };
  }

  // Tarjetas de crédito: próximo pago y corte.
  const tarjetas = [];
  for (const a of accounts) {
    if (a.type !== "credito" || a.archived) continue;
    const c = L.cardCycle(a, movs, flows, hoy);
    if (c) tarjetas.push({ nombre: a.name, moneda: a.currency, pago: c.due, corte: c.cutPassed ? c.nextCut : c.cut, aPagar: c.toPay, estimado: c.estimate });
  }
  tarjetas.sort((a, b) => a.pago.localeCompare(b.pago));

  // Deudas con fecha que vencen pronto o ya vencieron.
  const deudas = debts.filter((x) => !L.debtIsDone(x, abonos) && x.dueDate && x.dueDate <= sumarDias(hoy, 7))
    .map((x) => ({ persona: x.person, dir: x.dir, moneda: x.currency, resta: L.debtRemaining(x, abonos), vence: x.dueDate }))
    .sort((a, b) => a.vence.localeCompare(b.vence));

  // Metas de ahorro (cajita): aporte del mes contra la meta.
  const metas = live(all, "metas").filter((g) => accById.has(g.accountId) && !accById.get(g.accountId).archived).map((g) => {
    const acc = accById.get(g.accountId);
    const { monthly } = L.goalTargets(g);
    const m = L.savingsMonth(acc.id, movs, mes);
    return { nombre: (g.name && g.name.trim()) || acc.name, moneda: acc.currency, meta: monthly, aporte: m.aportes, saldo: balances.get(acc.id) || 0 };
  });

  // Para las acciones rápidas y el buscador.
  const cuentas = accounts.filter((a) => !a.archived).map((a) => ({ id: a.id, nombre: a.name, moneda: a.currency, tipo: a.type }));
  const categorias = live(all, "categorias").filter((c) => !c.archived).sort((a, b) => (a.order ?? 999) - (b.order ?? 999) || a.name.localeCompare(b.name, "es"))
    .map((c) => ({ id: c.id, nombre: c.name, tipo: c.kind }));
  const TIPOS = { gasto: "Gasto", ingreso: "Ingreso", transferencia: "Transferencia" };
  const buscables = [
    ...realMovs.map((m) => {
      const a = accById.get(m.accountId);
      const cat = cats.get(m.categoryId)?.name || "";
      return { titulo: m.note || cat || TIPOS[m.kind] || "Movimiento", texto: `${m.note || ""} ${cat} ${a?.name || ""}`, monto: m.amount, moneda: a?.currency || "COP",
        detalle: [TIPOS[m.kind] || "", fechaRelativa(m.date, hoy), a?.name || ""].filter(Boolean).join(" · "), fecha: m.date };
    }).sort((x, y) => y.fecha.localeCompare(x.fecha)),
    ...debts.map((x) => ({ titulo: `${x.dir === "debo" ? "Le debes a" : "Te debe"} ${x.person}`, texto: `${x.person} ${x.note || ""}`, monto: x.amount, moneda: x.currency,
      detalle: `Deuda · ${L.debtIsDone(x, abonos) ? "saldada" : "pendiente"}` })),
    ...accounts.map((a) => ({ titulo: a.name, texto: a.name, detalle: "Cuenta", monto: balances.get(a.id) || 0, moneda: a.currency })),
  ];
  // Ruta del egresado (pestaña Profesión de Finanzas 0.14.0): solo si puso su fecha de grado y no ocultó la pestaña.
  let ruta = null;
  if (!(vista.hiddenTabs || []).includes("pro")) {
    try {
      const P = await import(base + "vista-profesion.js");
      const r = P.siguientePaso(all, hoy);
      if (r.hayGrado && r.siguiente) ruta = { hechos: r.hechos, total: r.total, titulo: r.siguiente.titulo, fecha: r.siguiente.fecha, atrasado: r.siguiente.atrasado };
    } catch { /* Finanzas aún sin la pestaña Profesión */ }
  }
  return { hayCuentas: accounts.length > 0, ruta, net, monedas, totales, presupuesto, tarjetas, deudas, metas, deudaTotales: debtTot, hoy, cuentas, categorias, buscables };
}

const barra = (pct, estado = "") => `<div class="pista"><div class="relleno mv-llena ${estado}" style="width:${Math.min(1, Math.max(0, pct)) * 100}%"></div></div>`;

export function pintar(m) {
  if (!m.hayCuentas) return `<p class="vacio-chico">Aún no hay cuentas en Finanzas.</p>`;
  const partes = [];
  for (const cur of m.monedas) {
    const n = m.net[cur];
    const t = m.totales[cur] || { ingresos: 0, gastos: 0 };
    partes.push(`<div class="cifra-grande"><span class="etiqueta">Neto${m.monedas.length > 1 ? ` · ${cur}` : ""}</span><span class="valor">${dinero(n.net, cur)}</span></div>
      <div class="lineas">
        <div><span>Disponible</span><b>${dinero(n.assets, cur)}</b></div>
        ${n.cards ? `<div><span>Tarjetas</span><b>${dinero(n.cards, cur)}</b></div>` : ""}
        ${n.inv ? `<div><span>Inversiones</span><b>${dinero(n.inv, cur)}</b></div>` : ""}
        ${n.toMe ? `<div><span>Te deben</span><b class="pos">${dinero(n.toMe, cur)}</b></div>` : ""}
        <div><span>Gastos del mes</span><b>${dinero(t.gastos, cur)}</b></div>
      </div>`);
  }
  if (m.presupuesto) {
    const p = m.presupuesto;
    const est = p.pct > 1 ? "mal" : p.pct >= 0.8 ? "cuidado" : "";
    partes.push(`<div class="subtitulo">Presupuesto del mes</div>
      <div class="medidor"><div class="medidor-texto"><span>${dinero(p.usado)} de ${dinero(p.total)}</span><span>${Math.round(p.pct * 100)} %</span></div>${barra(p.pct, est)}</div>
      ${p.categorias.slice(0, 3).map((c) => `<div class="linea-chica ${c.state === "over" ? "mal" : "cuidado"}">${c.state === "over" ? "Te pasaste en" : "Casi llegas al tope en"} <b>${escapar(c.nombre)}</b> (${Math.round(c.pct * 100)} %)</div>`).join("")}`);
  }
  if (m.tarjetas.length) {
    partes.push(`<div class="subtitulo">Tarjetas</div><ul class="filas">${m.tarjetas.map((t) => {
      const n = diferenciaDias(m.hoy, t.pago);
      return `<li class="fila-simple"><span class="fila-texto"><span class="fila-titulo">${escapar(t.nombre)}</span>
        <span class="fila-meta">Pago ${escapar(fechaRelativa(t.pago, m.hoy))} · corte ${escapar(fechaRelativa(t.corte, m.hoy))}</span></span>
        <span class="monto ${t.aPagar > 0 && n <= 3 ? "pronto" : ""}">${t.aPagar > 0 ? dinero(t.aPagar, t.moneda) + (t.estimado ? "*" : "") : "Al día"}</span></li>`;
    }).join("")}</ul>${m.tarjetas.some((t) => t.estimado && t.aPagar > 0) ? `<p class="nota-pie">* Estimado: aún no llega el corte.</p>` : ""}`);
  }
  if (m.deudas.length) {
    partes.push(`<div class="subtitulo">Deudas por vencer</div><ul class="filas">${m.deudas.map((x) => `<li class="fila-simple">
      <span class="fila-texto"><span class="fila-titulo">${x.dir === "debo" ? "Le debes a" : "Te debe"} ${escapar(x.persona)}</span>
      <span class="fila-meta ${x.vence < m.hoy ? "vencida" : ""}">${x.vence < m.hoy ? "Venció" : "Vence"} ${escapar(fechaRelativa(x.vence, m.hoy))}</span></span>
      <span class="monto ${x.dir === "debo" ? "neg" : "pos"}">${dinero(x.resta, x.moneda)}</span></li>`).join("")}</ul>`);
  }
  for (const g of m.metas) {
    const pct = g.meta > 0 ? Math.max(0, g.aporte) / g.meta : 0;
    partes.push(`<div class="subtitulo">${escapar(g.nombre)} · este mes</div>
      <div class="medidor"><div class="medidor-texto"><span>${dinero(Math.max(0, g.aporte), g.moneda)} de ${dinero(g.meta, g.moneda)}</span><span>${pct >= 1 ? "✓ Cumplida" : `${Math.round(pct * 100)} %`}</span></div>${barra(pct, pct >= 1 ? "bien" : "")}</div>`);
  }
  if (m.ruta) {
    const r = m.ruta;
    partes.push(`<div class="subtitulo">Ruta del egresado · ${r.hechos} de ${r.total}</div>
      <ul class="filas"><li class="fila-simple"><span class="fila-texto"><span class="fila-titulo">${escapar(r.titulo)}</span>
      ${r.fecha ? `<span class="fila-meta ${r.atrasado ? "vencida" : ""}">${r.atrasado ? "Era" : "Para"} ${escapar(fechaRelativa(r.fecha, m.hoy))}</span>` : ""}</span></li></ul>`);
  }
  return partes.join("");
}

export function agenda(m) {
  const items = [];
  for (const t of m.tarjetas) if (t.pago === m.hoy && t.aPagar > 0) items.push({ hora: null, titulo: `Pagar ${t.nombre}`, detalle: dinero(t.aPagar, t.moneda), tipo: "pago", app: "finanzas", color: "var(--cuidado)" });
  for (const t of m.tarjetas) if (t.corte === m.hoy) items.push({ hora: null, titulo: `Corte de ${t.nombre}`, detalle: "", tipo: "pago", app: "finanzas", color: "var(--texto-3)" });
  for (const x of m.deudas) if (x.vence === m.hoy) items.push({ hora: null, titulo: x.dir === "debo" ? `Pagarle a ${x.persona}` : `${x.persona} te paga`, detalle: dinero(x.resta, x.moneda), tipo: "pago", app: "finanzas", color: "var(--cuidado)" });
  return items;
}

export function recordatorios(m) {
  const r = [];
  for (const t of m.tarjetas) {
    const n = diferenciaDias(m.hoy, t.pago);
    if (t.aPagar > 0 && n <= 5) r.push({ nivel: n <= 1 ? "alerta" : "aviso", app: "finanzas", orden: n, texto: `Pago de ${t.nombre} ${n === 0 ? "hoy" : fechaRelativa(t.pago, m.hoy)}: ${dinero(t.aPagar, t.moneda)}${t.estimado ? " (estimado)" : ""}` });
    const nc = diferenciaDias(m.hoy, t.corte);
    if (nc >= 0 && nc <= 2) r.push({ nivel: "info", app: "finanzas", orden: nc, texto: `Corte de ${t.nombre} ${fechaRelativa(t.corte, m.hoy)}` });
  }
  for (const x of m.deudas) {
    const n = diferenciaDias(m.hoy, x.vence);
    const quien = x.dir === "debo" ? `Le debes ${dinero(x.resta, x.moneda)} a ${x.persona}` : `${x.persona} te debe ${dinero(x.resta, x.moneda)}`;
    r.push({ nivel: n < 0 ? "alerta" : "aviso", app: "finanzas", orden: n, texto: `${quien}: ${n < 0 ? "venció" : "vence"} ${fechaRelativa(x.vence, m.hoy)}` });
  }
  if (m.presupuesto) for (const c of m.presupuesto.categorias.filter((c) => c.state === "over")) {
    r.push({ nivel: "aviso", app: "finanzas", texto: `Te pasaste del presupuesto de ${c.nombre} (${Math.round(c.pct * 100)} %)` });
  }
  if (m.ruta && m.ruta.fecha) {
    const n = diferenciaDias(m.hoy, m.ruta.fecha);
    if (n <= 7) r.push({ nivel: n < 0 ? "aviso" : "info", app: "finanzas", orden: n, texto: `Ruta del egresado: ${m.ruta.titulo} ${n < 0 ? "(era " : "("}${fechaRelativa(m.ruta.fecha, m.hoy)})` });
  }
  // Meta de ahorro: avisa en la última semana del mes si aún no se cumple.
  const d = deISO(m.hoy);
  const finMes = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  const quedan = finMes - d.getDate();
  if (quedan <= 6) for (const g of m.metas) {
    if (g.meta > 0 && g.aporte < g.meta) r.push({ nivel: "aviso", app: "finanzas", texto: `${g.nombre}: te faltan ${dinero(g.meta - Math.max(0, g.aporte), g.moneda)} para la meta del mes (quedan ${quedan + 1} días)` });
  }
  return r;
}

// Resumen corto para la tarjeta pequeña de Inicio.
export function mini(m) {
  if (!m.hayCuentas) return { cifra: "—", unidad: "", detalle: "Aún no hay cuentas" };
  const cur = m.monedas.includes("COP") ? "COP" : m.monedas[0];
  const t = m.tarjetas.find((x) => x.aPagar > 0);
  const detalle = t ? `Pago ${t.nombre} ${fechaRelativa(t.pago, m.hoy)}`
    : `Gastos del mes ${dinero((m.totales[cur] || {}).gastos || 0, cur)}`;
  return { cifra: dinero(m.net[cur]?.net || 0, cur), unidad: "neto", detalle, pct: m.presupuesto ? m.presupuesto.pct : null };
}
