import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css',
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    senha: ['', Validators.required],
  });

  readonly enviando = signal(false);
  readonly erro = signal<string | null>(null);

  async entrar(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.enviando.set(true);
    this.erro.set(null);
    try {
      const { email, senha } = this.form.getRawValue();
      await this.auth.entrar(email, senha);
      await this.router.navigateByUrl('/');
    } catch (err) {
      this.erro.set(this.mensagemDe(err));
    } finally {
      this.enviando.set(false);
    }
  }

  private mensagemDe(err: unknown): string {
    if (err instanceof HttpErrorResponse) {
      if (err.status === 0) return 'Não foi possível falar com a API. Ela está no ar?';
      if (err.status === 401) return 'E-mail ou senha inválidos.';
      if (err.status === 429) return 'Muitas tentativas. Aguarde 15 minutos.';
    }
    return 'Erro inesperado ao entrar.';
  }
}
