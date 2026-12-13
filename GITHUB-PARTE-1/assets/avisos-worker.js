/**
 * Programa de avisos de La Varada (Cloudflare Worker, gratuito).
 * Recibe de la hoja de Google la orden «envía este aviso a estos móviles», lo cifra y lo firma
 * según el estándar Web Push (RFC 8291 y RFC 8292) y lo entrega a Google, Apple o Mozilla,
 * que lo hacen llegar al móvil. No guarda nada: ni suscripciones ni mensajes.
 *
 * Variables que hay que crear en Cloudflare (Settings › Variables and Secrets):
 *   SECRETO    contraseña que comparte con la hoja de Google
 *   VAPID_JWK  clave privada de firma (la genera la propia administración)
 *   CONTACTO   (opcional) correo de contacto, por ejemplo mailto:hola@lavarada.com
 */
const codificar = new TextEncoder();
const b64 = {
  a: bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''),
  de: texto => Uint8Array.from(atob(texto.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - texto.length % 4) % 4)), c => c.charCodeAt(0))
};
const unir = (...partes) => {
  const salida = new Uint8Array(partes.reduce((n, x) => n + x.length, 0));
  let i = 0;
  for (const x of partes) { salida.set(x, i); i += x.length; }
  return salida;
};

async function hkdf(sal, material, info, largo) {
  const clave = await crypto.subtle.importKey('raw', material, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: sal, info }, clave, largo * 8));
}

/** Cifra el mensaje para un móvil concreto (aes128gcm, RFC 8291). */
export async function cifrar(mensaje, p256dh, auth) {
  const publicaMovil = b64.de(p256dh), secretoAuth = b64.de(auth);
  const efimera = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const publicaServidor = new Uint8Array(await crypto.subtle.exportKey('raw', efimera.publicKey));
  const claveMovil = await crypto.subtle.importKey('raw', publicaMovil, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const compartido = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: claveMovil }, efimera.privateKey, 256));
  const material = await hkdf(secretoAuth, compartido, unir(codificar.encode('WebPush: info\0'), publicaMovil, publicaServidor), 32);
  const sal = crypto.getRandomValues(new Uint8Array(16));
  const clave = await hkdf(sal, material, codificar.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(sal, material, codificar.encode('Content-Encoding: nonce\0'), 12);
  const aes = await crypto.subtle.importKey('raw', clave, 'AES-GCM', false, ['encrypt']);
  const cifrado = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, aes, unir(mensaje, new Uint8Array([2]))));
  const cabecera = unir(sal, new Uint8Array([0, 0, 16, 0]), new Uint8Array([publicaServidor.length]), publicaServidor);
  return unir(cabecera, cifrado);
}

/** Firma que demuestra a Google/Apple/Mozilla que el aviso viene de La Varada (VAPID, RFC 8292). */
export async function firmar(endpoint, jwk, contacto, ahora = Date.now()) {
  const clave = await crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const cabecera = b64.a(codificar.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const cuerpo = b64.a(codificar.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(ahora / 1000) + 12 * 3600, sub: contacto })));
  const firma = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, clave, codificar.encode(cabecera + '.' + cuerpo)));
  const publica = unir(new Uint8Array([4]), b64.de(jwk.x), b64.de(jwk.y));
  return `vapid t=${cabecera}.${cuerpo}.${b64.a(firma)}, k=${b64.a(publica)}`;
}

async function enviarUno(s, mensaje, jwk, contacto) {
  if (!/^https:\/\//.test(s.endpoint || '')) return 'fallo';
  const cuerpo = await cifrar(mensaje, s.p256dh, s.auth);
  const r = await fetch(s.endpoint, {
    method: 'POST',
    headers: { Authorization: await firmar(s.endpoint, jwk, contacto), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '86400', Urgency: 'normal' },
    body: cuerpo
  });
  if (r.status === 404 || r.status === 410) return 'caducada';
  return r.ok ? 'enviada' : 'fallo';
}

export default {
  async fetch(peticion, env) {
    if (peticion.method !== 'POST') return new Response('Programa de avisos de La Varada', { status: 200 });
    let datos;
    try { datos = await peticion.json(); } catch (e) { return new Response('JSON no válido', { status: 400 }); }
    if (!env.SECRETO || datos.secreto !== env.SECRETO) return new Response('No autorizado', { status: 401 });
    const jwk = JSON.parse(env.VAPID_JWK);
    const contacto = env.CONTACTO || 'mailto:hola@lavarada.com';
    const lista = Array.isArray(datos.suscripciones) ? datos.suscripciones.slice(0, 45) : [];
    const mensaje = codificar.encode(JSON.stringify({ titulo: String(datos.mensaje?.titulo || ''), texto: String(datos.mensaje?.texto || ''), url: String(datos.mensaje?.url || '/'), etiqueta: String(datos.mensaje?.etiqueta || 'aviso'), imagen: /^https:\/\//.test(datos.mensaje?.imagen || '') ? String(datos.mensaje.imagen) : '' }));
    const resultados = await Promise.all(lista.map(s => enviarUno(s, mensaje, jwk, contacto).catch(() => 'fallo')));
    return Response.json({
      enviados: resultados.filter(x => x === 'enviada').length,
      fallos: resultados.filter(x => x === 'fallo').length,
      caducadas: lista.filter((s, i) => resultados[i] === 'caducada').map(s => s.endpoint)
    });
  }
};
