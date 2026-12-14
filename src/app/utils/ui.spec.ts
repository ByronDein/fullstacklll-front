import { claseRol, colorAvatar, iniciales } from './ui';

describe('utils/ui', () => {
  it('asigna una clase de Bootstrap segun el rol', () => {
    expect(claseRol('ADMIN')).toBe('text-bg-danger');
    expect(claseRol('MODERADOR')).toBe('text-bg-warning');
    expect(claseRol('USUARIO')).toBe('text-bg-secondary');
  });

  it('calcula las iniciales del nombre', () => {
    expect(iniciales('Byron Gonzalez')).toBe('BG');
    expect(iniciales('  ana  ')).toBe('A');
    expect(iniciales('maria jose perez')).toBe('MJ');
  });

  it('elige un color de avatar y repite el ciclo', () => {
    expect(colorAvatar(0)).toBe('#4f46e5');
    expect(colorAvatar(6)).toBe(colorAvatar(0));
    expect(colorAvatar(1)).not.toBe(colorAvatar(0));
  });
});
