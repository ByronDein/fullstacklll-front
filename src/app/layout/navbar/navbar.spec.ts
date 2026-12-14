import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { CUENTA_ADMIN, CUENTA_MODERADOR, CUENTA_USUARIO, iniciarSesion, proveedoresMemoria } from '../../testing/proveedores';
import { Navbar } from './navbar';

describe('Navbar', () => {
  let fixture: ComponentFixture<Navbar>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let c: any;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: proveedoresMemoria() });
  });

  afterEach(() => sessionStorage.clear());

  function crear(): void {
    fixture = TestBed.createComponent(Navbar);
    c = fixture.componentInstance;
    fixture.detectChanges();
  }

  const texto = () => (fixture.nativeElement as HTMLElement).textContent ?? '';

  it('muestra iniciar sesion y crear cuenta a un invitado', () => {
    crear();
    expect(texto()).toContain('Iniciar sesión');
    expect(texto()).toContain('Crear cuenta');
    expect(texto()).not.toContain('Salir');
  });

  it('un usuario comun no ve moderacion ni usuarios', async () => {
    await iniciarSesion(CUENTA_USUARIO);
    crear();
    expect(texto()).toContain('Matias Soto');
    expect(texto()).toContain('Nuevo tema');
    expect(texto()).not.toContain('Moderación');
    expect(texto()).not.toContain('Usuarios');
  });

  it('un moderador ve moderacion pero no usuarios', async () => {
    await iniciarSesion(CUENTA_MODERADOR);
    crear();
    expect(texto()).toContain('Moderación');
    expect(texto()).not.toContain('Usuarios');
  });

  it('un administrador ve todas las opciones', async () => {
    await iniciarSesion(CUENTA_ADMIN);
    crear();
    expect(texto()).toContain('Moderación');
    expect(texto()).toContain('Usuarios');
    expect(texto()).toContain('ADMIN');
  });

  it('abre y cierra el menu en pantallas pequeñas', () => {
    crear();
    const menu = (fixture.nativeElement as HTMLElement).querySelector('.navbar-collapse')!;
    expect(menu.classList).not.toContain('show');
    c.alternar();
    fixture.detectChanges();
    expect(menu.classList).toContain('show');
    c.cerrar();
    fixture.detectChanges();
    expect(menu.classList).not.toContain('show');
  });

  it('al salir cierra la sesion y va al login', async () => {
    await iniciarSesion(CUENTA_USUARIO);
    crear();
    const router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.resolveTo(true);
    c.salir();
    expect(TestBed.inject(AuthService).logueado()).toBeFalse();
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
  });
});
