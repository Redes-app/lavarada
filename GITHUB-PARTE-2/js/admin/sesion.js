/** La sesión vive mientras la pestaña o la app estén abiertas. */
const CLAVE = 'laVarada.sesion';
let memoria = null;
export function leer() {
  try { return JSON.parse(sessionStorage.getItem(CLAVE)) || memoria; } catch { return memoria; }
}
export function guardar(sesion) {
  memoria = sesion;
  try { sessionStorage.setItem(CLAVE, JSON.stringify(sesion)); } catch { /* solo en memoria */ }
}
export function borrar() {
  memoria = null;
  try { sessionStorage.removeItem(CLAVE); } catch { /* nada que borrar */ }
}
