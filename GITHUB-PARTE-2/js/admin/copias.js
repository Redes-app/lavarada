/** Copias de seguridad de los datos: una cada semana y las que se pidan. Solo la propietaria. */
import { api } from '../api/api.js';
import { h } from '../shared/dom.js';

const cuando = ms => new Date(ms).toLocaleString('es-ES', { timeZone: 'Europe/Madrid', dateStyle: 'long', timeStyle: 'short' });

export function vistaCopias(datos, token, alFallar) {
  const zona = h('div', {}, h('p', { class: 'nota', role: 'status' }, 'Cargando…'));
  const mensaje = h('p', { class: 'mensaje', role: 'status' });
  const falla = e => { alFallar?.(e); mensaje.className = 'mensaje mal'; mensaje.textContent = e.message; };

  const pintar = e => {
    const u = e.ultima || {};
    zona.replaceChildren(...[
      h('p', { class: u.error ? 'mensaje mal' : 'nota' }, u.error ? `La última copia falló: ${u.error}` : u.fecha ? `Última copia: ${cuando(u.fecha)}.` : 'Todavía no hay ninguna copia.'),
      h('button', {
        type: 'button', class: 'boton oro',
        onclick: async ev => {
          ev.target.disabled = true; mensaje.className = 'mensaje'; mensaje.textContent = 'Haciendo la copia… puede tardar unos segundos.';
          try { pintar(await api.hacerCopia(token)); mensaje.className = 'mensaje bien'; mensaje.textContent = 'Copia hecha.'; } catch (x) { falla(x); } finally { ev.target.disabled = false; }
        }
      }, 'Copiar ahora'),
      h('h3', {}, `Copias guardadas (las últimas ${e.guardadas})`),
      e.copias.length ? e.copias.map(c => h('article', { class: 'elemento copia' },
        h('div', {}, h('strong', {}, cuando(c.fecha)), h('p', { class: 'nota' }, c.nombre)),
        h('div', { class: 'acciones' },
          c.url && h('a', { class: 'boton linea', href: c.url, target: '_blank', rel: 'noopener' }, 'Abrir'),
          h('button', {
            type: 'button', class: 'boton linea',
            onclick: async () => {
              if (!window.confirm(`¿Volver a dejar los datos como estaban el ${cuando(c.fecha)}?\n\nSe perderá lo cambiado desde entonces. Antes se guarda una copia de lo de ahora, por si acaso. Las contraseñas no cambian.`)) return;
              mensaje.className = 'mensaje'; mensaje.textContent = 'Restaurando… no cierres la pantalla.';
              try {
                const r = await api.restaurarCopia(token, c.id);
                mensaje.className = 'mensaje bien'; mensaje.textContent = 'Datos restaurados. Se recarga la pantalla…';
                pintar(r.estado);
                setTimeout(() => location.reload(), 1500);
              } catch (x) { falla(x); }
            }
          }, 'Restaurar esta copia')))) : h('p', { class: 'nota' }, 'Aún no hay copias.')].flat());
  };

  api.estadoCopias(token).then(pintar).catch(falla);
  return [h('h2', {}, 'Copias de seguridad'),
    h('p', { class: 'nota' }, 'Cada domingo de madrugada se guarda sola una copia de todos tus datos (carta, reservas, clientes…) en tu Google Drive, en la carpeta «La Varada copias». Se conservan las últimas 8. Las fotos ya están en Drive.'),
    h('div', { class: 'tarjeta' }, zona, mensaje)];
}
