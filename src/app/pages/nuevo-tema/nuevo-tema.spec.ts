import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { ForoRepository } from '../../repositories/foro.repository';
import { CUENTA_USUARIO, iniciarSesion, proveedoresMemoria } from '../../testing/proveedores';
import { NuevoTema } from './nuevo-tema';

describe('NuevoTema', () => {
  let fixture: ComponentFixture<NuevoTema>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let c: any;
  let router: Router;
  let foro: ForoRepository;

  const datosValidos = { categoriaId: 2, titulo: 'Un titulo valido', contenido: 'Un contenido lo bastante largo' };

  beforeEach(async () => {
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: proveedoresMemoria() });
    await iniciarSesion(CUENTA_USUARIO);
    router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.resolveTo(true);
    foro = TestBed.inject(ForoRepository);
    fixture = TestBed.createComponent(NuevoTema);
    c = fixture.componentInstance;
  });

  afterEach(() => sessionStorage.clear());

  it('parte sin categoria elegida', () => {
    fixture.detectChanges();
    expect(c.form.controls.categoriaId.value).toBe(0);
    expect(c.form.controls.categoriaId.hasError('min')).toBeTrue();
    expect(c.categorias().length).toBe(5);
  });

  it('toma la categoria desde la URL', () => {
    fixture.componentRef.setInput('categoria', '3');
    fixture.detectChanges();
    expect(c.form.controls.categoriaId.value).toBe(3);
  });

  it('valida titulo y contenido', () => {
    c.form.controls.titulo.setValue('abc');
    c.form.controls.contenido.setValue('corto');
    expect(c.form.controls.titulo.hasError('minlength')).toBeTrue();
    expect(c.form.controls.contenido.hasError('minlength')).toBeTrue();
    c.form.controls.titulo.setValue('a'.repeat(101));
    expect(c.form.controls.titulo.hasError('maxlength')).toBeTrue();
  });

  it('no publica si el formulario es invalido', async () => {
    await c.publicar();
    expect(c.form.touched).toBeTrue();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('publica el tema y va a su pagina', async () => {
    c.form.setValue(datosValidos);
    await c.publicar();
    expect(foro.temas().length).toBe(9);
    expect(foro.temas().at(-1)).toEqual(jasmine.objectContaining({ autorId: 3, categoriaId: 2, titulo: 'Un titulo valido' }));
    expect(router.navigate).toHaveBeenCalledWith(['/tema', 9]);
  });

  it('muestra el error si no se pudo publicar', async () => {
    spyOn(foro, 'crearTema').and.rejectWith(new Error('Servidor caido'));
    c.form.setValue(datosValidos);
    await c.publicar();
    expect(c.error()).toBe('Servidor caido');
    expect(router.navigate).not.toHaveBeenCalled();
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('.alert-danger')?.textContent).toContain('Servidor caido');
  });

  it('usa un mensaje generico si el error no es un Error', async () => {
    spyOn(foro, 'crearTema').and.rejectWith('x');
    c.form.setValue(datosValidos);
    await c.publicar();
    expect(c.error()).toBe('Ocurrió un error inesperado');
  });
});
