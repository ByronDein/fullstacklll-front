import { InjectionToken } from '@angular/core';

// Direcciones de los microservicios (Spring Boot). En las pruebas se pueden reemplazar.
export const API_USUARIOS = new InjectionToken<string>('API_USUARIOS', {
  providedIn: 'root',
  factory: () => 'http://localhost:8081',
});

export const API_FORO = new InjectionToken<string>('API_FORO', {
  providedIn: 'root',
  factory: () => 'http://localhost:8082',
});
