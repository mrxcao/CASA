import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth/auth.service';
import { TemaService } from '../core/tema/tema.service';

// Item do menu: link (com caminho) ou grupo recolhível (com filhos).
interface ItemMenu {
  rotulo: string;
  caminho?: string;
  filhos?: ItemMenu[];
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
        { rotulo: '🎨 Especialidades', caminho: '/especialidades' },
      ],
    },
  ];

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
