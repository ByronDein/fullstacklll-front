import { ForoMemoriaRepository } from './foro-memoria.repository';

describe('ForoMemoriaRepository', () => {
  let repo: ForoMemoriaRepository;

  beforeEach(() => {
    repo = new ForoMemoriaRepository();
  });

  it('parte con las 5 categorias, los temas y los comentarios de ejemplo', async () => {
    await repo.cargar();
    expect(repo.categorias().length).toBe(5);
    expect(repo.temas().length).toBe(8);
    expect(repo.comentarios().length).toBe(11);
  });

  describe('temas', () => {
    it('crea un tema con el texto limpio y sin banear', async () => {
      const tema = await repo.crearTema({ titulo: '  Hola foro ', contenido: ' Contenido de prueba ', autorId: 3, categoriaId: 1 });
      expect(tema.id).toBe(9);
      expect(tema.titulo).toBe('Hola foro');
      expect(tema.contenido).toBe('Contenido de prueba');
      expect(tema.baneado).toBeFalse();
      expect(repo.temas().length).toBe(9);
    });

    it('al eliminar un tema tambien elimina sus comentarios', async () => {
      await repo.eliminarTema(1);
      expect(repo.temas().some((t) => t.id === 1)).toBeFalse();
      expect(repo.comentarios().some((c) => c.temaId === 1)).toBeFalse();
      expect(repo.comentarios().length).toBe(9);
    });

    it('banea un tema con su motivo y luego lo restaura', async () => {
      await repo.moderarTema(1, true, '  Spam  ');
      expect(repo.temas().find((t) => t.id === 1)).toEqual(jasmine.objectContaining({ baneado: true, motivoBan: 'Spam' }));
      await repo.moderarTema(1, false, 'ignorado');
      expect(repo.temas().find((t) => t.id === 1)).toEqual(jasmine.objectContaining({ baneado: false, motivoBan: '' }));
    });
  });

  describe('comentarios', () => {
    it('crea un comentario', async () => {
      const comentario = await repo.crearComentario({ temaId: 1, autorId: 2, contenido: '  Buen tema ' });
      expect(comentario.id).toBe(12);
      expect(comentario.contenido).toBe('Buen tema');
      expect(repo.comentarios().length).toBe(12);
    });

    it('elimina un comentario', async () => {
      await repo.eliminarComentario(1);
      expect(repo.comentarios().some((c) => c.id === 1)).toBeFalse();
    });

    it('banea un comentario y lo restaura', async () => {
      await repo.moderarComentario(1, true, 'Ofensivo');
      expect(repo.comentarios().find((c) => c.id === 1)).toEqual(jasmine.objectContaining({ baneado: true, motivoBan: 'Ofensivo' }));
      await repo.moderarComentario(1, false, '');
      expect(repo.comentarios().find((c) => c.id === 1)?.baneado).toBeFalse();
    });
  });
});
