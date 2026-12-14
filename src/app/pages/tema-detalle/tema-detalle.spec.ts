import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { ForoRepository } from '../../repositories/foro.repository';
import { CUENTA_ADMIN, CUENTA_USUARIO, iniciarSesion, proveedoresMemoria } from '../../testing/proveedores';
import { TemaDetalle } from './tema-detalle';

describe('TemaDetalle', () => {
  let fixture: ComponentFixture<TemaDetalle>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let c: any;
  let router: Router;
  let foro: ForoRepository;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: proveedoresMemoria() });
    router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.resolveTo(true);
    foro = TestBed.inject(ForoRepository);
  });

  afterEach(() => sessionStorage.clear());

  async function crear(id: string, cuenta = CUENTA_USUARIO): Promise<void> {
    await iniciarSesion(cuenta);
    fixture = TestBed.createComponent(TemaDetalle);
    fixture.componentRef.setInput('id', id);
    c = fixture.componentInstance;
    fixture.detectChanges();
  }

  const texto = () => (fixture.nativeElement as HTMLElement).textContent ?? '';

  describe('contenido', () => {
    it('muestra el tema, su categoria y sus comentarios en orden', async () => {
      await crear('1');
      expect(c.tema().titulo).toContain('mejor lenguaje');
      expect(c.categoria().nombre).toBe('Tecnología');
      expect(c.comentarios().map((x: { id: number }) => x.id)).toEqual([1, 2]);
      expect(texto()).toContain('Yo te recomiendo Java');
    });

    it('si el tema no existe no hay tema ni categoria', async () => {
      await crear('99');
      expect(c.tema()).toBeUndefined();
      expect(c.categoria()).toBeUndefined();
      expect(c.comentarios()).toEqual([]);
    });

    it('busca el autor de un comentario', async () => {
      await crear('1');
      expect(c.autor(1)?.nombre).toBe('Byron Gonzalez');
      expect(c.autor(99)).toBeUndefined();
    });
  });

  describe('permisos para borrar', () => {
    it('el autor puede borrar lo suyo pero no lo ajeno', async () => {
      await crear('1');
      expect(c.puedeBorrar(3)).toBeTrue();
      expect(c.puedeBorrar(1)).toBeFalse();
    });

    it('el administrador puede borrar todo', async () => {
      await crear('1', CUENTA_ADMIN);
      expect(c.puedeBorrar(3)).toBeTrue();
    });
  });

  describe('comentar', () => {
    it('no publica un comentario invalido', async () => {
      await crear('1');
      await c.comentar();
      expect(c.formComentario.touched).toBeTrue();
      expect(foro.comentarios().length).toBe(11);
    });

    it('publica el comentario y limpia el formulario', async () => {
      await crear('1');
      c.formComentario.setValue({ contenido: 'Muy buen aporte' });
      await c.comentar();
      expect(foro.comentarios().length).toBe(12);
      expect(c.formComentario.getRawValue().contenido).toBe('');
      expect(c.error()).toBe('');
    });

    it('no hace nada si el tema no existe', async () => {
      await crear('99');
      c.formComentario.setValue({ contenido: 'Muy buen aporte' });
      await c.comentar();
      expect(foro.comentarios().length).toBe(11);
    });

    it('muestra el error del servidor', async () => {
      await crear('1');
      spyOn(foro, 'crearComentario').and.rejectWith(new Error('No se pudo comentar'));
      c.formComentario.setValue({ contenido: 'Muy buen aporte' });
      await c.comentar();
      expect(c.error()).toBe('No se pudo comentar');
      fixture.detectChanges();
      expect(texto()).toContain('No se pudo comentar');
    });

    it('usa un mensaje generico si el error no es un Error', async () => {
      await crear('1');
      spyOn(foro, 'eliminarComentario').and.rejectWith('x');
      await c.borrarComentario(1);
      expect(c.error()).toBe('Ocurrió un error inesperado');
    });
  });

  describe('borrar', () => {
    it('borra un comentario', async () => {
      await crear('1');
      await c.borrarComentario(1);
      expect(foro.comentarios().some((x) => x.id === 1)).toBeFalse();
    });

    it('borra el tema y vuelve a su categoria', async () => {
      await crear('1');
      await c.borrarTema();
      expect(foro.temas().some((t) => t.id === 1)).toBeFalse();
      expect(router.navigate).toHaveBeenCalledWith(['/categoria', 1]);
    });

    it('no hace nada si el tema no existe', async () => {
      await crear('99');
      await c.borrarTema();
      expect(router.navigate).not.toHaveBeenCalled();
    });
  });
});
