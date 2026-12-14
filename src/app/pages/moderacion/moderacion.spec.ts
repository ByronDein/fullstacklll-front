import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ForoRepository } from '../../repositories/foro.repository';
import { proveedoresMemoria } from '../../testing/proveedores';
import { Moderacion } from './moderacion';

describe('Moderacion', () => {
  let fixture: ComponentFixture<Moderacion>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let c: any;
  let foro: ForoRepository;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: proveedoresMemoria() });
    foro = TestBed.inject(ForoRepository);
    fixture = TestBed.createComponent(Moderacion);
    c = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('cuenta los contenidos baneados', () => {
    expect(c.totalBaneados()).toBe(2);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('2 contenidos baneados');
  });

  describe('filtros', () => {
    it('muestra todos, solo activos o solo baneados', () => {
      expect(c.temas().length).toBe(8);
      expect(c.comentarios().length).toBe(11);
      c.filtro.set('baneados');
      expect(c.temas().length).toBe(1);
      expect(c.comentarios().length).toBe(1);
      c.filtro.set('activos');
      expect(c.temas().length).toBe(7);
      expect(c.comentarios().length).toBe(10);
    });

    it('ordena del mas reciente al mas antiguo', () => {
      expect(c.temas()[0].id).toBe(8);
    });

    it('cambia de pestana y cancela la seleccion', () => {
      c.iniciarBaneo('temas', 1, 'Tema');
      c.cambiarPestana('comentarios');
      expect(c.pestana()).toBe('comentarios');
      expect(c.seleccion()).toBeNull();
      fixture.detectChanges();
      expect((fixture.nativeElement as HTMLElement).textContent).toContain('Yo creo que gana el local');
    });
  });

  describe('nombres', () => {
    it('busca el autor y el titulo del tema', () => {
      expect(c.nombreAutor(3)).toBe('Matias Soto');
      expect(c.nombreAutor(99)).toBe('Usuario eliminado');
      expect(c.tituloTema(2)).toContain('Angular vs React');
      expect(c.tituloTema(99)).toBe('Tema eliminado');
    });
  });

  describe('banear', () => {
    it('pide el motivo antes de banear', () => {
      c.iniciarBaneo('temas', 1, 'Un tema');
      expect(c.seleccion()).toEqual({ tipo: 'temas', id: 1, titulo: 'Un tema' });
      fixture.detectChanges();
      expect((fixture.nativeElement as HTMLElement).textContent).toContain('Un tema');
    });

    it('no banea sin un motivo valido', async () => {
      c.iniciarBaneo('temas', 1, 'Un tema');
      c.formMotivo.setValue({ motivo: 'mal' });
      await c.confirmarBaneo();
      expect(c.formMotivo.touched).toBeTrue();
      expect(c.seleccion()).not.toBeNull();
      expect(foro.temas().find((t) => t.id === 1)?.baneado).toBeFalse();
    });

    it('no hace nada si no hay nada seleccionado', async () => {
      await c.confirmarBaneo();
      expect(c.totalBaneados()).toBe(2);
    });

    it('banea un tema', async () => {
      c.iniciarBaneo('temas', 1, 'Un tema');
      c.formMotivo.setValue({ motivo: 'Contenido ofensivo' });
      await c.confirmarBaneo();
      expect(foro.temas().find((t) => t.id === 1)).toEqual(jasmine.objectContaining({ baneado: true, motivoBan: 'Contenido ofensivo' }));
      expect(c.seleccion()).toBeNull();
      expect(c.totalBaneados()).toBe(3);
    });

    it('banea un comentario', async () => {
      c.iniciarBaneo('comentarios', 1, 'Un comentario');
      c.formMotivo.setValue({ motivo: 'Insultos graves' });
      await c.confirmarBaneo();
      expect(foro.comentarios().find((x) => x.id === 1)?.baneado).toBeTrue();
    });

    it('cancela el baneo', () => {
      c.iniciarBaneo('temas', 1, 'Un tema');
      c.cancelar();
      expect(c.seleccion()).toBeNull();
    });
  });

  describe('restaurar', () => {
    it('restaura un tema baneado', async () => {
      await c.restaurar('temas', 8);
      expect(foro.temas().find((t) => t.id === 8)?.baneado).toBeFalse();
    });

    it('restaura un comentario baneado', async () => {
      await c.restaurar('comentarios', 8);
      expect(foro.comentarios().find((x) => x.id === 8)?.baneado).toBeFalse();
    });
  });

  describe('errores del servidor', () => {
    it('muestra el mensaje si falla al banear', async () => {
      spyOn(foro, 'moderarTema').and.rejectWith(new Error('No se pudo moderar'));
      c.iniciarBaneo('temas', 1, 'Un tema');
      c.formMotivo.setValue({ motivo: 'Contenido ofensivo' });
      await c.confirmarBaneo();
      expect(c.error()).toBe('No se pudo moderar');
      fixture.detectChanges();
      expect((fixture.nativeElement as HTMLElement).querySelector('.alert-danger')?.textContent).toContain('No se pudo moderar');
    });

    it('usa un mensaje generico si el error no es un Error', async () => {
      spyOn(foro, 'moderarComentario').and.rejectWith('x');
      await c.restaurar('comentarios', 8);
      expect(c.error()).toBe('Ocurrió un error inesperado');
    });
  });
});
