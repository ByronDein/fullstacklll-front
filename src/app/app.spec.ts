import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { App } from './app';
import { appConfig, cargarDatosIniciales } from './app.config';
import { API_FORO, API_USUARIOS } from './config/api.config';
import { Categoria } from './pages/categoria/categoria';
import { Inicio } from './pages/inicio/inicio';
import { Login } from './pages/login/login';
import { NoEncontrado } from './pages/no-encontrado/no-encontrado';
import { ForoRepository } from './repositories/foro.repository';
import { UsuarioRepository } from './repositories/usuario.repository';
import { routes } from './app.routes';
import { CUENTA_ADMIN, CUENTA_USUARIO, iniciarSesion, proveedoresMemoria } from './testing/proveedores';

describe('App', () => {
  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: proveedoresMemoria() });
  });

  afterEach(() => sessionStorage.clear());

  it('muestra la barra de navegacion, el contenido y el pie de pagina', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const html = fixture.nativeElement as HTMLElement;
    expect(html.querySelector('app-navbar')).not.toBeNull();
    expect(html.querySelector('main')).not.toBeNull();
    expect(html.querySelector('footer')?.textContent).toContain('ForoNova');
  });
});

describe('NoEncontrado', () => {
  it('muestra el error 404', () => {
    TestBed.configureTestingModule({ providers: proveedoresMemoria() });
    const fixture = TestBed.createComponent(NoEncontrado);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('404');
  });
});

describe('configuracion de la aplicacion', () => {
  it('define los proveedores principales', () => {
    expect(appConfig.providers.length).toBeGreaterThan(3);
  });

  it('las APIs apuntan a los microservicios locales', () => {
    TestBed.configureTestingModule({});
    expect(TestBed.inject(API_USUARIOS)).toBe('http://localhost:8081');
    expect(TestBed.inject(API_FORO)).toBe('http://localhost:8082');
  });

  describe('cargarDatosIniciales', () => {
    beforeEach(() => TestBed.configureTestingModule({ providers: proveedoresMemoria() }));

    it('carga usuarios y foro antes de abrir la aplicacion', async () => {
      const usuarios = TestBed.inject(UsuarioRepository);
      const foro = TestBed.inject(ForoRepository);
      spyOn(usuarios, 'cargar').and.resolveTo();
      spyOn(foro, 'cargar').and.resolveTo();
      await TestBed.runInInjectionContext(() => cargarDatosIniciales());
      expect(usuarios.cargar).toHaveBeenCalled();
      expect(foro.cargar).toHaveBeenCalled();
    });

    it('abre la aplicacion igual si el backend esta apagado', async () => {
      spyOn(TestBed.inject(UsuarioRepository), 'cargar').and.rejectWith(new Error('sin conexion'));
      spyOn(TestBed.inject(ForoRepository), 'cargar').and.rejectWith(new Error('sin conexion'));
      await expectAsync(TestBed.runInInjectionContext(() => cargarDatosIniciales())).toBeResolved();
    });
  });
});

describe('rutas', () => {
  let harness: RouterTestingHarness;
  let router: Router;

  beforeEach(async () => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [...proveedoresMemoria().slice(0, 2), provideRouter(routes, withComponentInputBinding())],
    });
    harness = await RouterTestingHarness.create();
    router = TestBed.inject(Router);
  });

  afterEach(() => sessionStorage.clear());

  it('manda al login a quien intenta entrar sin sesion', async () => {
    await harness.navigateByUrl('/inicio');
    expect(router.url).toBe('/login');
  });

  it('la raiz redirige al inicio (y de ahi al login si no hay sesion)', async () => {
    await harness.navigateByUrl('/');
    expect(router.url).toBe('/login');
  });

  it('muestra el login a un invitado', async () => {
    expect(await harness.navigateByUrl('/login', Login)).toBeInstanceOf(Login);
  });

  it('un usuario con sesion ve el inicio y las categorias', async () => {
    await iniciarSesion(CUENTA_USUARIO);
    expect(await harness.navigateByUrl('/inicio', Inicio)).toBeInstanceOf(Inicio);
    expect(await harness.navigateByUrl('/categoria/2', Categoria)).toBeInstanceOf(Categoria);
  });

  it('quien ya inicio sesion no puede volver al login', async () => {
    await iniciarSesion(CUENTA_USUARIO);
    await harness.navigateByUrl('/login');
    expect(router.url).toBe('/inicio');
  });

  it('un usuario comun no entra a moderacion ni a usuarios', async () => {
    await iniciarSesion(CUENTA_USUARIO);
    await harness.navigateByUrl('/moderacion');
    expect(router.url).toBe('/inicio');
    await harness.navigateByUrl('/usuarios');
    expect(router.url).toBe('/inicio');
  });

  it('el administrador entra a moderacion y a usuarios', async () => {
    await iniciarSesion(CUENTA_ADMIN);
    await harness.navigateByUrl('/moderacion');
    expect(router.url).toBe('/moderacion');
    await harness.navigateByUrl('/usuarios');
    expect(router.url).toBe('/usuarios');
  });

  it('una ruta desconocida muestra el 404', async () => {
    expect(await harness.navigateByUrl('/no-existe', NoEncontrado)).toBeInstanceOf(NoEncontrado);
  });
});
