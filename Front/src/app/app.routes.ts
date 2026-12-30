import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth.guard';
import { adminGuard } from './core/auth/admin.guard';
import { LoginComponent } from './features/login/login.component';
import { DashboardComponent } from './features/dashboard/dashboard.component';
import { ShellComponent } from './layout/shell.component';
import { PrestadoresListaComponent } from './features/prestadores/lista/prestadores-lista.component';
import { PrestadorFormComponent } from './features/prestadores/form/prestador-form.component';
import { TiposPrestadorListaComponent } from './features/tipos-prestador/lista/tipos-prestador-lista.component';
import { TipoPrestadorFormComponent } from './features/tipos-prestador/form/tipo-prestador-form.component';
import { EspecialidadesListaComponent } from './features/especialidades/lista/especialidades-lista.component';
import { EmpresasListaComponent } from './features/empresas/lista/empresas-lista.component';
import { EmpresaFormComponent } from './features/empresas/form/empresa-form.component';
import { LojasListaComponent } from './features/lojas/lista/lojas-lista.component';
import { LojaFormComponent } from './features/lojas/form/loja-form.component';
import { ProdutosListaComponent } from './features/produtos/lista/produtos-lista.component';
import { ProdutoFormComponent } from './features/produtos/form/produto-form.component';
import { CalendarioListaComponent } from './features/calendario/lista/calendario-lista.component';
import { CalendarioFormComponent } from './features/calendario/form/calendario-form.component';
import { ManuaisListaComponent } from './features/manuais/lista/manuais-lista.component';
import { ManualFormComponent } from './features/manuais/form/manual-form.component';
import { EspecialidadeFormComponent } from './features/especialidades/form/especialidade-form.component';
import { TiposCalendarioListaComponent } from './features/tipos-calendario/lista/tipos-calendario-lista.component';
import { TiposCalendarioFormComponent } from './features/tipos-calendario/form/tipos-calendario-form.component';
import { UsuariosListaComponent } from './features/usuarios/lista/usuarios-lista.component';
import { UsuarioFormComponent } from './features/usuarios/form/usuario-form.component';

// Tudo depois do login fica dentro do layout com menu. Sem token, vai para /login.
export const routes: Routes = [
  { path: 'login', component: LoginComponent },
  {
    path: '',
    component: ShellComponent,
    canActivate: [authGuard],
    children: [
      { path: '', component: DashboardComponent },
      { path: 'prestadores', component: PrestadoresListaComponent },
      { path: 'prestadores/novo', component: PrestadorFormComponent },
      { path: 'prestadores/:id', component: PrestadorFormComponent },
      { path: 'tipos-prestador', component: TiposPrestadorListaComponent },
      { path: 'tipos-prestador/novo', component: TipoPrestadorFormComponent },
      { path: 'tipos-prestador/:id', component: TipoPrestadorFormComponent },
      { path: 'tipos-calendario', component: TiposCalendarioListaComponent },
      { path: 'tipos-calendario/novo', component: TiposCalendarioFormComponent },
      { path: 'tipos-calendario/:id', component: TiposCalendarioFormComponent },
      { path: 'especialidades', component: EspecialidadesListaComponent },
      { path: 'especialidades/novo', component: EspecialidadeFormComponent },
      { path: 'especialidades/:id', component: EspecialidadeFormComponent },
      { path: 'empresas', component: EmpresasListaComponent },
      { path: 'empresas/novo', component: EmpresaFormComponent },
      { path: 'empresas/:id', component: EmpresaFormComponent },
      { path: 'lojas', component: LojasListaComponent },
      { path: 'lojas/novo', component: LojaFormComponent },
      { path: 'lojas/:id', component: LojaFormComponent },
      { path: 'produtos', component: ProdutosListaComponent },
      { path: 'produtos/novo', component: ProdutoFormComponent },
      { path: 'produtos/:id', component: ProdutoFormComponent },
      { path: 'calendario', component: CalendarioListaComponent },
      { path: 'calendario/novo', component: CalendarioFormComponent },
      { path: 'calendario/:id', component: CalendarioFormComponent },
      { path: 'manuais', component: ManuaisListaComponent },
      { path: 'manuais/novo', component: ManualFormComponent },
      { path: 'manuais/:id', component: ManualFormComponent },
      { path: 'usuarios', component: UsuariosListaComponent, canActivate: [adminGuard] },
      { path: 'usuarios/novo', component: UsuarioFormComponent, canActivate: [adminGuard] },
      { path: 'usuarios/:id', component: UsuarioFormComponent, canActivate: [adminGuard] },
    ],
  },
  { path: '**', redirectTo: '' },
];
