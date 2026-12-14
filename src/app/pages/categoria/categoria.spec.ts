import { ComponentFixture, TestBed } from '@angular/core/testing';
import { proveedoresMemoria } from '../../testing/proveedores';
import { Categoria } from './categoria';

describe('Categoria', () => {
  let fixture: ComponentFixture<Categoria>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let c: any;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: proveedoresMemoria() });
    fixture = TestBed.createComponent(Categoria);
    c = fixture.componentInstance;
  });

  function abrir(id: string): void {
    fixture.componentRef.setInput('id', id);
    fixture.detectChanges();
  }

  it('muestra la categoria y sus temas del mas reciente al mas antiguo', () => {
    abrir('1');
    expect(c.categoria().nombre).toBe('Tecnología');
    expect(c.temas().map((t: { id: number }) => t.id)).toEqual([2, 1]);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Angular vs React');
  });

  it('oculta los temas baneados', () => {
    abrir('5');
    expect(c.temas().map((t: { id: number }) => t.id)).toEqual([7]);
  });

  it('filtra con el buscador', () => {
    abrir('1');
    c.buscador.setValue('angular');
    expect(c.temas().length).toBe(1);
    c.buscador.setValue('');
    expect(c.temas().length).toBe(2);
  });

  it('una categoria inexistente no tiene temas', () => {
    abrir('99');
    expect(c.categoria()).toBeUndefined();
    expect(c.temas()).toEqual([]);
  });

  it('busca el autor y cuenta los comentarios visibles', () => {
    abrir('1');
    expect(c.nombreAutor(3)).toBe('Matias Soto');
    expect(c.nombreAutor(99)).toBe('Usuario eliminado');
    expect(c.cantidadComentarios(1)).toBe(2);
    expect(c.cantidadComentarios(5)).toBe(1);
  });
});
