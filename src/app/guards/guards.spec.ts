import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { CUENTA_ADMIN, CUENTA_USUARIO, iniciarSesion, proveedoresMemoria } from '../testing/proveedores';
import { authGuard, invitadoGuard, rolGuard } from './guards';

describe('guards', () => {
  let router: Router;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: proveedoresMemoria() });
    router = TestBed.inject(Router);
  });

  afterEach(() => sessionStorage.clear());

  const ruta = {} as ActivatedRouteSnapshot;
  const estado = {} as RouterStateSnapshot;
  const ejecutar = (guard: typeof authGuard) => TestBed.runInInjectionContext(() => guard(ruta, estado));
  const destino = (resultado: unknown) => router.serializeUrl(resultado as UrlTree);

  describe('authGuard', () => {
    it('manda al login a quien no inicio sesion', () => {
      expect(destino(ejecutar(authGuard))).toBe('/login');
    });

    it('deja pasar a quien inicio sesion', async () => {
      await iniciarSesion(CUENTA_USUARIO);
      expect(ejecutar(authGuard)).toBeTrue();
    });
  });

  describe('rolGuard', () => {
    it('manda al login si no hay sesion', () => {
      expect(destino(ejecutar(rolGuard(['ADMIN'])))).toBe('/login');
    });

    it('manda al inicio si el rol no esta permitido', async () => {
      await iniciarSesion(CUENTA_USUARIO);
      expect(destino(ejecutar(rolGuard(['ADMIN'])))).toBe('/inicio');
    });

    it('deja pasar al rol permitido', async () => {
      await iniciarSesion(CUENTA_ADMIN);
      expect(ejecutar(rolGuard(['MODERADOR', 'ADMIN']))).toBeTrue();
    });
  });

  describe('invitadoGuard', () => {
    it('deja ver el login a quien no tiene sesion', () => {
      expect(ejecutar(invitadoGuard)).toBeTrue();
    });

    it('manda al inicio a quien ya inicio sesion', async () => {
      await iniciarSesion(CUENTA_USUARIO);
      expect(destino(ejecutar(invitadoGuard))).toBe('/inicio');
    });
  });
});
