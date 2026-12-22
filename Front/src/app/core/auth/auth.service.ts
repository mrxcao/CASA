import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { API_BASE } from '../api.config';

const CHAVE_TOKEN = 'casa.token';

// Login e token. O token da API não expira: fica no localStorage até o logout.
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private readonly tokenAtual = signal<string | null>(localStorage.getItem(CHAVE_TOKEN));
  readonly logado = computed(() => this.tokenAtual() !== null);

  obterToken(): string | null {
    return this.tokenAtual();
  }

  async entrar(email: string, senha: string): Promise<void> {
    const res = await firstValueFrom(
      this.http.post<{ token: string }>(`${API_BASE}/api/v1/auth/login`, { email, senha }),
    );
    this.guardar(res.token);
  }

  async sair(): Promise<void> {
    try {
      await firstValueFrom(this.http.post(`${API_BASE}/api/v1/auth/logout`, {}));
    } catch {
      // Se a API não responder, o token local é apagado mesmo assim.
    } finally {
      this.limpar();
      await this.router.navigateByUrl('/login');
    }
  }

  // Chamado pelo interceptor quando a API responde 401 (token revogado ou desativado).
  limpar(): void {
    localStorage.removeItem(CHAVE_TOKEN);
    this.tokenAtual.set(null);
  }

  private guardar(token: string): void {
    localStorage.setItem(CHAVE_TOKEN, token);
    this.tokenAtual.set(token);
  }
}
