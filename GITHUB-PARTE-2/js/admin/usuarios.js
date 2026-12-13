/** Panel de propietaria: personas con acceso a administración. */
import { api } from '../api/api.js';
import { h } from '../shared/dom.js';
import { campo, formulario } from './formulario.js';

export function vistaUsuarios(datos, token, alFallar) {
  const lista = h('div', { role: 'status' }, h('p', { class: 'nota' }, 'Cargando…'));
  const clave = h('div', { role: 'status' });
  const mostrarClave = r => clave.replaceChildren(h('div', { class: 'tarjeta aviso' },
    h('p', {}, 'Contraseña temporal de ', h('strong', {}, r.usuario), ':'),
    h('p', { class: 'temporal' }, r.clave),
    h('p', {}, 'Anótala y entrégasela. No se volverá a mostrar y tendrá que cambiarla al entrar.')));

  async function cambiar(cambio, u, pregunta, boton) {
    if (!confirm(pregunta)) return;
    boton.disabled = true;
    try {
      const r = await api.cambiarUsuario(token, cambio, { usuario: u.usuario });
      if (r.clave) mostrarClave(r); else clave.replaceChildren();
      pintar(r.usuarios);
    } catch (e) {
      boton.disabled = false;
      clave.replaceChildren(h('p', { class: 'mensaje mal' }, e.message));
      alFallar(e);
    }
  }

  async function cambiarCorreo(u) {
    const correo = prompt(`Correo de ${u.nombre} para recuperar su contraseña:`, u.correo || '');
    if (correo === null) return;
    try { pintar(await api.correoUsuario(token, u.usuario, correo.trim())); clave.replaceChildren(h('p', { class: 'mensaje bien' }, 'Correo guardado.')); }
    catch (e) { clave.replaceChildren(h('p', { class: 'mensaje mal' }, e.message)); alFallar(e); }
  }

  function pintar(usuarios) {
    lista.replaceChildren(...usuarios.map(u => h('article', { class: 'tarjeta elemento' },
      h('div', {}, h('h3', {}, u.nombre), h('p', {}, `${u.usuario} · ${u.rol === 'propietaria' ? 'propietaria' : 'equipo'}`),
        h('p', { class: 'nota' }, u.correo ? `Correo: ${u.correo}` : 'Sin correo para recuperar la contraseña'),
        h('button', { type: 'button', class: 'quitar', onclick: () => cambiarCorreo(u) }, u.correo ? 'Cambiar correo' : 'Añadir correo')),
      u.rol !== 'propietaria' && h('div', { class: 'acciones' },
        h('button', { type: 'button', class: 'boton linea', onclick: e => cambiar('restablecer', u, `¿Crear una contraseña nueva para ${u.nombre}? La actual dejará de funcionar.`, e.target) }, 'Nueva contraseña'),
        h('button', { type: 'button', class: 'quitar', onclick: e => cambiar('borrar', u, `¿Quitar el acceso a ${u.nombre}?`, e.target) }, 'Borrar')))));
  }

  api.listarUsuarios(token).then(pintar, e => { lista.replaceChildren(h('p', { class: 'mensaje mal' }, e.message)); alFallar(e); });

  return [h('h2', {}, 'Usuarios'), clave, lista,
    h('h3', { class: 'apartado-admin' }, 'Añadir una persona'),
    formulario({
      boton: 'Crear usuario',
      alFallar,
      enviar: async f => {
        const r = await api.cambiarUsuario(token, 'crear', Object.fromEntries(new FormData(f)));
        f.reset();
        mostrarClave(r);
        pintar(r.usuarios);
        return 'Usuario creado. Su contraseña temporal está arriba.';
      }
    },
    campo('Nombre', { name: 'nombre', required: true, maxlength: '40' }),
    campo('Usuario para entrar', { name: 'usuario', required: true, maxlength: '30', autocapitalize: 'none', autocomplete: 'off' }))];
}
