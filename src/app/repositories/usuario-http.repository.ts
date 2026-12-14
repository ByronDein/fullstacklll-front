import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { API_USUARIOS } from '../config/api.config';
import { RolNombre, Usuario } from '../models/modelos';
import { aFecha, extraerLista, mensajeError } from '../utils/http';
import { UsuarioRepository } from './usuario.repository';

// Lo que devuelve usuarios-service (la clave nunca viaja de vuelta)
interface UsuarioDto {
  id: number;
  nombre: string;
  correo: string;
  activo: boolean;
  fechaRegistro: string;
  biografia?: string | null;
  rol?: { id: number; nombre: string };
}

interface RolDto {
  id: number;
  nombre: string;
}

// Implementacion que consume el microservicio usuarios-service
@Injectable()
export class UsuarioHttpRepository extends UsuarioRepository {
  private readonly http = inject(HttpClient);
  private readonly url = inject(API_USUARIOS);

  private readonly lista = signal<Usuario[]>([]);
  private readonly idsRol = new Map<string, number>();

  readonly usuarios = this.lista.asReadonly();

  async cargar(): Promise<void> {
    try {
      const [roles, usuarios] = await Promise.all([
        firstValueFrom(this.http.get<unknown>(`${this.url}/roles`)),
        firstValueFrom(this.http.get<unknown>(`${this.url}/usuarios`)),
      ]);
      extraerLista<RolDto>(roles).forEach((r) => this.idsRol.set(r.nombre, r.id));
      this.lista.set(extraerLista<UsuarioDto>(usuarios).map((u) => this.aUsuario(u)));
    } catch (error) {
      throw new Error(mensajeError(error));
    }
  }

  buscarPorId(id: number): Usuario | undefined {
    return this.lista().find((u) => u.id === id);
  }

  buscarPorCorreo(correo: string): Usuario | undefined {
    return this.lista().find((u) => u.correo.toLowerCase() === correo.trim().toLowerCase());
  }

  async autenticar(correo: string, clave: string): Promise<Usuario> {
    try {
      const dto = await firstValueFrom(
        this.http.post<UsuarioDto>(`${this.url}/usuarios/login`, { correo: correo.trim(), clave }),
      );
      const usuario = this.aUsuario(dto);
      this.guardarEnCache(usuario);
      return usuario;
    } catch (error) {
      throw new Error(mensajeError(error));
    }
  }

  async crear(datos: { nombre: string; correo: string; clave: string; rol: RolNombre }): Promise<Usuario> {
    try {
      const dto = await firstValueFrom(
        this.http.post<UsuarioDto>(`${this.url}/usuarios`, {
          nombre: datos.nombre.trim(),
          correo: datos.correo.trim().toLowerCase(),
          clave: datos.clave,
          biografia: '',
          rol: this.rolPorNombre(datos.rol),
        }),
      );
      const usuario = this.aUsuario(dto);
      this.guardarEnCache(usuario);
      return usuario;
    } catch (error) {
      throw new Error(mensajeError(error));
    }
  }

  async actualizar(id: number, cambios: Partial<Usuario>): Promise<void> {
    const actual = this.buscarPorId(id);
    if (!actual) {
      throw new Error('El usuario no existe');
    }
    const nuevo = { ...actual, ...cambios };
    // la clave solo se envia cuando se quiere cambiar
    const cuerpo: Record<string, unknown> = {
      nombre: nuevo.nombre,
      correo: nuevo.correo,
      activo: nuevo.activo,
      biografia: nuevo.biografia,
      rol: this.rolPorNombre(nuevo.rol),
    };
    if (cambios.clave) {
      cuerpo['clave'] = cambios.clave;
    }
    try {
      const dto = await firstValueFrom(this.http.put<UsuarioDto>(`${this.url}/usuarios/${id}`, cuerpo));
      this.guardarEnCache(this.aUsuario(dto));
    } catch (error) {
      throw new Error(mensajeError(error));
    }
  }

  async eliminar(id: number): Promise<void> {
    try {
      await firstValueFrom(this.http.delete<void>(`${this.url}/usuarios/${id}`));
      this.lista.update((lista) => lista.filter((u) => u.id !== id));
    } catch (error) {
      throw new Error(mensajeError(error));
    }
  }

  private rolPorNombre(nombre: RolNombre): { id: number } | undefined {
    const id = this.idsRol.get(nombre);
    return id === undefined ? undefined : { id };
  }

  private guardarEnCache(usuario: Usuario): void {
    this.lista.update((lista) =>
      lista.some((u) => u.id === usuario.id)
        ? lista.map((u) => (u.id === usuario.id ? usuario : u))
        : [...lista, usuario],
    );
  }

  private aUsuario(dto: UsuarioDto): Usuario {
    return {
      id: dto.id,
      nombre: dto.nombre,
      correo: dto.correo,
      clave: '',
      rol: (dto.rol?.nombre as RolNombre) ?? 'USUARIO',
      activo: dto.activo,
      fechaRegistro: aFecha(dto.fechaRegistro),
      biografia: dto.biografia ?? '',
    };
  }
}
