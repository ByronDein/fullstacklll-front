import { urlApi } from './api.config';

describe('urlApi', () => {
  it('en el PC llama directo al puerto del servicio', () => {
    expect(urlApi('usuarios-service', 8081, 'localhost')).toBe('http://localhost:8081');
    expect(urlApi('foro-service', 8082, '127.0.0.1')).toBe('http://localhost:8082');
  });

  it('en la nube usa la ruta de Nginx del mismo dominio', () => {
    expect(urlApi('usuarios-service', 8081, '3.85.10.20')).toBe('/api/usuarios-service');
    expect(urlApi('foro-service', 8082, 'ec2-3-85-10-20.compute-1.amazonaws.com')).toBe('/api/foro-service');
  });

  it('toma el host de la pagina por defecto (en las pruebas es localhost)', () => {
    expect(urlApi('foro-service', 8082)).toBe('http://localhost:8082');
  });
});
