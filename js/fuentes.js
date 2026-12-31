// Lee los datos de tus otras apps SIN escribir nada en ellas.
//
// Todas viven en airktcher27.github.io, así que comparten "origen" con Inicio: desde aquí se puede abrir
// la base local (IndexedDB) de cada app y su configuración de GitHub. Con la clave que esa app ya guardó
// en este dispositivo se baja y descifra la versión más reciente de su repo de datos, sin pedir contraseñas.
// Nunca se modifica la base local de otra app ni su repo: lo bajado se mezcla solo en memoria.
import { createGithub } from "./comun/github.js";
import { decryptJson } from "./comun/crypto.js";
import { mergeRecords } from "./comun/merge.js";

export const APPS = {
  semestre: { nombre: "Semestre", carpeta: "semestre-app", db: "semestre", cfg: "semestre:sync", icono: "✓", color: "#dc4c3e" },
  finanzas: { nombre: "Finanzas", carpeta: "finanzas-app", db: "finanzas", cfg: "finanzas.cfg", icono: "$", color: "#0f766e" },
  gym: { nombre: "Gym", carpeta: "gym-app", db: "gym", cfg: "gym:sync", icono: "◆", color: "#1f9a6f" },
  biblioteca: { nombre: "Biblioteca", carpeta: "biblioteca-app", db: "biblioteca", cfg: "biblioteca:sync", icono: "▤", color: "#7F77DD" },
  tesis: { nombre: "Tesis", carpeta: "tesis-app", db: "tesis", cfg: "tesis:sync", icono: "§", color: "#8a5a44" },
  notas: { nombre: "Notas", carpeta: "notas-app", db: "notas", cfg: "notas:sync", icono: "✎", color: "#d9a21b" },
  pulso: { nombre: "Pulso", carpeta: "pulso-app", db: "pulso", cfg: "pulso:sync", icono: "∿", color: "#33452f" },
  viaje: { nombre: "Viaje", carpeta: "viaje-app", db: "viaje", cfg: "viaje:sync", icono: "✈", color: "#2b7fc4" },
  alacena: { nombre: "Alacena", carpeta: "alacena-app", db: "alacena", cfg: "alacena:sync", icono: "♨", color: "#c8742b" },
  vigia: { nombre: "Vigía", carpeta: "vigia-app", db: "vigia", cfg: "vigia:sync", icono: "◉", color: "#5b6fb8" },
  dictamen: { nombre: "Dictamen", carpeta: "dictamen-app", db: "dictamen", cfg: "dictamen:sync", icono: "⚖", color: "#33452f" },
  instrumentos: { nombre: "Instrumentos", carpeta: "instrumentos-app", db: "instrumentos", cfg: "instrumentos:sync", icono: "Ψ", color: "#4a6fa5" },
  saber: { nombre: "Saber", carpeta: "saber-app", db: "saber", cfg: "saber:sync", icono: "◇", color: "#33452f" },
  rumbo: { nombre: "Rumbo", carpeta: "rumbo-app", db: "rumbo", cfg: "rumbo:sync", icono: "➶", color: "#33452f" },
  paideia: { nombre: "Paideia", carpeta: "paideia-app", db: "paideia", cfg: "paideia:sync", icono: "Π", color: "#33452f" },
  predio: { nombre: "Predio", carpeta: "predio-app", db: "predio", cfg: "predio:sync", icono: "⌂", color: "#33452f" },
  vineta: { nombre: "Viñeta", carpeta: "vineta-app", db: "vineta", cfg: "vineta:sync", icono: "▦", color: "#e8604c" },
  hoy: { nombre: "Hoy", carpeta: "hoy-app", db: "hoy", cfg: "hoy:sync", icono: "◐", color: "#b48a3c" },
  // Taller vive dentro de Inicio (taller.html) con su propia base y su repo taller-datos.
  taller: { nombre: "Taller", carpeta: "inicio-app", pagina: "taller.html", db: "taller", cfg: "taller:sync", icono: "⚒", color: "#7c6695" },
};

// Dirección de cada app, al lado de Inicio: …/inicio-app/ → …/semestre-app/
export const urlApp = (id) => new URL(`../${APPS[id].carpeta}/${APPS[id].pagina || ""}`, location.href).href;

function leerConfig(id) {
  try {
    const c = JSON.parse(localStorage.getItem(APPS[id].cfg));
    return c && c.owner && c.repo && c.token ? c : null;
  } catch {
    return null;
  }
}

async function nombresDeBases() {
  if (!indexedDB.databases) return null;
  try { return new Set((await indexedDB.databases()).map((d) => d.name)); } catch { return null; }
}

// Abre la base SIN crearla: si no existe, se aborta la creación y devuelve null.
function abrirSiExiste(nombre) {
  return new Promise((resolve, reject) => {
    let nueva = false;
    const req = indexedDB.open(nombre);
    req.onupgradeneeded = (e) => {
      if (e.oldVersion === 0) {
        nueva = true;
        req.transaction.abort();
      }
    };
    req.onsuccess = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("records") || !db.objectStoreNames.contains("meta")) { db.close(); resolve(null); return; }
      resolve(db);
    };
    req.onerror = (e) => {
      if (nueva) { e.preventDefault(); resolve(null); } else reject(req.error);
    };
    req.onblocked = () => resolve(null);
  });
}

const pedir = (req) => new Promise((res, rej) => { req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error); });

async function leerLocal(id, clavesMeta) {
  const nombres = await nombresDeBases();
  if (nombres && !nombres.has(APPS[id].db)) return null;
  const db = await abrirSiExiste(APPS[id].db);
  if (!db) return null;
  try {
    const t = db.transaction(["records", "meta"], "readonly");
    const filas = await pedir(t.objectStore("records").getAll());
    const meta = {};
    for (const k of clavesMeta) meta[k] = await pedir(t.objectStore("meta").get(k));
    return { registros: filas.map(({ k, ...r }) => r), meta };
  } finally {
    db.close();
  }
}

// Baja y descifra un archivo del repo de datos con la clave guardada por la app. Lanza errores con .code.
async function bajarCifrado(cfg, clave, path) {
  const gh = createGithub({ owner: cfg.owner, repo: cfg.repo, branch: cfg.branch || "main", path, token: cfg.token });
  const remoto = await gh.get();
  if (!remoto) return null;
  const archivo = JSON.parse(remoto.text);
  if (archivo.salt !== clave.salt || archivo.iter !== clave.iter) {
    throw Object.assign(new Error("La contraseña cambió en otro dispositivo: abre la app para escribirla."), { code: "OTRA_CLAVE" });
  }
  return decryptJson(clave.key, archivo);
}

// Lee una app. Con `remoto`, además baja lo último de GitHub (si la app está conectada en este dispositivo).
// Devuelve { existe, configurada, conClave, registros, ultimaSync, pendiente, remoto: { ok, savedAt, error }, extra }.
export async function leerApp(id, { remoto = false } = {}) {
  const claves = ["lastSync", "cambioLocal", "syncKey", ...(id === "biblioteca" ? ["inventario"] : [])];
  const local = await leerLocal(id, claves);
  const cfg = leerConfig(id);
  const r = {
    existe: !!local,
    configurada: !!cfg,
    conClave: !!local?.meta.syncKey,
    registros: local?.registros || [],
    ultimaSync: local?.meta.lastSync || null,
    pendiente: !!(local?.meta.cambioLocal && local.meta.cambioLocal > (local.meta.lastSync || 0)),
    remoto: null,
    extra: { inventario: local?.meta.inventario || null, miniaturas: id === "notas" ? await leerMiniaturasPizarras() : null },
    repo: cfg ? `${cfg.owner}/${cfg.repo}` : null,
  };
  if (!remoto || !local || !cfg || !local.meta.syncKey) return r;
  try {
    const datos = await bajarCifrado(cfg, local.meta.syncKey, cfg.path || "datos.enc.json");
    if (datos) {
      r.registros = mergeRecords(r.registros, datos.records || []).merged;
      r.remoto = { ok: true, savedAt: datos.savedAt || null };
    } else r.remoto = { ok: true, savedAt: null };
    if (id === "biblioteca") {
      try {
        const inv = await bajarCifrado(cfg, local.meta.syncKey, "inventario.enc.json");
        if (inv) r.extra.inventario = { ...(inv.inventario || {}), savedAt: inv.savedAt };
      } catch {}
    }
  } catch (e) {
    r.remoto = { ok: false, error: e.code || (e instanceof TypeError ? "SIN_CONEXION" : "ERROR"), mensaje: e.message };
  }
  return r;
}

// Miniaturas de las pizarras de Notas (desde 0.5.0 viven en su propia base "notas-pizarras").
// Solo lectura y solo de este dispositivo: Notas las baja al sincronizar.
async function leerMiniaturasPizarras() {
  let db = null;
  try {
    db = await abrirSiExiste("notas-pizarras");
    if (!db) return {};
    const filas = await pedir(db.transaction("records", "readonly").objectStore("records").getAll());
    const r = {};
    for (const f of filas) if (f.col === "escenas" && !f.deleted && f.miniatura) r[f.id] = f.miniatura;
    return r;
  } catch {
    return {};
  } finally {
    db?.close();
  }
}

// Tamaño de cada repo de datos (KB), según GitHub. Se guarda 6 h para no preguntar a cada rato.
export async function tamanoRepo(id) {
  const cfg = leerConfig(id);
  if (!cfg) return null;
  const clave = `inicio:tamano:${cfg.owner}/${cfg.repo}`;
  try {
    const c = JSON.parse(localStorage.getItem(clave));
    if (c && Date.now() - c.at < 6 * 3600e3) return c;
  } catch {}
  try {
    const res = await fetch(`https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}`, {
      headers: { Authorization: `Bearer ${cfg.token}`, Accept: "application/vnd.github+json" },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const j = await res.json();
    const v = { kb: j.size, at: Date.now(), repo: `${cfg.owner}/${cfg.repo}` };
    try { localStorage.setItem(clave, JSON.stringify(v)); } catch {}
    return v;
  } catch {
    return null;
  }
}

// Usuario y token de cualquier app ya conectada, para no escribirlos otra vez al conectar Inicio.
export function credencialesConocidas() {
  for (const id of Object.keys(APPS)) {
    const c = leerConfig(id);
    if (c) return { owner: c.owner, token: c.token, desde: APPS[id].nombre };
  }
  return null;
}

// Preferencias de vista que cada app guarda en el dispositivo (p. ej. monedas ocultas en Finanzas).
export function preferenciaDeApp(clave) {
  try { return JSON.parse(localStorage.getItem(clave)); } catch { return null; }
}
