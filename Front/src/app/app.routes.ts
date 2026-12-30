import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth.guard';
import { adminGuard } from './core/auth/admin.guard';
import { ShellComponent } from './layout/shell.component';

// Tudo depois do login fica dentro do layout com menu. Sem token, vai para /login.
export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./features/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: '',
    component: ShellComponent,
    canActivate: [authGuard],
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent),
      },
      {
        path: 'prestadores',
        loadComponent: () =>
          import('./features/prestadores/lista/prestadores-lista.component').then(
            (m) => m.PrestadoresListaComponent,
          ),
      },
      {
        path: 'prestadores/novo',
        loadComponent: () =>
          import('./features/prestadores/form/prestador-form.component').then(
            (m) => m.PrestadorFormComponent,
          ),
      },
      {
        path: 'prestadores/:id',
        loadComponent: () =>
          import('./features/prestadores/form/prestador-form.component').then(
            (m) => m.PrestadorFormComponent,
          ),
      },
      {
        path: 'tipos-prestador',
        loadComponent: () =>
          import('./features/tipos-prestador/lista/tipos-prestador-lista.component').then(
            (m) => m.TiposPrestadorListaComponent,
          ),
      },
      {
        path: 'tipos-prestador/novo',
        loadComponent: () =>
          import('./features/tipos-prestador/form/tipo-prestador-form.component').then(
            (m) => m.TipoPrestadorFormComponent,
          ),
      },
      {
        path: 'tipos-prestador/:id',
        loadComponent: () =>
          import('./features/tipos-prestador/form/tipo-prestador-form.component').then(
            (m) => m.TipoPrestadorFormComponent,
          ),
      },
      {
        path: 'tipos-calendario',
        loadComponent: () =>
          import('./features/tipos-calendario/lista/tipos-calendario-lista.component').then(
            (m) => m.TiposCalendarioListaComponent,
          ),
      },
      {
        path: 'tipos-calendario/novo',
        loadComponent: () =>
          import('./features/tipos-calendario/form/tipos-calendario-form.component').then(
            (m) => m.TiposCalendarioFormComponent,
          ),
      },
      {
        path: 'tipos-calendario/:id',
        loadComponent: () =>
          import('./features/tipos-calendario/form/tipos-calendario-form.component').then(
            (m) => m.TiposCalendarioFormComponent,
          ),
      },
      {
        path: 'especialidades',
        loadComponent: () =>
          import('./features/especialidades/lista/especialidades-lista.component').then(
            (m) => m.EspecialidadesListaComponent,
          ),
      },
      {
        path: 'especialidades/novo',
        loadComponent: () =>
          import('./features/especialidades/form/especialidade-form.component').then(
            (m) => m.EspecialidadeFormComponent,
          ),
      },
      {
        path: 'especialidades/:id',
        loadComponent: () =>
          import('./features/especialidades/form/especialidade-form.component').then(
            (m) => m.EspecialidadeFormComponent,
          ),
      },
      {
        path: 'empresas',
        loadComponent: () =>
          import('./features/empresas/lista/empresas-lista.component').then(
            (m) => m.EmpresasListaComponent,
          ),
      },
      {
        path: 'empresas/novo',
        loadComponent: () =>
          import('./features/empresas/form/empresa-form.component').then(
            (m) => m.EmpresaFormComponent,
          ),
      },
      {
        path: 'empresas/:id',
        loadComponent: () =>
          import('./features/empresas/form/empresa-form.component').then(
            (m) => m.EmpresaFormComponent,
          ),
      },
      {
        path: 'lojas',
        loadComponent: () =>
          import('./features/lojas/lista/lojas-lista.component').then((m) => m.LojasListaComponent),
      },
      {
        path: 'lojas/novo',
        loadComponent: () =>
          import('./features/lojas/form/loja-form.component').then((m) => m.LojaFormComponent),
      },
      {
        path: 'lojas/:id',
        loadComponent: () =>
          import('./features/lojas/form/loja-form.component').then((m) => m.LojaFormComponent),
      },
      {
        path: 'produtos',
        loadComponent: () =>
          import('./features/produtos/lista/produtos-lista.component').then(
            (m) => m.ProdutosListaComponent,
          ),
      },
      {
        path: 'produtos/novo',
        loadComponent: () =>
          import('./features/produtos/form/produto-form.component').then(
            (m) => m.ProdutoFormComponent,
          ),
      },
      {
        path: 'produtos/:id',
        loadComponent: () =>
          import('./features/produtos/form/produto-form.component').then(
            (m) => m.ProdutoFormComponent,
          ),
      },
      {
        path: 'calendario',
        loadComponent: () =>
          import('./features/calendario/lista/calendario-lista.component').then(
            (m) => m.CalendarioListaComponent,
          ),
      },
      {
        path: 'calendario/novo',
        loadComponent: () =>
          import('./features/calendario/form/calendario-form.component').then(
            (m) => m.CalendarioFormComponent,
          ),
      },
      {
        path: 'calendario/:id',
        loadComponent: () =>
          import('./features/calendario/form/calendario-form.component').then(
            (m) => m.CalendarioFormComponent,
          ),
      },
      {
        path: 'manuais',
        loadComponent: () =>
          import('./features/manuais/lista/manuais-lista.component').then(
            (m) => m.ManuaisListaComponent,
          ),
      },
      {
        path: 'manuais/novo',
        loadComponent: () =>
          import('./features/manuais/form/manual-form.component').then(
            (m) => m.ManualFormComponent,
          ),
      },
      {
        path: 'manuais/:id',
        loadComponent: () =>
          import('./features/manuais/form/manual-form.component').then(
            (m) => m.ManualFormComponent,
          ),
      },
      {
        path: 'usuarios',
        loadComponent: () =>
          import('./features/usuarios/lista/usuarios-lista.component').then(
            (m) => m.UsuariosListaComponent,
          ),
        canActivate: [adminGuard],
      },
      {
        path: 'usuarios/novo',
        loadComponent: () =>
          import('./features/usuarios/form/usuario-form.component').then(
            (m) => m.UsuarioFormComponent,
          ),
        canActivate: [adminGuard],
      },
      {
        path: 'usuarios/:id',
        loadComponent: () =>
          import('./features/usuarios/form/usuario-form.component').then(
            (m) => m.UsuarioFormComponent,
          ),
        canActivate: [adminGuard],
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
