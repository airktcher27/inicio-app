// Acciones rápidas: escribe en la base local de otra app y la sube a SU repo, con SU token y la clave que esa app
// ya guardó en este dispositivo (sirve aunque uses un token distinto para cada app).
//
// Se escriben registros con el mismo formato que produce cada app ({ col, id, updatedAt, dev, deleted, ...campos }),
// con el id de dispositivo de esa app. La subida usa el mismo motor (comun/sync.js): baja → mezcla → sube.
// Si la app no tiene contraseña en este dispositivo, el cambio queda guardado aquí y se sube la próxima vez que la abras.
import { openStore } from "./comun/store.js";
import { createGithub } from "./comun/github.js";
import { runSync } from "./comun/sync.js";
import { APPS } from "./fuentes.js";

function leerConfig(id) {
  try {
    const c = JSON.parse(localStorage.getItem(APPS[id].cfg));
    return c && c.owner && c.repo && c.token ? c : null;
  } catch {
    return null;
  }
}

async function existe(id) {
  if (!indexedDB.databases) return true;
  try { return (await indexedDB.databases()).some((d) => d.name === APPS[id].db); } catch { return true; }
}

const abiertas = {};
async function abrir(id) {
  if (!(await existe(id))) throw Object.assign(new Error(`Abre ${APPS[id].nombre} una vez en este dispositivo.`), { code: "SIN_APP" });
  return (abiertas[id] ||= openStore(APPS[id].db));
}

// Lee los registros vivos actuales de una app (para editar uno existente sin perder campos).
export async function registrosDe(id) {
  const store = await abrir(id);
  return (await store.getAllRecords()).filter((r) => !r.deleted);
}

// Escribe y trata de subir. Devuelve { subido, motivo }.
export async function escribir(id, registros) {
  const store = await abrir(id);
  const dev = (await store.getMeta("deviceId")) || "inicio";
  const ahora = Date.now();
  await store.putRecords(registros.map((r) => ({ deleted: false, ...r, updatedAt: ahora, dev })));
  await store.setMeta("cambioLocal", ahora); // las apps con documento lo usan para saber que hay algo por subir
  return subir(id, store);
}

async function subir(id, store) {
  const cfg = leerConfig(id);
  if (!cfg) return { subido: false, motivo: "sin-conexion-github" };
  const clave = await store.getMeta("syncKey");
  if (!clave) return { subido: false, motivo: "sin-clave" };
  if (navigator.onLine === false) return { subido: false, motivo: "sin-internet" };
  const gh = createGithub({ owner: cfg.owner, repo: cfg.repo, branch: cfg.branch || "main", path: cfg.path || "datos.enc.json", token: cfg.token });
  try {
    // Seguro: solo se sube si el archivo remoto tiene el formato actual y la misma clave. Si no, que lo resuelva la app.
    const remoto = await gh.get();
    if (remoto) {
      const archivo = JSON.parse(remoto.text);
      if (!archivo || archivo.formato || !archivo.salt || !archivo.iv || archivo.salt !== clave.salt || archivo.iter !== clave.iter) {
        return { subido: false, motivo: "abre-la-app" };
      }
    }
    await runSync({
      store,
      gh,
      getPassphrase: async () => { throw Object.assign(new Error("Falta la contraseña"), { code: "NEEDS_PASSPHRASE" }); },
    });
    return { subido: true };
  } catch (e) {
    return { subido: false, motivo: e.code || (e instanceof TypeError ? "sin-internet" : "error"), mensaje: e.message };
  }
}

export const TEXTO_SUBIDA = {
  "sin-conexion-github": "queda en este dispositivo (la app no está conectada a GitHub aquí)",
  "sin-clave": "se subirá cuando abras la app y escribas la contraseña",
  "sin-internet": "se subirá cuando haya conexión (o al abrir la app)",
  "abre-la-app": "se subirá cuando abras la app",
};
