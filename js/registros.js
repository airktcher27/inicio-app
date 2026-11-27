// Lo propio de Inicio (ajustes, accesos directos y cuentas regresivas) partido en registros para el módulo común.
// Cada acceso y cada cuenta regresiva es un registro aparte: si editas cosas distintas en el PC y en el celular, se conservan las dos.

const sin = (obj, ...claves) => {
  const c = { ...obj };
  for (const k of claves) delete c[k];
  return c;
};

export function aRegistros(d) {
  const r = [];
  r.push({ ...(d.ajustes || {}), col: "ajustes", id: "general" });
  (d.accesos || []).forEach((a, i) => r.push({ ...sin(a, "id"), col: "accesos", id: a.id, orden: i }));
  (d.cuentas || []).forEach((c) => r.push({ ...sin(c, "id"), col: "cuentas", id: c.id }));
  return r;
}

const limpiar = (r, ...extra) => sin(r, "col", "updatedAt", "dev", "deleted", "trash", ...extra);

export function desdeRegistros(registros) {
  const de = (col) => registros.filter((r) => r.col === col && !r.deleted);
  const ajustes = de("ajustes").find((r) => r.id === "general");
  return {
    esquema: 1,
    ajustes: ajustes ? limpiar(ajustes, "id") : undefined,
    accesos: de("accesos").sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0)).map((a) => limpiar(a, "orden")),
    cuentas: de("cuentas").map((c) => limpiar(c)).sort((a, b) => (a.fecha || "").localeCompare(b.fecha || "")),
  };
}
