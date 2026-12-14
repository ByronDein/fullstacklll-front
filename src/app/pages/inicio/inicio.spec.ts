import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CUENTA_USUARIO, iniciarSesion, proveedoresMemoria } from '../../testing/proveedores';
import { Inicio } from './inicio';

describe('Inicio', () => {
  let fixture: ComponentFixture<Inicio>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let c: any;

  beforeEach(async () => {
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: proveedoresMemoria() });
    await iniciarSesion(CUENTA_USUARIO);
    fixture = TestBed.createComponent(Inicio);
    c = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => sessionStorage.clear());

  it('muestra las 5 categorias', () => {
    expect(c.categorias().length).toBe(5);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Videojuegos');
  });

  it('cuenta solo el contenido que no esta baneado', () => {
    expect(c.totalTemas()).toBe(7);
    expect(c.totalComentarios()).toBe(10);
    expect(c.totalUsuarios()).toBe(4);
    expect(c.temasPorCategoria().get(2)).toBe(2);
    expect(c.temasPorCategoria().get(5)).toBe(1);
  });

  describe('buscador', () => {
    it('sin texto muestra los 6 temas mas recientes', () => {
      expect(c.buscando()).toBeFalse();
      expect(c.temas().length).toBe(6);
      expect(c.temas()[0].id).toBe(7);
    });

    it('filtra por titulo o contenido', () => {
      c.buscador.setValue('angular');
      expect(c.buscando()).toBeTrue();
      expect(c.temas().length).toBe(1);
      c.buscador.setValue('COOPERATIVO');
      expect(c.temas().length).toBe(1);
      c.buscador.setValue('zzzz');
      expect(c.temas().length).toBe(0);
    });

    it('no muestra los temas baneados', () => {
      c.buscador.setValue('dinero');
      expect(c.temas().length).toBe(0);
    });
  });

  describe('datos de cada tema', () => {
    it('busca el autor', () => {
      expect(c.nombreAutor(2)).toBe('Camila Rojas');
      expect(c.nombreAutor(99)).toBe('Usuario eliminado');
    });

    it('busca la categoria', () => {
      expect(c.nombreCategoria(1)).toBe('Tecnología');
      expect(c.nombreCategoria(99)).toBe('');
    });

    it('cuenta los comentarios visibles de un tema', () => {
      expect(c.cantidadComentarios(1)).toBe(2);
      expect(c.cantidadComentarios(5)).toBe(1);
    });
  });
});
