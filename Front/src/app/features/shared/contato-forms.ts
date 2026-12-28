import { FormControl, FormGroup, NonNullableFormBuilder, Validators } from '@angular/forms';
import { Telefone, TipoTelefone } from '../prestadores/prestadores.model';

// Um telefone no formulário: tipo e número em E.164 (ex.: +5519999999999).
export type TelefoneForm = FormGroup<{
  tipo: FormControl<TipoTelefone>;
  numero: FormControl<string>;
}>;

export function criarTelefoneForm(fb: NonNullableFormBuilder, t?: Telefone): TelefoneForm {
  return fb.group({
    tipo: fb.control<TipoTelefone>(t?.tipo ?? 'celular'),
    numero: fb.control(t?.numero ?? '', Validators.pattern(/^(\+\d{10,15})?$/)),
  });
}

// Campo de texto vazio vira undefined, para não ir ao corpo da requisição.
export const texto = (s: string): string | undefined => s.trim() || undefined;

// Só telefones preenchidos seguem para a API.
export function telefonesDoForm(grupos: TelefoneForm[]): Telefone[] {
  return grupos
    .map((g) => g.getRawValue())
    .filter((t) => t.numero.trim())
    .map((t) => ({ tipo: t.tipo, numero: t.numero.trim() }));
}
