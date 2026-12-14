import { HttpErrorResponse } from '@angular/common/http';
import { aFecha, extraerLista, mensajeError } from './http';

describe('utils/http', () => {
  describe('extraerLista', () => {
    it('devuelve el mismo arreglo si ya es una lista', () => {
      expect(extraerLista<number>([1, 2, 3])).toEqual([1, 2, 3]);
    });

    it('saca la lista de una respuesta HATEOAS', () => {
      expect(extraerLista<number>({ _embedded: { temaList: [1, 2] } })).toEqual([1, 2]);
    });

    it('devuelve vacio si la coleccion viene vacia o la respuesta es invalida', () => {
      expect(extraerLista({})).toEqual([]);
      expect(extraerLista(null)).toEqual([]);
      expect(extraerLista({ _embedded: { temaList: 'no es lista' } })).toEqual([]);
    });
  });

  describe('aFecha', () => {
    it('interpreta una fecha sin hora a medianoche local', () => {
      const fecha = aFecha('2026-11-02');
      expect(fecha.getDate()).toBe(2);
      expect(fecha.getMonth()).toBe(10);
      expect(fecha.getHours()).toBe(0);
    });

    it('interpreta fecha y hora', () => {
      expect(aFecha('2026-11-02T10:30:00').getHours()).toBe(10);
    });

    it('usa la fecha actual si no hay valor', () => {
      expect(aFecha(null)).toBeInstanceOf(Date);
      expect(aFecha(undefined)).toBeInstanceOf(Date);
    });
  });

  describe('mensajeError', () => {
    it('avisa cuando no hay conexion', () => {
      const error = new HttpErrorResponse({ status: 0 });
      expect(mensajeError(error)).toContain('No se pudo conectar');
    });

    it('une los errores de validacion del backend', () => {
      const error = new HttpErrorResponse({ status: 400, error: { errors: { nombre: 'Falta nombre', correo: 'Correo invalido' } } });
      expect(mensajeError(error)).toBe('Falta nombre. Correo invalido');
    });

    it('usa el mensaje del backend', () => {
      const error = new HttpErrorResponse({ status: 401, error: { message: 'Correo o clave incorrectos' } });
      expect(mensajeError(error)).toBe('Correo o clave incorrectos');
    });

    it('muestra el codigo cuando no hay detalle', () => {
      const error = new HttpErrorResponse({ status: 500 });
      expect(mensajeError(error)).toBe('Error 500 al comunicarse con el servidor');
    });

    it('maneja errores que no son HTTP', () => {
      expect(mensajeError(new Error('boom'))).toBe('boom');
      expect(mensajeError('texto')).toBe('Ocurrió un error inesperado');
    });
  });
});
