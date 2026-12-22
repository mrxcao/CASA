import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth.guard';
import { LoginComponent } from './features/login/login.component';
import { DashboardComponent } from './features/dashboard/dashboard.component';
import { EmBreveComponent } from './features/em-breve/em-breve.component';
import { ShellComponent } from './layout/shell.component';

// Tudo depois do login fica dentro do layout com menu. Sem token, vai para /login.
export const routes: Routes = [
  { path: 'login', component: LoginComponent },
  {
    path: '',
    component: ShellComponent,
    canActivate: [authGuard],
    children: [
      { path: '', component: DashboardComponent },
      { path: 'prestadores', component: EmBreveComponent, data: { titulo: 'Prestadores' } },
      {
        path: 'tipos-prestador',
        component: EmBreveComponent,
        data: { titulo: 'Tipos de prestador' },
      },
      { path: 'empresas', component: EmBreveComponent, data: { titulo: 'Empresas' } },
      { path: 'lojas', component: EmBreveComponent, data: { titulo: 'Lojas' } },
      { path: 'produtos', component: EmBreveComponent, data: { titulo: 'Produtos' } },
      { path: 'calendario', component: EmBreveComponent, data: { titulo: 'Calendário' } },
      { path: 'manuais', component: EmBreveComponent, data: { titulo: 'Manuais' } },
    ],
  },
  { path: '**', redirectTo: '' },
];
