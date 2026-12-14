import { TestBed } from '@angular/core/testing';
import { UsuarioRepository } from '../repositories/usuario.repository';
import { CUENTA_ADMIN, CUENTA_MODERADOR, CUENTA_USUARIO, proveedoresMemoria } from '../testing/proveedores';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let auth: AuthService;
  let repo: UsuarioRepository;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: proveedoresMemoria() });
    auth = TestBed.inject(AuthService);
    repo = TestBed.inject(UsuarioRepository);
  });

  afterEach(() => sessionStorage.clear());

  describe('login', () => {
    it('inicia sesion con credenciales correctas y guarda la sesion', async () => {
      expect(await auth.login(CUENTA_ADMIN.correo, CUENTA_ADMIN.clave)).toBeNull();
      expect(auth.logueado()).toBeTrue();
      expect(auth.usuarioActual()?.nombre).toBe('Byron Gonzalez');
      expect(sessionStorage.getItem('foronova_sesion')).toBe('1');
    });

    it('devuelve un mensaje si las credenciales son incorrectas', async () => {
      expect(await auth.login(CUENTA_ADMIN.correo, 'mala')).toBe('Correo o contraseña incorrectos');
      expect(auth.logueado()).toBeFalse();
    });

    it('rechaza una cuenta desactivada', async () => {
      await repo.actualizar(3, { activo: false });
      expect(await auth.login(CUENTA_USUARIO.correo, CUENTA_USUARIO.clave)).toMatch(/desactivada/);
    });

    it('usa un mensaje generico si el error no es un Error', async () => {
      spyOn(repo, 'autenticar').and.rejectWith('algo');
      expect(await auth.login('a@a.cl', 'x')).toBe('Ocurrió un error inesperado');
    });
  });

  describe('roles', () => {
    it('el administrador es admin y moderador', async () => {
      await auth.login(CUENTA_ADMIN.correo, CUENTA_ADMIN.clave);
      expect(auth.esAdmin()).toBeTrue();
      expect(auth.esModerador()).toBeTrue();
    });

    it('el moderador no es admin', async () => {
      await auth.login(CUENTA_MODERADOR.correo, CUENTA_MODERADOR.clave);
      expect(auth.esAdmin()).toBeFalse();
      expect(auth.esModerador()).toBeTrue();
    });

    it('el usuario comun no tiene privilegios', async () => {
      await auth.login(CUENTA_USUARIO.correo, CUENTA_USUARIO.clave);
      expect(auth.esAdmin()).toBeFalse();
      expect(auth.esModerador()).toBeFalse();
    });

    it('sin sesion no hay usuario', () => {
      expect(auth.usuarioActual()).toBeNull();
      expect(auth.esModerador()).toBeFalse();
    });
  });

  describe('registrar y logout', () => {
    it('crea la cuenta con rol USUARIO e inicia sesion', async () => {
      expect(await auth.registrar('Ana Perez', 'ana@foro.cl', 'Abcdef1!')).toBeNull();
      expect(auth.usuarioActual()?.rol).toBe('USUARIO');
    });

    it('devuelve el error si el correo ya existe', async () => {
      expect(await auth.registrar('Otro', CUENTA_ADMIN.correo, 'Abcdef1!')).toMatch(/Ya existe/);
      expect(auth.logueado()).toBeFalse();
    });

    it('cierra la sesion', async () => {
      await auth.login(CUENTA_ADMIN.correo, CUENTA_ADMIN.clave);
      auth.logout();
      expect(auth.logueado()).toBeFalse();
      expect(sessionStorage.getItem('foronova_sesion')).toBeNull();
    });
  });

  it('recupera la sesion guardada al recargar la pagina', () => {
    sessionStorage.setItem('foronova_sesion', '2');
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: proveedoresMemoria() });
    expect(TestBed.inject(AuthService).usuarioActual()?.id).toBe(2);
  });

  it('sigue funcionando si sessionStorage no esta disponible', async () => {
    spyOn(sessionStorage, 'setItem').and.throwError('bloqueado');
    spyOn(sessionStorage, 'removeItem').and.throwError('bloqueado');
    await auth.login(CUENTA_ADMIN.correo, CUENTA_ADMIN.clave);
    expect(auth.logueado()).toBeTrue();
    auth.logout();
    expect(auth.logueado()).toBeFalse();
  });

  it('no falla al leer la sesion si sessionStorage lanza un error', () => {
    spyOn(sessionStorage, 'getItem').and.throwError('bloqueado');
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: proveedoresMemoria() });
    expect(TestBed.inject(AuthService).logueado()).toBeFalse();
  });

  describe('recuperar contrasena', () => {
    it('no genera codigo para un correo desconocido', () => {
      expect(auth.solicitarCodigo('nadie@foro.cl')).toBeNull();
    });

    it('genera un codigo de 6 digitos', () => {
      expect(auth.solicitarCodigo(CUENTA_USUARIO.correo)).toMatch(/^\d{6}$/);
    });

    it('rechaza un codigo incorrecto', async () => {
      auth.solicitarCodigo(CUENTA_USUARIO.correo);
      expect(await auth.restablecerClave(CUENTA_USUARIO.correo, '000000x', 'Nueva123!')).toBe('El código ingresado no es correcto');
      expect(await auth.restablecerClave('nadie@foro.cl', '123456', 'Nueva123!')).toBe('El código ingresado no es correcto');
    });

    it('cambia la clave con el codigo correcto', async () => {
      const codigo = auth.solicitarCodigo(CUENTA_USUARIO.correo)!;
      expect(await auth.restablecerClave(CUENTA_USUARIO.correo, codigo, 'Nueva123!')).toBeNull();
      expect(await auth.login(CUENTA_USUARIO.correo, 'Nueva123!')).toBeNull();
      // el codigo solo sirve una vez
      expect(await auth.restablecerClave(CUENTA_USUARIO.correo, codigo, 'Otra1234!')).not.toBeNull();
    });

    it('devuelve el error si el repositorio falla', async () => {
      const codigo = auth.solicitarCodigo(CUENTA_USUARIO.correo)!;
      spyOn(repo, 'actualizar').and.rejectWith(new Error('fallo'));
      expect(await auth.restablecerClave(CUENTA_USUARIO.correo, codigo, 'Nueva123!')).toBe('fallo');
    });
  });

  describe('perfil', () => {
    it('no permite editar sin sesion', async () => {
      expect(await auth.actualizarPerfil({ nombre: 'X', correo: 'x@x.cl', biografia: '' })).toBe('No hay una sesión activa');
      expect(await auth.cambiarClave('a', 'b')).toBe('No hay una sesión activa');
    });

    it('actualiza nombre, correo y biografia', async () => {
      await auth.login(CUENTA_USUARIO.correo, CUENTA_USUARIO.clave);
      const error = await auth.actualizarPerfil({ nombre: ' Matias S. ', correo: ' MATIAS@foro.cl ', biografia: ' Hola ' });
      expect(error).toBeNull();
      expect(auth.usuarioActual()).toEqual(jasmine.objectContaining({ nombre: 'Matias S.', correo: 'matias@foro.cl', biografia: 'Hola' }));
    });

    it('devuelve el error si no se pudo guardar el perfil', async () => {
      await auth.login(CUENTA_USUARIO.correo, CUENTA_USUARIO.clave);
      spyOn(repo, 'actualizar').and.rejectWith(new Error('fallo'));
      expect(await auth.actualizarPerfil({ nombre: 'X Y Z', correo: 'x@x.cl', biografia: '' })).toBe('fallo');
    });

    it('cambia la clave si la actual es correcta', async () => {
      await auth.login(CUENTA_USUARIO.correo, CUENTA_USUARIO.clave);
      expect(await auth.cambiarClave('mala', 'Nueva123!')).toBe('La contraseña actual no es correcta');
      expect(await auth.cambiarClave(CUENTA_USUARIO.clave, 'Nueva123!')).toBeNull();
      auth.logout();
      expect(await auth.login(CUENTA_USUARIO.correo, 'Nueva123!')).toBeNull();
    });

    it('devuelve el error si no se pudo guardar la clave', async () => {
      await auth.login(CUENTA_USUARIO.correo, CUENTA_USUARIO.clave);
      spyOn(repo, 'actualizar').and.rejectWith(new Error('fallo'));
      expect(await auth.cambiarClave(CUENTA_USUARIO.clave, 'Nueva123!')).toBe('fallo');
    });
  });
});
