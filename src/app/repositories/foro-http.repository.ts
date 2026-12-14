import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { API_FORO } from '../config/api.config';
import { Categoria, Comentario, Tema } from '../models/modelos';
import { aFecha, extraerLista, mensajeError } from '../utils/http';
import { ForoRepository } from './foro.repository';

// Lo que devuelve foro-service
interface CategoriaDto {
  id: number;
  nombre: string;
  descripcion: string;
}

interface TemaDto {
  id: number;
  titulo: string;
  contenido: string;
  autorId: number;
  fechaCreacion: string;
  baneado?: boolean;
  motivoBan?: string | null;
  categoria: { id: number };
}

interface ComentarioDto {
  id: number;
  temaId: number;
  autorId: number;
  contenido: string;
  fechaCreacion: string;
  baneado?: boolean;
  motivoBan?: string | null;
}

// El backend no guarda icono ni color: se asignan en el front segun el nombre de la categoria
const ESTILOS: Record<string, { icono: string; color: string }> = {
  tecnologia: { icono: 'bi-cpu', color: '#4f46e5' },
  videojuegos: { icono: 'bi-controller', color: '#e11d48' },
  deportes: { icono: 'bi-trophy', color: '#16a34a' },
  musica: { icono: 'bi-music-note-beamed', color: '#d97706' },
  'cine y series': { icono: 'bi-film', color: '#0891b2' },
};
const ESTILO_POR_DEFECTO = { icono: 'bi-chat-dots', color: '#6b7280' };

export function estiloCategoria(nombre: string): { icono: string; color: string } {
  const clave = nombre
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
  return ESTILOS[clave] ?? ESTILO_POR_DEFECTO;
}

// Implementacion que consume el microservicio foro-service
@Injectable()
export class ForoHttpRepository extends ForoRepository {
  private readonly http = inject(HttpClient);
  private readonly url = inject(API_FORO);

  private readonly listaCategorias = signal<Categoria[]>([]);
  private readonly listaTemas = signal<Tema[]>([]);
  private readonly listaComentarios = signal<Comentario[]>([]);

  readonly categorias = this.listaCategorias.asReadonly();
  readonly temas = this.listaTemas.asReadonly();
  readonly comentarios = this.listaComentarios.asReadonly();

  async cargar(): Promise<void> {
    try {
      const [categorias, temas, comentarios] = await Promise.all([
        firstValueFrom(this.http.get<unknown>(`${this.url}/categorias`)),
        firstValueFrom(this.http.get<unknown>(`${this.url}/temas`)),
        firstValueFrom(this.http.get<unknown>(`${this.url}/comentarios`)),
      ]);
      this.listaCategorias.set(extraerLista<CategoriaDto>(categorias).map((c) => this.aCategoria(c)));
      this.listaTemas.set(extraerLista<TemaDto>(temas).map((t) => this.aTema(t)));
      this.listaComentarios.set(extraerLista<ComentarioDto>(comentarios).map((c) => this.aComentario(c)));
    } catch (error) {
      throw new Error(mensajeError(error));
    }
  }

  async crearTema(datos: { titulo: string; contenido: string; autorId: number; categoriaId: number }): Promise<Tema> {
    try {
      const dto = await firstValueFrom(
        this.http.post<TemaDto>(`${this.url}/categorias/${datos.categoriaId}/temas`, {
          titulo: datos.titulo.trim(),
          contenido: datos.contenido.trim(),
          autorId: datos.autorId,
        }),
      );
      const tema = this.aTema(dto);
      this.listaTemas.update((lista) => [...lista, tema]);
      return tema;
    } catch (error) {
      throw new Error(mensajeError(error));
    }
  }

  async eliminarTema(id: number): Promise<void> {
    try {
      await firstValueFrom(this.http.delete<void>(`${this.url}/temas/${id}`));
      this.listaTemas.update((lista) => lista.filter((t) => t.id !== id));
      this.listaComentarios.update((lista) => lista.filter((c) => c.temaId !== id));
    } catch (error) {
      throw new Error(mensajeError(error));
    }
  }

  async moderarTema(id: number, baneado: boolean, motivo: string): Promise<void> {
    const tema = this.listaTemas().find((t) => t.id === id);
    if (!tema) {
      throw new Error('El tema no existe');
    }
    try {
      const dto = await firstValueFrom(
        this.http.put<TemaDto>(`${this.url}/temas/${id}`, {
          titulo: tema.titulo,
          contenido: tema.contenido,
          baneado,
          motivoBan: baneado ? motivo.trim() : '',
        }),
      );
      this.listaTemas.update((lista) => lista.map((t) => (t.id === id ? this.aTema(dto) : t)));
    } catch (error) {
      throw new Error(mensajeError(error));
    }
  }

  async crearComentario(datos: { temaId: number; autorId: number; contenido: string }): Promise<Comentario> {
    try {
      const dto = await firstValueFrom(
        this.http.post<ComentarioDto>(`${this.url}/temas/${datos.temaId}/comentarios`, {
          autorId: datos.autorId,
          contenido: datos.contenido.trim(),
        }),
      );
      const comentario = this.aComentario(dto);
      this.listaComentarios.update((lista) => [...lista, comentario]);
      return comentario;
    } catch (error) {
      throw new Error(mensajeError(error));
    }
  }

  async eliminarComentario(id: number): Promise<void> {
    try {
      await firstValueFrom(this.http.delete<void>(`${this.url}/comentarios/${id}`));
      this.listaComentarios.update((lista) => lista.filter((c) => c.id !== id));
    } catch (error) {
      throw new Error(mensajeError(error));
    }
  }

  async moderarComentario(id: number, baneado: boolean, motivo: string): Promise<void> {
    const comentario = this.listaComentarios().find((c) => c.id === id);
    if (!comentario) {
      throw new Error('El comentario no existe');
    }
    try {
      const dto = await firstValueFrom(
        this.http.put<ComentarioDto>(`${this.url}/comentarios/${id}`, {
          contenido: comentario.contenido,
          baneado,
          motivoBan: baneado ? motivo.trim() : '',
        }),
      );
      this.listaComentarios.update((lista) => lista.map((c) => (c.id === id ? this.aComentario(dto) : c)));
    } catch (error) {
      throw new Error(mensajeError(error));
    }
  }

  private aCategoria(dto: CategoriaDto): Categoria {
    return { id: dto.id, nombre: dto.nombre, descripcion: dto.descripcion ?? '', ...estiloCategoria(dto.nombre) };
  }

  private aTema(dto: TemaDto): Tema {
    return {
      id: dto.id,
      titulo: dto.titulo,
      contenido: dto.contenido,
      autorId: dto.autorId,
      categoriaId: dto.categoria.id,
      fecha: aFecha(dto.fechaCreacion),
      baneado: !!dto.baneado,
      motivoBan: dto.motivoBan ?? '',
    };
  }

  private aComentario(dto: ComentarioDto): Comentario {
    return {
      id: dto.id,
      temaId: dto.temaId,
      autorId: dto.autorId,
      contenido: dto.contenido,
      fecha: aFecha(dto.fechaCreacion),
      baneado: !!dto.baneado,
      motivoBan: dto.motivoBan ?? '',
    };
  }
}
