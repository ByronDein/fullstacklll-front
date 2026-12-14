import { Injectable, signal } from '@angular/core';
import { RolNombre, Usuario } from '../models/modelos';
import { USUARIOS_INICIALES } from '../data/datos-iniciales';
import { UsuarioRepository } from './usuario.repository';

// Implementacion que guarda los usuarios en un arreglo en memoria
@Injectable()
export class UsuarioMemoriaRepository extends UsuarioRepository {
  private readonly lista = signal<Usuario[]>(USUARIOS_INICIALES.map((u) => ({ ...u })));
  private siguienteId = Math.max(...USUARIOS_INICIALES.map((u) => u.id)) + 1;

  readonly usuarios = this.lista.asReadonly();

  async cargar(): Promise<void> {
    // los datos ya estan en memoria
  }

  buscarPorId(id: number): Usuario | undefined {
    return this.lista().find((u) => u.id === id);
  }

  buscarPorCorreo(correo: string): Usuario | undefined {
    return this.lista().find((u) => u.correo.toLowerCase() === correo.trim().toLowerCase());
  }

  async autenticar(correo: string, clave: string): Promise<Usuario> {
    const usuario = this.buscarPorCorreo(correo);
    if (!usuario || usuario.clave !== clave) {
      throw new Error('Correo o contraseña incorrectos');
    }
    if (!usuario.activo) {
      throw new Error('Tu cuenta está desactivada. Contacta a un administrador');
    }
    return usuario;
  }

  async crear(datos: { nombre: string; correo: string; clave: string; rol: RolNombre }): Promise<Usuario> {
    if (this.buscarPorCorreo(datos.correo)) {
      throw new Error('Ya existe un usuario con ese correo');
    }
    const nuevo: Usuario = {
      id: this.siguienteId++,
      nombre: datos.nombre.trim(),
      correo: datos.correo.trim().toLowerCase(),
      clave: datos.clave,
      rol: datos.rol,
      activo: true,
      fechaRegistro: new Date(),
      biografia: '',
    };
    this.lista.update((lista) => [...lista, nuevo]);
    return nuevo;
  }

  async actualizar(id: number, cambios: Partial<Usuario>): Promise<void> {
    this.lista.update((lista) => lista.map((u) => (u.id === id ? { ...u, ...cambios, id } : u)));
  }

  async eliminar(id: number): Promise<void> {
    this.lista.update((lista) => lista.filter((u) => u.id !== id));
  }
}
