import { api } from '../api/api.js';
import { h } from '../shared/dom.js';
import { campo, formulario } from './formulario.js';
import * as sesion from './sesion.js';

/** «He olvidado mi contraseña»: un código llega al correo del usuario y con él se elige una nueva. */
function recuperar(continuar) {
  const segundo = h('div', { hidden: true });
  const primero = formulario({
    boton: 'Enviar el código a mi correo',
    enviar: async f => {
      await api.recuperarClave(f.usuario.value);
      segundo.hidden = false;
      segundo.querySelector('[name=usuario]').value = f.usuario.value;
      return 'Si ese usuario tiene un correo guardado, te hemos enviado un código. Caduca en 15 minutos.';
    }
  }, campo('Usuario', { name: 'usuario', required: true, autocapitalize: 'none', autocomplete: 'username' }));
  segundo.append(formulario({
    boton: 'Poner la contraseña nueva',
    enviar: async f => {
      if (f.nueva.value !== f.repetida.value) throw new Error('Las dos contraseñas no coinciden.');
      sesion.guardar(await api.restablecerClave(f.usuario.value, f.codigo.value, f.nueva.value));
      continuar();
    }
  },
  h('input', { type: 'hidden', name: 'usuario' }),
  campo('Código de 6 cifras del correo', { name: 'codigo', required: true, inputmode: 'numeric', maxlength: '6', autocomplete: 'one-time-code' }),
  campo('Contraseña nueva (mínimo 8 caracteres)', { name: 'nueva', type: 'password', required: true, minlength: '8', autocomplete: 'new-password' }),
  campo('Repite la contraseña nueva', { name: 'repetida', type: 'password', required: true, minlength: '8', autocomplete: 'new-password' })));
  return h('details', { class: 'tarjeta' }, h('summary', {}, 'He olvidado mi contraseña'),
    h('p', { class: 'nota' }, 'Te enviamos un código al correo guardado para tu usuario. Si no tienes correo guardado, pídele a la propietaria una contraseña nueva.'),
    primero, segundo);
}

export function vistaAcceso(continuar, aviso) {
  return [h('h2', {}, 'Zona privada'), aviso && h('p', { class: 'nota' }, aviso),
    formulario({
      boton: 'Entrar',
      enviar: async f => {
        sesion.guardar(await api.entrar(f.usuario.value, f.clave.value));
        continuar();
      }
    },
    campo('Usuario', { name: 'usuario', required: true, autocomplete: 'username', autocapitalize: 'none' }),
    campo('Contraseña', { name: 'clave', type: 'password', required: true, autocomplete: 'current-password' })),
    recuperar(continuar)];
}

export function vistaClave(continuar, alFallar) {
  const s = sesion.leer();
  return [h('h2', {}, s.cambiarClave ? 'Crea tu contraseña' : 'Cambiar contraseña'),
    s.cambiarClave && h('p', { class: 'nota' }, 'La contraseña que has usado es temporal. Elige una propia para continuar.'),
    formulario({
      boton: 'Guardar contraseña',
      alFallar,
      enviar: async f => {
        if (f.nueva.value !== f.repetida.value) throw new Error('Las dos contraseñas nuevas no coinciden.');
        const { token } = await api.cambiarClave(s.token, f.actual.value, f.nueva.value);
        sesion.guardar({ ...s, token, cambiarClave: false });
        f.reset();
        if (s.cambiarClave) continuar();
        return 'Contraseña actualizada.';
      }
    },
    campo('Contraseña actual', { name: 'actual', type: 'password', required: true, autocomplete: 'current-password' }),
    campo('Nueva contraseña (mínimo 8 caracteres)', { name: 'nueva', type: 'password', required: true, minlength: '8', autocomplete: 'new-password' }),
    campo('Repite la nueva contraseña', { name: 'repetida', type: 'password', required: true, minlength: '8', autocomplete: 'new-password' })),
    !s.cambiarClave && formulario({
      boton: 'Guardar mi correo',
      alFallar,
      enviar: async f => { await api.guardarMiCorreo(s.token, f.correo.value); return 'Correo guardado. Lo usaremos si olvidas tu contraseña.'; }
    },
    h('h3', {}, 'Correo para recuperar la contraseña'),
    campo('Mi correo', { name: 'correo', type: 'email', required: true, maxlength: '120', autocomplete: 'email' }))];
}
