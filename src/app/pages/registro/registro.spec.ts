import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { proveedoresMemoria } from '../../testing/proveedores';
import { Registro } from './registro';

describe('Registro', () => {
  let fixture: ComponentFixture<Registro>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let c: any;
  let router: Router;

  const datosValidos = {
    nombre: 'Ana Perez',
    correo: 'ana@foro.cl',
    clave: 'Abcdef1!',
    confirmarClave: 'Abcdef1!',
    terminos: true,
  };

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: proveedoresMemoria() });
    fixture = TestBed.createComponent(Registro);
    c = fixture.componentInstance;
    router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.resolveTo(true);
    fixture.detectChanges();
  });

  afterEach(() => sessionStorage.clear());

  it('no registra si el formulario es invalido', async () => {
    await c.registrar();
    expect(c.form.touched).toBeTrue();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  describe('validaciones', () => {
    it('el nombre solo admite letras', () => {
      c.form.controls.nombre.setValue('Ana123');
      expect(c.form.controls.nombre.hasError('pattern')).toBeTrue();
    });

    it('el nombre debe tener entre 3 y 40 caracteres', () => {
      c.form.controls.nombre.setValue('An');
      expect(c.form.controls.nombre.hasError('minlength')).toBeTrue();
      c.form.controls.nombre.setValue('A'.repeat(41));
      expect(c.form.controls.nombre.hasError('maxlength')).toBeTrue();
    });

    it('no permite un correo ya registrado', () => {
      c.form.controls.correo.setValue('byron@foro.cl');
      expect(c.form.controls.correo.hasError('correoEnUso')).toBeTrue();
    });

    it('la clave debe ser segura', () => {
      c.form.controls.clave.setValue('abc');
      expect(c.form.controls.clave.hasError('minimo')).toBeTrue();
    });

    it('las claves deben coincidir', () => {
      c.form.setValue({ ...datosValidos, confirmarClave: 'Otra1234!' });
      expect(c.form.hasError('noCoinciden')).toBeTrue();
    });

    it('hay que aceptar los terminos', () => {
      c.form.setValue({ ...datosValidos, terminos: false });
      expect(c.form.controls.terminos.invalid).toBeTrue();
    });
  });

  it('crea la cuenta, inicia sesion y va al inicio', async () => {
    c.form.setValue(datosValidos);
    expect(c.form.valid).toBeTrue();
    await c.registrar();
    expect(TestBed.inject(AuthService).usuarioActual()?.correo).toBe('ana@foro.cl');
    expect(router.navigate).toHaveBeenCalledWith(['/inicio']);
  });

  it('muestra el error del servidor y no navega', async () => {
    spyOn(TestBed.inject(AuthService), 'registrar').and.resolveTo('El servidor rechazo el registro');
    c.form.setValue(datosValidos);
    await c.registrar();
    expect(c.error()).toBe('El servidor rechazo el registro');
    expect(router.navigate).not.toHaveBeenCalled();
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('.alert-danger')?.textContent).toContain('rechazo');
  });
});
