import { provideHttpClient, withFetch } from '@angular/common/http';
import { ApplicationConfig, inject, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { routes } from './app.routes';
import { ForoHttpRepository } from './repositories/foro-http.repository';
import { ForoRepository } from './repositories/foro.repository';
import { UsuarioHttpRepository } from './repositories/usuario-http.repository';
import { UsuarioRepository } from './repositories/usuario.repository';

// Carga los datos desde el backend antes de mostrar la app (si el backend esta apagado, igual abre)
export async function cargarDatosIniciales(): Promise<void> {
  const usuarios = inject(UsuarioRepository);
  const foro = inject(ForoRepository);
  await Promise.allSettled([usuarios.cargar(), foro.cargar()]);
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding()),
    provideHttpClient(withFetch()),

    // PATRON REPOSITORY: aqui se elige donde viven los datos.
    // Http = consume los microservicios. Para volver a arreglos en memoria basta cambiar
    // useClass por UsuarioMemoriaRepository / ForoMemoriaRepository.
    { provide: UsuarioRepository, useClass: UsuarioHttpRepository },
    { provide: ForoRepository, useClass: ForoHttpRepository },

    provideAppInitializer(cargarDatosIniciales),
  ],
};
