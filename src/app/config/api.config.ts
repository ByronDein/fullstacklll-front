import { InjectionToken } from '@angular/core';

// Direccion de un microservicio segun donde se abra la aplicacion:
// - en el PC (localhost) se llama directo al puerto del servicio (CORS habilitado en el backend)
// - en la nube (EC2) Nginx expone cada servicio bajo /api/<servicio>/ en el mismo dominio del front
export function urlApi(servicio: 'usuarios-service' | 'foro-service', puerto: number, host: string = location.hostname): string {
  const local = host === 'localhost' || host === '127.0.0.1';
  return local ? `http://localhost:${puerto}` : `/api/${servicio}`;
}

// Direcciones de los microservicios (Spring Boot). En las pruebas se pueden reemplazar.
export const API_USUARIOS = new InjectionToken<string>('API_USUARIOS', {
  providedIn: 'root',
  factory: () => urlApi('usuarios-service', 8081),
});

export const API_FORO = new InjectionToken<string>('API_FORO', {
  providedIn: 'root',
  factory: () => urlApi('foro-service', 8082),
});
