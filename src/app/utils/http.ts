import { HttpErrorResponse } from '@angular/common/http';

// Los endpoints con HATEOAS devuelven { _embedded: { xxxList: [...] } } y los demas un arreglo simple.
// Esta funcion saca la lista en ambos casos (y devuelve [] si la coleccion viene vacia).
export function extraerLista<T>(respuesta: unknown): T[] {
  if (Array.isArray(respuesta)) {
    return respuesta as T[];
  }
  const embebido = (respuesta as { _embedded?: Record<string, unknown> } | null)?._embedded;
  if (!embebido) {
    return [];
  }
  const primera = Object.values(embebido)[0];
  return Array.isArray(primera) ? (primera as T[]) : [];
}

// "2026-11-24" (LocalDate) se interpreta a medianoche local para que no se corra un dia.
export function aFecha(valor: string | null | undefined): Date {
  if (!valor) {
    return new Date();
  }
  return new Date(valor.length === 10 ? `${valor}T00:00:00` : valor);
}

// Convierte un error del backend en un mensaje legible para el usuario.
export function mensajeError(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) {
      return 'No se pudo conectar con el servidor. Revisa que los microservicios estén encendidos';
    }
    const cuerpo = error.error as { message?: string; errors?: Record<string, string> } | null;
    if (cuerpo?.errors) {
      return Object.values(cuerpo.errors).join('. ');
    }
    if (cuerpo?.message) {
      return cuerpo.message;
    }
    return `Error ${error.status} al comunicarse con el servidor`;
  }
  return error instanceof Error ? error.message : 'Ocurrió un error inesperado';
}
