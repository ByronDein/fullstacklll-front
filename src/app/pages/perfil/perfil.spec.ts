import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AuthService } from '../../services/auth.service';
import { CUENTA_USUARIO, iniciarSesion, proveedoresMemoria } from '../../testing/proveedores';
import { Perfil } from './perfil';

describe('Perfil', () => {
  let fixture: ComponentFixture<Perfil>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let c: any;
  let auth: AuthService;

  beforeEach(async () => {
    sessionStorage.clear();
    jasmine.clock().install();
    TestBed.configureTestingModule({ providers: proveedoresMemoria() });
    await iniciarSesion(CUENTA_USUARIO);
    auth = TestBed.inject(AuthService);
    fixture = TestBed.createComponent(Perfil);
    c = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    jasmine.clock().uninstall();
    sessionStorage.clear();
  });

  it('muestra los datos del usuario y sus estadisticas', () => {
    expect(c.formPerfil.getRawValue().nombre).toBe('Matias Soto');
    expect(c.totalTemas()).toBe(3);
    expect(c.totalComentarios()).toBe(4);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Matias Soto');
  });

  describe('datos personales', () => {
    it('no guarda si el formulario es invalido', async () => {
      c.formPerfil.controls.nombre.setValue('');
      await c.guardarPerfil();
      expect(c.formPerfil.touched).toBeTrue();
      expect(c.mensajePerfil()).toBe('');
    });

    it('no permite usar el correo de otro usuario', () => {
      c.formPerfil.controls.correo.setValue('byron@foro.cl');
      expect(c.formPerfil.controls.correo.hasError('correoEnUso')).toBeTrue();
    });

    it('guarda los cambios y muestra la confirmacion', async () => {
      c.formPerfil.setValue({ nombre: 'Matias Soto Diaz', correo: 'matias@foro.cl', biografia: 'Nueva bio' });
      await c.guardarPerfil();
      expect(auth.usuarioActual()?.nombre).toBe('Matias Soto Diaz');
      expect(c.mensajePerfil()).toContain('correctamente');
      jasmine.clock().tick(3100);
      expect(c.mensajePerfil()).toBe('');
    });

    it('muestra el error si no se pudo guardar', async () => {
      spyOn(auth, 'actualizarPerfil').and.resolveTo('Fallo al guardar');
      await c.guardarPerfil();
      expect(c.errorPerfil()).toBe('Fallo al guardar');
      expect(c.mensajePerfil()).toBe('');
      fixture.detectChanges();
      expect((fixture.nativeElement as HTMLElement).textContent).toContain('Fallo al guardar');
    });
  });

  describe('cambio de contraseña', () => {
    it('no cambia si el formulario es invalido', async () => {
      await c.cambiarClave();
      expect(c.formClave.touched).toBeTrue();
      expect(c.mensajeClave()).toBe('');
    });

    it('rechaza una contraseña actual incorrecta', async () => {
      c.formClave.setValue({ claveActual: 'mala', clave: 'Nueva123!', confirmarClave: 'Nueva123!' });
      await c.cambiarClave();
      expect(c.errorClave()).toBe('La contraseña actual no es correcta');
      expect(c.mensajeClave()).toBe('');
    });

    it('cambia la contraseña y limpia el formulario', async () => {
      c.formClave.setValue({ claveActual: 'user123', clave: 'Nueva123!', confirmarClave: 'Nueva123!' });
      await c.cambiarClave();
      expect(c.mensajeClave()).toContain('correctamente');
      expect(c.errorClave()).toBe('');
      expect(c.formClave.getRawValue().claveActual).toBe('');
      jasmine.clock().tick(3100);
      expect(c.mensajeClave()).toBe('');
    });
  });
});
