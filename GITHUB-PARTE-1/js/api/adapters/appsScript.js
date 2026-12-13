/** Transporte hacia Apps Script. `text/plain` evita la consulta previa CORS, que Apps Script no atiende. */
export async function enviar(url, peticion, senal) {
  const r = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(peticion),
    signal: senal
  });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}
