import { Signal } from '@angular/core';
import { RolNombre, Usuario } from '../models/modelos';

// PATRON REPOSITORY
// Esta clase abstracta define QUE se puede hacer con los usuarios, sin decir DONDE se guardan.
// Hay dos implementaciones: UsuarioHttpRepository (consume usuarios-service) y
// UsuarioMemoriaRepository (un arreglo en memoria). Se elige en app.config.ts.
// Las escrituras son asincronas (Promise) y fallan con un Error cuyo mensaje se muestra al usuario.
export abstract class UsuarioRepository {
  abstract readonly usuarios: Signal<Usuario[]>;

  abstract cargar(): Promise<void>;
  abstract buscarPorId(id: number): Usuario | undefined;
  abstract buscarPorCorreo(correo: string): Usuario | undefined;
  abstract autenticar(correo: string, clave: string): Promise<Usuario>;
  abstract crear(datos: { nombre: string; correo: string; clave: string; rol: RolNombre }): Promise<Usuario>;
  abstract actualizar(id: number, cambios: Partial<Usuario>): Promise<void>;
  abstract eliminar(id: number): Promise<void>;
}
