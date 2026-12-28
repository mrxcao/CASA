import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { UsuariosService } from '../usuarios.service';
import { Usuario } from '../usuarios.model';

const LIMITE = 20;

@Component({
  selector: 'app-usuarios-lista',
  imports: [FormsModule, RouterLink],
  templateUrl: './usuarios-lista.component.html',
  styleUrl: './usuarios-lista.component.css',
})
export class UsuariosListaComponent {
  private readonly servico = inject(UsuariosService);
  protected readonly auth = inject(AuthService);

  readonly itens = signal<Usuario[]>([]);
  readonly total = signal(0);
  readonly page = signal(1);
  readonly carregando = signal(false);
  readonly erro = signal<string | null>(null);

  q = '';
  mostrarInativos = false;
  readonly paginas = computed(() => Math.max(1, Math.ceil(this.total() / LIMITE)));

  constructor() {
    this.carregar();
  }

  buscar(): void {
    this.page.set(1);
    this.carregar();
  }

  irParaPagina(n: number): void {
    if (n < 1 || n > this.paginas()) return;
    this.page.set(n);
    this.carregar();
  }

  alternarInativos(): void {
    this.mostrarInativos = !this.mostrarInativos;
    this.buscar();
  }

  // A API também recusa, mas a tela já não oferece desativar a própria conta.
  ehEu(u: Usuario): boolean {
    return u._id === this.auth.usuarioId();
  }

  async desativar(u: Usuario): Promise<void> {
    const aviso = `Desativar "${u.nome}"? Ele perde o acesso na hora. Os dados são mantidos.`;
    if (!confirm(aviso)) return;
    await this.mudarAtivo(u, false);
  }

  async reativar(u: Usuario): Promise<void> {
    await this.mudarAtivo(u, true);
  }

  private async mudarAtivo(u: Usuario, ativo: boolean): Promise<void> {
    try {
      await firstValueFrom(this.servico.atualizar(u._id, { ativo }));
      this.carregar();
    } catch {
      this.erro.set(ativo ? 'Não foi possível reativar.' : 'Não foi possível desativar.');
    }
  }

  private async carregar(): Promise<void> {
    this.carregando.set(true);
    this.erro.set(null);
    try {
      const res = await firstValueFrom(
        this.servico.listar({
          page: this.page(),
          limit: LIMITE,
          q: this.q,
          ativo: !this.mostrarInativos,
        }),
      );
      this.itens.set(res.data);
      this.total.set(res.total);
    } catch {
      this.erro.set('Não foi possível carregar os usuários.');
    } finally {
      this.carregando.set(false);
    }
  }
}
