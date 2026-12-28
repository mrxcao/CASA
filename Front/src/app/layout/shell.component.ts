import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth/auth.service';
import { TemaService } from '../core/tema/tema.service';

// Item do menu. Sem caminho = título de grupo (não é link). Com recuo = item dentro do grupo.
interface ItemMenu {
  rotulo: string;
  caminho?: string;
  recuo?: boolean;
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
    { rotulo: 'Dashboard', caminho: '/' },
    { rotulo: 'Calendário', caminho: '/calendario' },
    { rotulo: 'PF' },
    { rotulo: 'Prestadores', caminho: '/prestadores', recuo: true },
    { rotulo: 'PJ' },
    { rotulo: 'Empresas', caminho: '/empresas', recuo: true },
    { rotulo: 'Lojas', caminho: '/lojas', recuo: true },
    { rotulo: 'Configurações' },
    { rotulo: 'Tipos de prestador', caminho: '/tipos-prestador', recuo: true },
    { rotulo: 'Especialidades', caminho: '/especialidades', recuo: true },
    { rotulo: 'Produtos', caminho: '/produtos' },
    { rotulo: 'Manuais', caminho: '/manuais' },
  ];

  protected sair(): void {
    this.auth.sair();
  }
}
