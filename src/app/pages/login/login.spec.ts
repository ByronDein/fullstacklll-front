import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { proveedoresMemoria } from '../../testing/proveedores';
import { Login } from './login';

describe('Login', () => {
  let fixture: ComponentFixture<Login>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let c: any;
  let router: Router;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: proveedoresMemoria() });
    fixture = TestBed.createComponent(Login);
    c = fixture.componentInstance;
    router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.resolveTo(true);
    fixture.detectChanges();
  });

  afterEach(() => sessionStorage.clear());

  it('no envia el formulario si esta incompleto', async () => {
    await c.ingresar();
    expect(c.form.touched).toBeTrue();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('valida el formato del correo', () => {
    c.form.setValue({ correo: 'no-es-correo', clave: 'abc' });
    expect(c.form.controls.correo.hasError('email')).toBeTrue();
  });

  it('rellena el formulario con una cuenta de prueba', () => {
    c.error.set('algo');
    c.usarCuenta('camila@foro.cl', 'mod123');
    expect(c.form.getRawValue()).toEqual({ correo: 'camila@foro.cl', clave: 'mod123' });
    expect(c.error()).toBe('');
  });

  it('inicia sesion y va al inicio', async () => {
    c.usarCuenta('byron@foro.cl', 'admin123');
    await c.ingresar();
    expect(router.navigate).toHaveBeenCalledWith(['/inicio']);
  });

  it('muestra el error si la clave es incorrecta', async () => {
    c.form.setValue({ correo: 'byron@foro.cl', clave: 'mala' });
    await c.ingresar();
    expect(c.error()).toBe('Correo o contraseña incorrectos');
    expect(router.navigate).not.toHaveBeenCalled();
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('.alert-danger')?.textContent).toContain('incorrectos');
  });

  it('puede mostrar y ocultar la clave', () => {
    expect(c.verClave()).toBeFalse();
    c.verClave.set(true);
    expect(c.verClave()).toBeTrue();
  });
});
