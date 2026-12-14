import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { estiloCategoria, ForoHttpRepository } from './foro-http.repository';

const URL = 'http://localhost:8082';

const CATEGORIAS = [
  { id: 1, nombre: 'Tecnologia', descripcion: 'Programacion' },
  { id: 5, nombre: 'Cine y Series', descripcion: null },
];
const TEMAS = [
  { id: 1, titulo: 'Tema uno', contenido: 'Contenido uno', autorId: 3, fechaCreacion: '2026-11-10T09:00:00', baneado: false, motivoBan: null, categoria: { id: 1 } },
  { id: 2, titulo: 'Tema dos', contenido: 'Contenido dos', autorId: 2, fechaCreacion: '2026-11-11T09:00:00', baneado: true, motivoBan: 'Spam', categoria: { id: 5 } },
];
const COMENTARIOS = [
  { id: 1, temaId: 1, autorId: 1, contenido: 'Comentario uno', fechaCreacion: '2026-11-10T10:00:00', baneado: false, motivoBan: null },
  { id: 2, temaId: 2, autorId: 3, contenido: 'Comentario dos', fechaCreacion: '2026-11-11T10:00:00' },
];

describe('ForoHttpRepository', () => {
  let repo: ForoHttpRepository;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [ForoHttpRepository, provideHttpClient(), provideHttpClientTesting()] });
    repo = TestBed.inject(ForoHttpRepository);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  async function cargarDatos(): Promise<void> {
    const carga = repo.cargar();
    http.expectOne(`${URL}/categorias`).flush({ _embedded: { categoriaList: CATEGORIAS } });
    http.expectOne(`${URL}/temas`).flush({ _embedded: { temaList: TEMAS } });
    http.expectOne(`${URL}/comentarios`).flush(COMENTARIOS);
    await carga;
  }

  describe('estiloCategoria', () => {
    it('asigna icono y color segun el nombre, sin importar tildes', () => {
      expect(estiloCategoria('Tecnología').icono).toBe('bi-cpu');
      expect(estiloCategoria('  MUSICA ').icono).toBe('bi-music-note-beamed');
      expect(estiloCategoria('Cine y Series').icono).toBe('bi-film');
    });

    it('usa un estilo por defecto para categorias nuevas', () => {
      expect(estiloCategoria('Cocina').icono).toBe('bi-chat-dots');
    });
  });

  describe('cargar', () => {
    it('convierte categorias, temas y comentarios', async () => {
      await cargarDatos();
      expect(repo.categorias().length).toBe(2);
      expect(repo.categorias()[0].icono).toBe('bi-cpu');
      expect(repo.categorias()[1].descripcion).toBe('');
      expect(repo.temas()[0]).toEqual(jasmine.objectContaining({ categoriaId: 1, baneado: false, motivoBan: '' }));
      expect(repo.temas()[0].fecha.getHours()).toBe(9);
      expect(repo.temas()[1]).toEqual(jasmine.objectContaining({ baneado: true, motivoBan: 'Spam' }));
      expect(repo.comentarios()[1]).toEqual(jasmine.objectContaining({ temaId: 2, baneado: false, motivoBan: '' }));
    });

    it('falla con un mensaje claro si el backend no responde', async () => {
      const carga = repo.cargar();
      http.expectOne(`${URL}/categorias`).error(new ProgressEvent('error'));
      http.expectOne(`${URL}/temas`).error(new ProgressEvent('error'));
      http.expectOne(`${URL}/comentarios`).error(new ProgressEvent('error'));
      await expectAsync(carga).toBeRejectedWithError(/No se pudo conectar/);
    });
  });

  describe('temas', () => {
    it('crea un tema dentro de su categoria', async () => {
      await cargarDatos();
      const crear = repo.crearTema({ titulo: ' Nuevo ', contenido: ' Contenido nuevo ', autorId: 3, categoriaId: 5 });
      const req = http.expectOne(`${URL}/categorias/5/temas`);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({ titulo: 'Nuevo', contenido: 'Contenido nuevo', autorId: 3 });
      req.flush({ ...TEMAS[0], id: 7, titulo: 'Nuevo', categoria: { id: 5 } }, { status: 201, statusText: 'Created' });
      const tema = await crear;
      expect(tema.id).toBe(7);
      expect(repo.temas().length).toBe(3);
    });

    it('informa si el autor no existe', async () => {
      const crear = repo.crearTema({ titulo: 'Nuevo', contenido: 'Contenido', autorId: 99, categoriaId: 1 });
      http.expectOne(`${URL}/categorias/1/temas`).flush({ message: 'No existe el usuario (autor) con el id: 99' }, { status: 404, statusText: 'Not Found' });
      await expectAsync(crear).toBeRejectedWithError(/No existe el usuario/);
    });

    it('elimina el tema y sus comentarios del cache', async () => {
      await cargarDatos();
      const eliminar = repo.eliminarTema(1);
      const req = http.expectOne(`${URL}/temas/1`);
      expect(req.request.method).toBe('DELETE');
      req.flush(null, { status: 204, statusText: 'No Content' });
      await eliminar;
      expect(repo.temas().some((t) => t.id === 1)).toBeFalse();
      expect(repo.comentarios().some((c) => c.temaId === 1)).toBeFalse();
    });

    it('informa si no se pudo eliminar', async () => {
      const eliminar = repo.eliminarTema(99);
      http.expectOne(`${URL}/temas/99`).flush({ message: 'No existe' }, { status: 404, statusText: 'Not Found' });
      await expectAsync(eliminar).toBeRejectedWithError('No existe');
    });

    it('banea un tema enviando el motivo', async () => {
      await cargarDatos();
      const moderar = repo.moderarTema(1, true, '  Spam  ');
      const req = http.expectOne(`${URL}/temas/1`);
      expect(req.request.method).toBe('PUT');
      expect(req.request.body).toEqual({ titulo: 'Tema uno', contenido: 'Contenido uno', baneado: true, motivoBan: 'Spam' });
      req.flush({ ...TEMAS[0], baneado: true, motivoBan: 'Spam' });
      await moderar;
      expect(repo.temas()[0]).toEqual(jasmine.objectContaining({ baneado: true, motivoBan: 'Spam' }));
    });

    it('restaura un tema sin motivo', async () => {
      await cargarDatos();
      const moderar = repo.moderarTema(2, false, 'ignorado');
      const req = http.expectOne(`${URL}/temas/2`);
      expect(req.request.body.motivoBan).toBe('');
      req.flush({ ...TEMAS[1], baneado: false, motivoBan: '' });
      await moderar;
      expect(repo.temas()[1].baneado).toBeFalse();
    });

    it('falla si el tema no esta en el cache o el backend rechaza', async () => {
      await expectAsync(repo.moderarTema(99, true, 'x')).toBeRejectedWithError('El tema no existe');
      await cargarDatos();
      const moderar = repo.moderarTema(1, true, 'Spam');
      http.expectOne(`${URL}/temas/1`).flush({ message: 'Error' }, { status: 400, statusText: 'Bad Request' });
      await expectAsync(moderar).toBeRejectedWithError('Error');
    });
  });

  describe('comentarios', () => {
    it('crea un comentario en el tema', async () => {
      await cargarDatos();
      const crear = repo.crearComentario({ temaId: 1, autorId: 2, contenido: ' Muy bueno ' });
      const req = http.expectOne(`${URL}/temas/1/comentarios`);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({ autorId: 2, contenido: 'Muy bueno' });
      req.flush({ ...COMENTARIOS[0], id: 8, contenido: 'Muy bueno' }, { status: 201, statusText: 'Created' });
      expect((await crear).id).toBe(8);
      expect(repo.comentarios().length).toBe(3);
    });

    it('informa el error al comentar', async () => {
      const crear = repo.crearComentario({ temaId: 99, autorId: 2, contenido: 'x' });
      http.expectOne(`${URL}/temas/99/comentarios`).flush({ message: 'No se encontro el Tema' }, { status: 404, statusText: 'Not Found' });
      await expectAsync(crear).toBeRejectedWithError(/No se encontro el Tema/);
    });

    it('elimina un comentario', async () => {
      await cargarDatos();
      const eliminar = repo.eliminarComentario(1);
      http.expectOne(`${URL}/comentarios/1`).flush(null, { status: 204, statusText: 'No Content' });
      await eliminar;
      expect(repo.comentarios().some((c) => c.id === 1)).toBeFalse();
    });

    it('informa si no se pudo eliminar el comentario', async () => {
      const eliminar = repo.eliminarComentario(99);
      http.expectOne(`${URL}/comentarios/99`).flush({ message: 'No existe' }, { status: 404, statusText: 'Not Found' });
      await expectAsync(eliminar).toBeRejectedWithError('No existe');
    });

    it('banea un comentario enviando el motivo', async () => {
      await cargarDatos();
      const moderar = repo.moderarComentario(1, true, 'Ofensivo');
      const req = http.expectOne(`${URL}/comentarios/1`);
      expect(req.request.method).toBe('PUT');
      expect(req.request.body).toEqual({ contenido: 'Comentario uno', baneado: true, motivoBan: 'Ofensivo' });
      req.flush({ ...COMENTARIOS[0], baneado: true, motivoBan: 'Ofensivo' });
      await moderar;
      expect(repo.comentarios()[0]).toEqual(jasmine.objectContaining({ baneado: true, motivoBan: 'Ofensivo' }));
    });

    it('falla si el comentario no esta en el cache o el backend rechaza', async () => {
      await expectAsync(repo.moderarComentario(99, true, 'x')).toBeRejectedWithError('El comentario no existe');
      await cargarDatos();
      const moderar = repo.moderarComentario(1, true, 'x');
      http.expectOne(`${URL}/comentarios/1`).flush({ message: 'Error' }, { status: 400, statusText: 'Bad Request' });
      await expectAsync(moderar).toBeRejectedWithError('Error');
    });
  });
});
