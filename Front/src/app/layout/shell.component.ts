import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth/auth.service';
import { TemaService } from '../core/tema/tema.service';

// Item do menu: link (com caminho) ou grupo recolhível (com filhos).
interface ItemMenu {
  rotulo: string;
  caminho?: string;
  filhos?: ItemMenu[];
  // Só aparece para admin.
  apenasAdmin?: boolean;
}

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './shell.component.html',
  styleUrl: './shell.component.css',
})
export class ShellComponent {
  protected readonly auth = inject(AuthService);
  protected readonly tema = inject(TemaService);

  protected readonly menu: ItemMenu[] = [
    { rotulo: '📊 Dashboard', caminho: '/' },
    { rotulo: '📅 Calendário', caminho: '/calendario' },
    { rotulo: 'PF', filhos: [{ rotulo: '👷🏻 Prestadores', caminho: '/prestadores' }] },
    {
      rotulo: 'Compras',
      filhos: [
        { rotulo: '📦 Produtos', caminho: '/produtos' },
        { rotulo: '📖 Manuais', caminho: '/manuais' },
      ],
    },
    {
      rotulo: 'PJ',
      filhos: [
        { rotulo: '🏢 Empresas', caminho: '/empresas' },
        { rotulo: '🏪 Lojas', caminho: '/lojas' },
      ],
    },
    {
      rotulo: 'Configurações',
      filhos: [
        { rotulo: '📋 Tipos de prestador', caminho: '/tipos-prestador' },
        { rotulo: '📆 Tipos de calendário', caminho: '/tipos-calendario' },
        { rotulo: '🎨 Especialidades', caminho: '/especialidades' },
        { rotulo: '👤 Usuários', caminho: '/usuarios', apenasAdmin: true },
      ],
    },
  ];

  // Itens de admin somem do menu para os outros papéis (a rota também é protegida).
  protected readonly menuVisivel = computed<ItemMenu[]>(() => {
    const admin = this.auth.ehAdmin();
    return this.menu
      .filter((item) => admin || !item.apenasAdmin)
      .map((item) =>
        item.filhos
          ? { ...item, filhos: item.filhos.filter((f) => admin || !f.apenasAdmin) }
          : item,
      )
      .filter((item) => !item.filhos || item.filhos.length > 0);
  });

  // Grupos começam fechados. Guarda só os rótulos dos grupos abertos.
  private readonly abertos = signal<ReadonlySet<string>>(new Set());

  protected estaAberto(grupo: ItemMenu): boolean {
    return this.abertos().has(grupo.rotulo);
  }

  protected alternarGrupo(grupo: ItemMenu): void {
    this.abertos.update((atual) => {
      const novo = new Set(atual);
      if (novo.has(grupo.rotulo)) novo.delete(grupo.rotulo);
      else novo.add(grupo.rotulo);
      return novo;
    });
  }

  protected sair(): void {
    this.auth.sair();
  }
}
