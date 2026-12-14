import { Signal } from '@angular/core';
import { Categoria, Comentario, Tema } from '../models/modelos';

// PATRON REPOSITORY (parte del foro). Mismo concepto que UsuarioRepository:
// ForoHttpRepository consume foro-service y ForoMemoriaRepository usa arreglos en memoria.
export abstract class ForoRepository {
  abstract readonly categorias: Signal<Categoria[]>;
  abstract readonly temas: Signal<Tema[]>;
  abstract readonly comentarios: Signal<Comentario[]>;

  abstract cargar(): Promise<void>;

  abstract crearTema(datos: { titulo: string; contenido: string; autorId: number; categoriaId: number }): Promise<Tema>;
  abstract eliminarTema(id: number): Promise<void>;
  abstract moderarTema(id: number, baneado: boolean, motivo: string): Promise<void>;

  abstract crearComentario(datos: { temaId: number; autorId: number; contenido: string }): Promise<Comentario>;
  abstract eliminarComentario(id: number): Promise<void>;
  abstract moderarComentario(id: number, baneado: boolean, motivo: string): Promise<void>;
}
