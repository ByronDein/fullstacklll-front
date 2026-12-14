import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ForoMemoriaRepository } from '../repositories/foro-memoria.repository';
import { ForoRepository } from '../repositories/foro.repository';
import { UsuarioMemoriaRepository } from '../repositories/usuario-memoria.repository';
import { UsuarioRepository } from '../repositories/usuario.repository';
import { AuthService } from '../services/auth.service';

// Ayudas para las pruebas: usan los repositorios en memoria (no necesitan backend)
export function proveedoresMemoria() {
  return [
    { provide: UsuarioRepository, useClass: UsuarioMemoriaRepository },
    { provide: ForoRepository, useClass: ForoMemoriaRepository },
    provideRouter([]),
  ];
}

export const CUENTA_ADMIN = { correo: 'byron@foro.cl', clave: 'admin123', id: 1 };
export const CUENTA_MODERADOR = { correo: 'camila@foro.cl', clave: 'mod123', id: 2 };
export const CUENTA_USUARIO = { correo: 'matias@foro.cl', clave: 'user123', id: 3 };

export async function iniciarSesion(cuenta: { correo: string; clave: string }): Promise<void> {
  await TestBed.inject(AuthService).login(cuenta.correo, cuenta.clave);
}
