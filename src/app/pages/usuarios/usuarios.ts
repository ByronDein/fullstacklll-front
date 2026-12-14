import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RolNombre } from '../../models/modelos';
import { UsuarioRepository } from '../../repositories/usuario.repository';
import { AuthService } from '../../services/auth.service';
import { claseRol, colorAvatar, iniciales } from '../../utils/ui';

@Component({
  selector: 'app-usuarios',
  imports: [DatePipe],
  templateUrl: './usuarios.html',
})
export class Usuarios {
  private readonly repo = inject(UsuarioRepository);
  protected readonly auth = inject(AuthService);

  protected readonly usuarios = this.repo.usuarios;
  protected readonly roles: RolNombre[] = ['USUARIO', 'MODERADOR', 'ADMIN'];

  // id del usuario que se esta por eliminar (pide confirmacion)
  protected readonly porEliminar = signal<number | null>(null);
  protected readonly error = signal('');

  protected readonly claseRol = claseRol;
  protected readonly iniciales = iniciales;
  protected readonly colorAvatar = colorAvatar;

  protected async cambiarRol(id: number, evento: Event): Promise<void> {
    const rol = (evento.target as HTMLSelectElement).value as RolNombre;
    await this.ejecutar(() => this.repo.actualizar(id, { rol }));
  }

  protected async alternarActivo(id: number, activo: boolean): Promise<void> {
    await this.ejecutar(() => this.repo.actualizar(id, { activo: !activo }));
  }

  protected async confirmarEliminar(id: number): Promise<void> {
    this.porEliminar.set(null);
    await this.ejecutar(() => this.repo.eliminar(id));
  }

  // ejecuta una accion y muestra el error del servidor si falla
  private async ejecutar(accion: () => Promise<void>): Promise<void> {
    try {
      await accion();
      this.error.set('');
    } catch (error) {
      this.error.set(error instanceof Error ? error.message : 'Ocurrió un error inesperado');
    }
  }
}
