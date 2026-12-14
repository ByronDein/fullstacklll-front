import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { UsuarioHttpRepository } from './usuario-http.repository';

const URL = 'http://localhost:8081';

const DTO_ADMIN = {
  id: 1,
  nombre: 'Byron Gonzalez',
  correo: 'byron@foro.cl',
  biografia: null,
  activo: true,
  fechaRegistro: '2026-11-02',
  rol: { id: 3, nombre: 'ADMIN' },
};
const DTO_USUARIO = { ...DTO_ADMIN, id: 3, nombre: 'Matias Soto', correo: 'matias@foro.cl', biografia: 'Hola', rol: { id: 1, nombre: 'USUARIO' } };

describe('UsuarioHttpRepository', () => {
  let repo: UsuarioHttpRepository;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [UsuarioHttpRepository, provideHttpClient(), provideHttpClientTesting()],
    });
    repo = TestBed.inject(UsuarioHttpRepository);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  // carga roles y usuarios como lo hace la aplicacion al iniciar
  async function cargarDatos(): Promise<void> {
    const carga = repo.cargar();
    http.expectOne(`${URL}/roles`).flush({ _embedded: { rolList: [{ id: 1, nombre: 'USUARIO' }, { id: 3, nombre: 'ADMIN' }] } });
    http.expectOne(`${URL}/usuarios`).flush({ _embedded: { usuarioList: [DTO_ADMIN, DTO_USUARIO] } });
    await carga;
  }

  describe('cargar', () => {
    it('convierte la respuesta del backend en usuarios', async () => {
      await cargarDatos();
      expect(repo.usuarios().length).toBe(2);
      const admin = repo.buscarPorId(1)!;
      expect(admin.rol).toBe('ADMIN');
      expect(admin.biografia).toBe('');
      expect(admin.clave).toBe('');
      expect(admin.fechaRegistro.getDate()).toBe(2);
      expect(repo.buscarPorId(3)?.biografia).toBe('Hola');
    });

    it('acepta una respuesta vacia y usuarios sin rol', async () => {
      const carga = repo.cargar();
      http.expectOne(`${URL}/roles`).flush({});
      http.expectOne(`${URL}/usuarios`).flush({ _embedded: { usuarioList: [{ ...DTO_ADMIN, rol: undefined }] } });
      await carga;
      expect(repo.usuarios()[0].rol).toBe('USUARIO');
    });

    it('falla con un mensaje claro si el backend no responde', async () => {
      const carga = repo.cargar();
      http.expectOne(`${URL}/roles`).error(new ProgressEvent('error'));
      http.expectOne(`${URL}/usuarios`).error(new ProgressEvent('error'));
      await expectAsync(carga).toBeRejectedWithError(/No se pudo conectar/);
    });
  });

  it('busca en los usuarios cargados', async () => {
    await cargarDatos();
    expect(repo.buscarPorCorreo(' MATIAS@foro.cl ')?.id).toBe(3);
    expect(repo.buscarPorCorreo('nadie@foro.cl')).toBeUndefined();
    expect(repo.buscarPorId(99)).toBeUndefined();
  });

  describe('autenticar', () => {
    it('inicia sesion contra el backend', async () => {
      await cargarDatos();
      const login = repo.autenticar(' byron@foro.cl ', 'admin123');
      const req = http.expectOne(`${URL}/usuarios/login`);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({ correo: 'byron@foro.cl', clave: 'admin123' });
      req.flush(DTO_ADMIN);
      expect((await login).rol).toBe('ADMIN');
    });

    it('agrega al cache un usuario que no estaba', async () => {
      const login = repo.autenticar('byron@foro.cl', 'admin123');
      http.expectOne(`${URL}/usuarios/login`).flush(DTO_ADMIN);
      await login;
      expect(repo.usuarios().length).toBe(1);
    });

    it('muestra el mensaje del backend si las credenciales son malas', async () => {
      const login = repo.autenticar('byron@foro.cl', 'mala');
      http.expectOne(`${URL}/usuarios/login`).flush({ message: 'Correo o clave incorrectos' }, { status: 401, statusText: 'Unauthorized' });
      await expectAsync(login).toBeRejectedWithError('Correo o clave incorrectos');
    });
  });

  describe('crear', () => {
    it('envia el usuario con su rol y correo en minusculas', async () => {
      await cargarDatos();
      const crear = repo.crear({ nombre: ' Ana Perez ', correo: ' ANA@Foro.cl ', clave: 'Abcdef1!', rol: 'USUARIO' });
      const req = http.expectOne(`${URL}/usuarios`);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({ nombre: 'Ana Perez', correo: 'ana@foro.cl', clave: 'Abcdef1!', biografia: '', rol: { id: 1 } });
      req.flush({ ...DTO_USUARIO, id: 9, nombre: 'Ana Perez', correo: 'ana@foro.cl' }, { status: 201, statusText: 'Created' });
      const nuevo = await crear;
      expect(nuevo.id).toBe(9);
      expect(repo.usuarios().length).toBe(3);
    });

    it('no envia rol si los roles no se han cargado', async () => {
      const crear = repo.crear({ nombre: 'Ana', correo: 'ana@foro.cl', clave: 'Abcdef1!', rol: 'MODERADOR' });
      const req = http.expectOne(`${URL}/usuarios`);
      expect(req.request.body.rol).toBeUndefined();
      req.flush({ ...DTO_USUARIO, id: 9 });
      await crear;
    });

    it('informa el error de un correo repetido', async () => {
      const crear = repo.crear({ nombre: 'Ana', correo: 'ana@foro.cl', clave: 'Abcdef1!', rol: 'USUARIO' });
      http.expectOne(`${URL}/usuarios`).flush({ message: 'Ya existe un usuario con el correo: ana@foro.cl' }, { status: 400, statusText: 'Bad Request' });
      await expectAsync(crear).toBeRejectedWithError(/Ya existe un usuario/);
    });
  });

  describe('actualizar', () => {
    it('envia todos los datos y no incluye la clave si no cambia', async () => {
      await cargarDatos();
      const actualizar = repo.actualizar(3, { nombre: 'Matias S.' });
      const req = http.expectOne(`${URL}/usuarios/3`);
      expect(req.request.method).toBe('PUT');
      expect(req.request.body).toEqual({ nombre: 'Matias S.', correo: 'matias@foro.cl', activo: true, biografia: 'Hola', rol: { id: 1 } });
      expect('clave' in req.request.body).toBeFalse();
      req.flush({ ...DTO_USUARIO, nombre: 'Matias S.' });
      await actualizar;
      expect(repo.buscarPorId(3)?.nombre).toBe('Matias S.');
    });

    it('incluye la clave cuando se quiere cambiar', async () => {
      await cargarDatos();
      const actualizar = repo.actualizar(3, { clave: 'Nueva123!' });
      const req = http.expectOne(`${URL}/usuarios/3`);
      expect(req.request.body.clave).toBe('Nueva123!');
      req.flush(DTO_USUARIO);
      await actualizar;
    });

    it('falla si el usuario no existe en el cache', async () => {
      await expectAsync(repo.actualizar(99, { nombre: 'X' })).toBeRejectedWithError('El usuario no existe');
    });

    it('informa los errores de validacion del backend', async () => {
      await cargarDatos();
      const actualizar = repo.actualizar(3, { nombre: '' });
      http.expectOne(`${URL}/usuarios/3`).flush({ errors: { nombre: 'El nombre del usuario es obligatorio' } }, { status: 400, statusText: 'Bad Request' });
      await expectAsync(actualizar).toBeRejectedWithError('El nombre del usuario es obligatorio');
    });
  });

  describe('eliminar', () => {
    it('borra el usuario en el backend y en el cache', async () => {
      await cargarDatos();
      const eliminar = repo.eliminar(3);
      const req = http.expectOne(`${URL}/usuarios/3`);
      expect(req.request.method).toBe('DELETE');
      req.flush(null, { status: 204, statusText: 'No Content' });
      await eliminar;
      expect(repo.buscarPorId(3)).toBeUndefined();
    });

    it('informa si el usuario no existe', async () => {
      const eliminar = repo.eliminar(99);
      http.expectOne(`${URL}/usuarios/99`).flush({ message: 'No se pudo eliminar el Usuario' }, { status: 404, statusText: 'Not Found' });
      await expectAsync(eliminar).toBeRejectedWithError(/No se pudo eliminar/);
    });
  });
});
