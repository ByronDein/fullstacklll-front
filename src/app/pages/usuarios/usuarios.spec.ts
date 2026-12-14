import { ComponentFixture, TestBed } from '@angular/core/testing';
import { UsuarioRepository } from '../../repositories/usuario.repository';
import { CUENTA_ADMIN, iniciarSesion, proveedoresMemoria } from '../../testing/proveedores';
import { Usuarios } from './usuarios';

describe('Usuarios', () => {
  let fixture: ComponentFixture<Usuarios>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let c: any;
  let repo: UsuarioRepository;

  beforeEach(async () => {
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: proveedoresMemoria() });
    await iniciarSesion(CUENTA_ADMIN);
    repo = TestBed.inject(UsuarioRepository);
    fixture = TestBed.createComponent(Usuarios);
    c = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => sessionStorage.clear());

  const evento = (valor: string) => ({ target: { value: valor } }) as unknown as Event;

  it('lista todos los usuarios', () => {
    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(c.usuarios().length).toBe(4);
    expect(texto).toContain('Camila Rojas');
    expect(texto).toContain('Valentina Perez');
  });

  it('cambia el rol de un usuario', async () => {
    await c.cambiarRol(3, evento('MODERADOR'));
    expect(repo.buscarPorId(3)?.rol).toBe('MODERADOR');
  });

  it('activa y desactiva una cuenta', async () => {
    await c.alternarActivo(3, true);
    expect(repo.buscarPorId(3)?.activo).toBeFalse();
    await c.alternarActivo(3, false);
    expect(repo.buscarPorId(3)?.activo).toBeTrue();
  });

  it('elimina un usuario despues de confirmar', async () => {
    c.porEliminar.set(4);
    await c.confirmarEliminar(4);
    expect(repo.buscarPorId(4)).toBeUndefined();
    expect(c.porEliminar()).toBeNull();
  });

  describe('errores del servidor', () => {
    it('muestra el mensaje cuando falla una accion', async () => {
      spyOn(repo, 'actualizar').and.rejectWith(new Error('No se pudo actualizar'));
      await c.alternarActivo(3, true);
      expect(c.error()).toBe('No se pudo actualizar');
      fixture.detectChanges();
      expect((fixture.nativeElement as HTMLElement).querySelector('.alert-danger')?.textContent).toContain('No se pudo actualizar');
    });

    it('usa un mensaje generico si el error no es un Error', async () => {
      spyOn(repo, 'eliminar').and.rejectWith('x');
      await c.confirmarEliminar(3);
      expect(c.error()).toBe('Ocurrió un error inesperado');
    });

    it('limpia el error cuando la siguiente accion sale bien', async () => {
      c.error.set('antiguo');
      await c.alternarActivo(3, true);
      expect(c.error()).toBe('');
    });
  });
});
