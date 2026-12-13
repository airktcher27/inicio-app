// «Tu PC»: el semáforo de tus equipos, que publica el programa Semáforo por ntfy (cifrado).
//
// - El código (semaforo1|tema|clave) se copia en Semáforo → Ajustes → Tarjeta «Tu PC» y se pega aquí una vez.
// - Mismo cifrado que Umbral, con otra sal: AES-256-GCM; llave = PBKDF2-SHA256(clave, «semaforo-v1», 100 000 vueltas);
//   texto = base64(nonce de 12 bytes + cifrado + etiqueta). Igual que semaforo/canal.py.
// - Cada equipo publica su estado cada 30 minutos y cuando algo cambia de color.

const CLAVE = "semaforo:codigo";
const SERVIDOR = "https://ntfy.sh";
const SAL = "semaforo-v1";
const VIEJO = 75 * 60e3; // sin noticias en 75 min: el equipo está apagado o sin internet
const enc = new TextEncoder();
const dec = new TextDecoder();

export function leerCodigo(texto) {
  const p = String(texto || "").trim().split("|");
  return p.length === 3 && p[0] === "semaforo1" && p[1] && p[2] ? { tema: p[1], clave: p[2] } : null;
}
export function codigo() {
  try { return leerCodigo(localStorage.getItem(CLAVE)); } catch { return null; }
}
export function guardarCodigo(texto) {
  if (!leerCodigo(texto)) return false;
  localStorage.setItem(CLAVE, String(texto).trim());
  cache = null;
  return true;
}
export function olvidarCodigo() {
  localStorage.removeItem(CLAVE);
  cache = null;
}

let cache = null;
async function llave(c) {
  if (cache && cache.clave === c.clave) return cache.key;
  const base = await crypto.subtle.importKey("raw", enc.encode(c.clave), "PBKDF2", false, ["deriveKey"]);
  const key = await crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: enc.encode(SAL), iterations: 100000, hash: "SHA-256" },
    base, { name: "AES-GCM", length: 256 }, false, ["decrypt"],
  );
  cache = { clave: c.clave, key };
  return key;
}
const deB64 = (t) => Uint8Array.from(atob(t), (ch) => ch.charCodeAt(0));
async function descifrar(texto, key) {
  try {
    const b = deB64(String(texto).trim());
    const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b.slice(0, 12) }, key, b.slice(12));
    return JSON.parse(dec.decode(pt));
  } catch { return null; }
}

/** El último estado de cada equipo (de las últimas 24 h). null si no hay código. */
export async function equipos(ahora = Date.now()) {
  const c = codigo();
  if (!c) return null;
  const key = await llave(c);
  const r = await fetch(`${SERVIDOR}/${encodeURIComponent(c.tema)}/json?poll=1&since=24h`, { cache: "no-store" });
  if (!r.ok) throw new Error(`ntfy respondió ${r.status}`);
  const porEquipo = new Map();
  for (const linea of (await r.text()).split("\n")) {
    if (!linea.trim()) continue;
    let ev;
    try { ev = JSON.parse(linea); } catch { continue; }
    if (ev.event !== "message") continue;
    const m = await descifrar(ev.message, key);
    if (!m || m.tipo !== "estado" || !m.de) continue;
    const previo = porEquipo.get(m.de);
    if (!previo || (m.t || 0) > (previo.t || 0)) porEquipo.set(m.de, m);
  }
  return [...porEquipo.values()]
    .map((m) => ({ ...m, viejo: ahora - (m.t || 0) > VIEJO }))
    .sort((a, b) => String(a.equipo).localeCompare(String(b.equipo)));
}

// ---------- ventana para pegar el código ----------
export function abrirEnlazar({ alListo = () => {} } = {}) {
  let dlg = document.getElementById("dialogo-pc");
  if (!dlg) {
    dlg = document.createElement("dialog");
    dlg.id = "dialogo-pc";
    dlg.className = "mv-dialogo";
    document.body.append(dlg);
    dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
  }
  const hay = !!codigo();
  dlg.innerHTML = `<form method="dialog"><div class="dialogo-cuerpo">
    <h2>Enlazar con el Semáforo</h2>
    <p class="sutil">En el PC: Semáforo → Ajustes → Tarjeta «Tu PC» en Inicio → Copiar. Pega aquí el código (empieza con <code>semaforo1|</code>). Se guarda solo en este dispositivo.</p>
    <label class="campo"><span>Código</span><input name="codigo" autocomplete="off" spellcheck="false" placeholder="semaforo1|semaforo-…|…"></label>
    <p class="error-form"></p></div>
    <div class="dialogo-pie">${hay ? `<button type="button" class="boton peligro izquierda" data-p="olvidar">Olvidar código</button>` : ""}
    <button type="button" class="boton" data-p="cancelar">Cancelar</button>
    <button type="submit" class="boton primario">Guardar</button></div></form>`;
  dlg.querySelector("form").addEventListener("submit", (e) => {
    e.preventDefault();
    if (guardarCodigo(e.target.codigo.value)) { dlg.close(); alListo(); }
    else dlg.querySelector(".error-form").textContent = "Ese código no parece del Semáforo.";
  });
  dlg.querySelector("[data-p=cancelar]").addEventListener("click", () => dlg.close());
  dlg.querySelector("[data-p=olvidar]")?.addEventListener("click", () => {
    if (confirm("¿Olvidar el código del Semáforo en este dispositivo?")) { olvidarCodigo(); dlg.close(); alListo(); }
  });
  if (!dlg.open) dlg.showModal();
}
