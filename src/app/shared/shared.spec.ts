import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, Validators } from '@angular/forms';
import { ChecklistClave } from './checklist-clave/checklist-clave';
import { ErrorCampo } from './error-campo/error-campo';

describe('ChecklistClave', () => {
  let fixture: ComponentFixture<ChecklistClave>;

  beforeEach(() => {
    fixture = TestBed.createComponent(ChecklistClave);
  });

  it('marca en verde todas las reglas cuando la clave es segura', () => {
    fixture.componentRef.setInput('valor', 'Abcdef1!');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('li').length).toBe(6);
    expect(fixture.nativeElement.querySelectorAll('li.text-success').length).toBe(6);
  });

  it('deja en gris las reglas que no se cumplen', () => {
    fixture.componentRef.setInput('valor', 'abc');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('li.text-success').length).toBe(2);
    expect(fixture.nativeElement.querySelectorAll('li.text-muted').length).toBe(4);
  });

  it('acepta un valor nulo', () => {
    fixture.componentRef.setInput('valor', null);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('li.text-muted').length).toBe(6);
  });
});

describe('ErrorCampo', () => {
  let fixture: ComponentFixture<ErrorCampo>;
  let control: FormControl<string | null>;

  beforeEach(() => {
    fixture = TestBed.createComponent(ErrorCampo);
    control = new FormControl('', [Validators.required, Validators.minLength(3)]);
    fixture.componentRef.setInput('control', control);
    fixture.componentRef.setInput('mensajes', { required: 'Campo obligatorio' });
  });

  const texto = () => (fixture.nativeElement as HTMLElement).textContent?.trim();

  it('no muestra nada si el campo no fue tocado', () => {
    fixture.detectChanges();
    expect(texto()).toBe('');
  });

  it('muestra el mensaje cuando el campo es invalido y fue tocado', () => {
    control.markAsTouched();
    fixture.detectChanges();
    expect(texto()).toBe('Campo obligatorio');
  });

  it('tambien lo muestra si el campo fue modificado (dirty)', () => {
    control.markAsDirty();
    fixture.detectChanges();
    expect(texto()).toBe('Campo obligatorio');
  });

  it('no muestra nada si el campo es valido', () => {
    control.setValue('hola');
    control.markAsTouched();
    fixture.detectChanges();
    expect(texto()).toBe('');
  });

  it('no muestra nada si no hay mensaje para ese error', () => {
    control.setValue('ab');
    control.markAsTouched();
    fixture.detectChanges();
    expect(texto()).toBe('');
  });
});
