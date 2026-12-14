import { UsuarioMemoriaRepository } from './usuario-memoria.repository';

describe('UsuarioMemoriaRepository', () => {
  let repo: UsuarioMemoriaRepository;

  beforeEach(() => {
    repo = new UsuarioMemoriaRepository();
  });

  it('parte con los usuarios de ejemplo', async () => {
    await repo.cargar();
    expect(repo.usuarios().length).toBe(4);
  });

  it('busca por id y por correo (sin importar mayusculas ni espacios)', () => {
    expect(repo.buscarPorId(1)?.nombre).toBe('Byron Gonzalez');
    expect(repo.buscarPorId(99)).toBeUndefined();
    expect(repo.buscarPorCorreo('  CAMILA@foro.cl ')?.id).toBe(2);
    expect(repo.buscarPorCorreo('nadie@foro.cl')).toBeUndefined();
  });

  describe('autenticar', () => {
    it('devuelve el usuario con credenciales correctas', async () => {
      const usuario = await repo.autenticar('byron@foro.cl', 'admin123');
      expect(usuario.rol).toBe('ADMIN');
    });

    it('rechaza una clave incorrecta o un correo desconocido', async () => {
      await expectAsync(repo.autenticar('byron@foro.cl', 'mala')).toBeRejectedWithError('Correo o contraseña incorrectos');
      await expectAsync(repo.autenticar('nadie@foro.cl', 'x')).toBeRejectedWithError('Correo o contraseña incorrectos');
    });

    it('rechaza una cuenta desactivada', async () => {
      await repo.actualizar(3, { activo: false });
      await expectAsync(repo.autenticar('matias@foro.cl', 'user123')).toBeRejectedWithError(/desactivada/);
    });
  });

  describe('crear', () => {
    it('crea un usuario normalizando nombre y correo', async () => {
      const nuevo = await repo.crear({ nombre: '  Ana Perez ', correo: ' ANA@Foro.cl ', clave: 'Abcdef1!', rol: 'USUARIO' });
      expect(nuevo.id).toBe(5);
      expect(nuevo.nombre).toBe('Ana Perez');
      expect(nuevo.correo).toBe('ana@foro.cl');
      expect(nuevo.activo).toBeTrue();
      expect(repo.usuarios().length).toBe(5);
    });

    it('no permite repetir el correo', async () => {
      await expectAsync(
        repo.crear({ nombre: 'Otro', correo: 'byron@foro.cl', clave: 'Abcdef1!', rol: 'USUARIO' }),
      ).toBeRejectedWithError('Ya existe un usuario con ese correo');
    });
  });

  it('actualiza solo el usuario indicado y conserva su id', async () => {
    await repo.actualizar(2, { nombre: 'Camila R.', id: 99 });
    expect(repo.buscarPorId(2)?.nombre).toBe('Camila R.');
    expect(repo.buscarPorId(99)).toBeUndefined();
    expect(repo.buscarPorId(1)?.nombre).toBe('Byron Gonzalez');
  });

  it('elimina un usuario', async () => {
    await repo.eliminar(4);
    expect(repo.usuarios().length).toBe(3);
    expect(repo.buscarPorId(4)).toBeUndefined();
  });
});
