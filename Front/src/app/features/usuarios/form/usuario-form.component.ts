import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { UsuariosService } from '../usuarios.service';
import { UsuarioAtualizacao, UsuarioCriacao } from '../usuarios.model';

@Component({
  selector: 'app-usuario-form',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './usuario-form.component.html',
  styleUrl: './usuario-form.component.css',
})
export class UsuarioFormComponent {
  private readonly fb = inject(FormBuilder);
  private readonly servico = inject(UsuariosService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly rota = inject(ActivatedRoute);

  readonly idEdicao = this.rota.snapshot.paramMap.get('id');
  readonly editando = this.idEdicao !== null;
  // Na própria conta, o papel não pode ser rebaixado: o select fica travado.
  readonly ehEu = this.editando && this.idEdicao === this.auth.usuarioId();

  readonly carregando = signal(false);
  readonly salvando = signal(false);
  readonly erro = signal<string | null>(null);
  readonly errosDeCampo = signal<{ campo: string; mensagem: string }[]>([]);

  readonly form = this.fb.nonNullable.group({
    nome: ['', [Validators.required, Validators.maxLength(100)]],
    email: ['', [Validators.required, Validators.email]],
    senha: [''],
    papel: ['membro' as 'admin' | 'membro'],
  });

  constructor() {
    // Ao criar, a senha é obrigatória. Ao editar, é opcional: vazia mantém a atual.
    const senha = this.form.controls.senha;
    senha.setValidators(
      this.editando ? [Validators.minLength(8)] : [Validators.required, Validators.minLength(8)],
    );
    if (this.ehEu) this.form.controls.papel.disable();
    if (this.editando) this.carregarUsuario(this.idEdicao as string);
  }

  async salvar(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.salvando.set(true);
    this.erro.set(null);
    this.errosDeCampo.set([]);
    try {
      if (this.editando) {
        await firstValueFrom(this.servico.atualizar(this.idEdicao as string, this.montarEdicao()));
      } else {
        await firstValueFrom(this.servico.criar(this.montarCriacao()));
      }
      await this.router.navigateByUrl('/usuarios');
    } catch (err) {
      this.mostrarErro(err);
    } finally {
      this.salvando.set(false);
    }
  }

  private montarCriacao(): UsuarioCriacao {
    const v = this.form.getRawValue();
    return {
      nome: v.nome.trim(),
      email: v.email.trim().toLowerCase(),
      senha: v.senha,
      papel: v.papel,
    };
  }

  private montarEdicao(): UsuarioAtualizacao {
    const v = this.form.getRawValue();
    const senha = v.senha.trim() ? v.senha : undefined;
    return {
      nome: v.nome.trim(),
      email: v.email.trim().toLowerCase(),
      papel: v.papel,
      ...(senha ? { senha } : {}),
    };
  }

  private async carregarUsuario(id: string): Promise<void> {
    this.carregando.set(true);
    try {
      const u = await firstValueFrom(this.servico.buscar(id));
      this.form.patchValue({ nome: u.nome, email: u.email, papel: u.papel });
    } catch {
      this.erro.set('Não foi possível carregar este usuário.');
    } finally {
      this.carregando.set(false);
    }
  }

  private mostrarErro(err: unknown): void {
    if (err instanceof HttpErrorResponse) {
      const corpo = err.error?.error;
      if (err.status === 0) {
        this.erro.set('Não foi possível falar com a API.');
        return;
      }
      if (err.status === 401) {
        this.erro.set('Sua sessão terminou. Entre de novo.');
        return;
      }
      if (err.status === 409) {
        this.erro.set('Já existe um usuário com este e-mail.');
        return;
      }
      if (corpo?.details?.length) {
        this.errosDeCampo.set(corpo.details);
      }
      this.erro.set(corpo?.message ?? 'Não foi possível salvar.');
      return;
    }
    this.erro.set('Erro inesperado ao salvar.');
  }
}
