import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { proveedoresMemoria } from '../../testing/proveedores';
import { Recuperar } from './recuperar';

describe('Recuperar', () => {
  let fixture: ComponentFixture<Recuperar>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let c: any;
  let router: Router;

  beforeEach(() => {
    sessionStorage.clear();
    jasmine.clock().install();
    TestBed.configureTestingModule({ providers: proveedoresMemoria() });
    fixture = TestBed.createComponent(Recuperar);
    c = fixture.componentInstance;
    router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.resolveTo(true);
    fixture.detectChanges();
  });

  afterEach(() => {
    jasmine.clock().uninstall();
    sessionStorage.clear();
  });

  it('empieza en el paso 1', () => {
    expect(c.paso()).toBe(1);
  });

  it('no avanza con un correo invalido', () => {
    c.formCorreo.setValue({ correo: 'mal' });
    c.enviarCodigo();
    expect(c.paso()).toBe(1);
    expect(c.formCorreo.touched).toBeTrue();
  });

  it('avisa si el correo no tiene cuenta', () => {
    c.formCorreo.setValue({ correo: 'nadie@foro.cl' });
    c.enviarCodigo();
    expect(c.error()).toBe('No existe una cuenta registrada con ese correo');
    expect(c.paso()).toBe(1);
  });

  it('genera el codigo simulado y pasa al paso 2', () => {
    c.formCorreo.setValue({ correo: 'matias@foro.cl' });
    c.enviarCodigo();
    expect(c.paso()).toBe(2);
    expect(c.codigoSimulado()).toMatch(/^\d{6}$/);
    expect(c.error()).toBe('');
  });

  describe('paso 2', () => {
    beforeEach(() => {
      c.formCorreo.setValue({ correo: 'matias@foro.cl' });
      c.enviarCodigo();
    });

    it('valida el formato del codigo y la clave', async () => {
      c.formClave.setValue({ codigo: '12', clave: 'abc', confirmarClave: 'x' });
      await c.cambiarClave();
      expect(c.formClave.touched).toBeTrue();
      expect(c.exito()).toBeFalse();
    });

    it('rechaza un codigo incorrecto', async () => {
      const incorrecto = c.codigoSimulado() === '000000' ? '111111' : '000000';
      c.formClave.setValue({ codigo: incorrecto, clave: 'Nueva123!', confirmarClave: 'Nueva123!' });
      await c.cambiarClave();
      expect(c.error()).toBe('El código ingresado no es correcto');
      expect(c.exito()).toBeFalse();
    });

    it('cambia la clave y vuelve al login', async () => {
      c.formClave.setValue({ codigo: c.codigoSimulado(), clave: 'Nueva123!', confirmarClave: 'Nueva123!' });
      await c.cambiarClave();
      expect(c.exito()).toBeTrue();
      expect(await TestBed.inject(AuthService).login('matias@foro.cl', 'Nueva123!')).toBeNull();
      jasmine.clock().tick(2300);
      expect(router.navigate).toHaveBeenCalledWith(['/login']);
    });

    it('puede volver al paso 1', () => {
      c.error.set('algo');
      c.volver();
      expect(c.paso()).toBe(1);
      expect(c.error()).toBe('');
    });
  });
});
