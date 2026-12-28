import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth/auth.service';
import { TemaService } from '../core/tema/tema.service';

interface ItemMenu {
  rotulo: string;
  caminho: string;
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
    { rotulo: 'Prestadores', caminho: '/prestadores' },
    { rotulo: 'Tipos de prestador', caminho: '/tipos-prestador' },
    { rotulo: 'Especialidades', caminho: '/especialidades' },
    { rotulo: 'Empresas', caminho: '/empresas' },
    { rotulo: 'Lojas', caminho: '/lojas' },
    { rotulo: 'Produtos', caminho: '/produtos' },
    { rotulo: 'Calendário', caminho: '/calendario' },
    { rotulo: 'Manuais', caminho: '/manuais' },
  ];

  protected sair(): void {
    this.auth.sair();
  }
}
