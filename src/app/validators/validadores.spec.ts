import { FormControl, FormGroup } from '@angular/forms';
import { UsuarioMemoriaRepository } from '../repositories/usuario-memoria.repository';
import { camposIguales, claveSegura, correoDisponible, reglasClave, SOLO_LETRAS } from './validadores';

describe('validadores', () => {
  describe('reglasClave', () => {
    it('cumple todas las reglas con una clave segura', () => {
      expect(reglasClave('Abcdef1!').every((r) => r.cumple)).toBeTrue();
    });

    it('no cumple ninguna con una clave vacia', () => {
      expect(reglasClave('').filter((r) => r.cumple).length).toBe(0);
    });

    it('detecta las reglas que fallan', () => {
      const reglas = reglasClave('abc');
      expect(reglas.filter((r) => !r.cumple).length).toBe(4);
    });
  });

  describe('claveSegura', () => {
    const validar = (valor: string) => claveSegura(new FormControl(valor));

    it('acepta una clave vacia (lo avisa required)', () => {
      expect(validar('')).toBeNull();
    });

    it('acepta una clave segura', () => {
      expect(validar('Abcdef1!')).toBeNull();
    });

    it('rechaza una clave debil indicando cada problema', () => {
      expect(validar('abc')).toEqual({ minimo: true, mayusMinus: true, numero: true, especial: true });
    });

    it('rechaza claves muy largas o con espacios', () => {
      expect(validar('Abcdefghij1234567890!')?.['maximo']).toBeTrue();
      expect(validar('Abcdef1! x')?.['espacios']).toBeTrue();
    });
  });

  describe('camposIguales', () => {
    const grupo = (a: string, b: string) => new FormGroup({ clave: new FormControl(a), confirmar: new FormControl(b) });

    it('valida cuando coinciden', () => {
      expect(camposIguales('clave', 'confirmar')(grupo('x', 'x'))).toBeNull();
    });

    it('marca error cuando no coinciden', () => {
      expect(camposIguales('clave', 'confirmar')(grupo('x', 'y'))).toEqual({ noCoinciden: true });
    });
  });

  describe('correoDisponible', () => {
    const repo = new UsuarioMemoriaRepository();

    it('no valida si el campo esta vacio', () => {
      expect(correoDisponible(repo)(new FormControl(''))).toBeNull();
      expect(correoDisponible(repo)(new FormControl(null))).toBeNull();
    });

    it('marca un correo ya registrado', () => {
      expect(correoDisponible(repo)(new FormControl('byron@foro.cl'))).toEqual({ correoEnUso: true });
    });

    it('permite el correo del propio usuario', () => {
      expect(correoDisponible(repo, () => 1)(new FormControl('byron@foro.cl'))).toBeNull();
    });

    it('permite un correo nuevo', () => {
      expect(correoDisponible(repo)(new FormControl('nuevo@foro.cl'))).toBeNull();
    });
  });

  it('SOLO_LETRAS acepta nombres con tildes y rechaza numeros', () => {
    expect(SOLO_LETRAS.test('María José Peña')).toBeTrue();
    expect(SOLO_LETRAS.test('Ana123')).toBeFalse();
  });
});
