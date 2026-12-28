import { ImagensEditorComponent } from '../../shared/imagens/imagens-editor.component';
import { PrestadoresService } from '../../prestadores/prestadores.service';
import { Prestador } from '../../prestadores/prestadores.model';
import { listarTodos } from '../../shared/listar-todos';
import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormArray, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { EmpresasService } from '../empresas.service';
import { EmpresaDetalhe, EmpresaEntrada, PapelEmpresa, ROTULO_PAPEL } from '../empresas.model';
import { Telefone } from '../../prestadores/prestadores.model';
import {
  criarTelefoneForm,
  telefonesDoForm,
  TelefoneForm,
  texto,
} from '../../shared/contato-forms';

@Component({
  selector: 'app-empresa-form',
  imports: [ReactiveFormsModule, RouterLink, ImagensEditorComponent],
  templateUrl: './empresa-form.component.html',
  styleUrl: './empresa-form.component.css',
})
export class EmpresaFormComponent {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly servico = inject(EmpresasService);
  private readonly prestadoresServico = inject(PrestadoresService);
  private readonly router = inject(Router);
  private readonly rota = inject(ActivatedRoute);

  readonly idEdicao = this.rota.snapshot.paramMap.get('id');
  readonly editando = this.idEdicao !== null;
  readonly papeis = Object.entries(ROTULO_PAPEL) as [PapelEmpresa, string][];

  // Pessoas (prestadores) vinculadas a esta empresa.
  readonly pessoas = signal<Prestador[]>([]);
  readonly carregando = signal(false);
  readonly salvando = signal(false);
  readonly erro = signal<string | null>(null);
  readonly errosDeCampo = signal<{ campo: string; mensagem: string }[]>([]);

  readonly form = this.fb.group({
    nome: ['', [Validators.required, Validators.maxLength(150)]],
    razaoSocial: ['', Validators.maxLength(200)],
    cnpj: ['', Validators.pattern(/^(\d{14})?$/)],
    papeis: this.fb.control<PapelEmpresa[]>([]),
    telefones: this.fb.array<TelefoneForm>([]),
    email: ['', Validators.email],
    site: ['', Validators.pattern(/^(https?:\/\/\S+)?$/)],
    instagram: ['', Validators.maxLength(100)],
    cep: ['', Validators.pattern(/^(\d{8})?$/)],
    logradouro: ['', Validators.maxLength(200)],
    numero: ['', Validators.maxLength(20)],
    complemento: ['', Validators.maxLength(100)],
    bairro: ['', Validators.maxLength(100)],
    cidade: ['', Validators.maxLength(100)],
    uf: ['', Validators.pattern(/^([A-Za-z]{2})?$/)],
    observacoes: ['', Validators.maxLength(2000)],
  });

  constructor() {
    if (this.editando) {
      this.carregarEmpresa(this.idEdicao as string);
      this.carregarPessoas(this.idEdicao as string);
    }
  }

  get telefones(): FormArray<TelefoneForm> {
    return this.form.controls.telefones;
  }

  adicionarTelefone(): void {
    this.telefones.push(criarTelefoneForm(this.fb));
  }

  removerTelefone(indice: number): void {
    this.telefones.removeAt(indice);
  }

  marcado(papel: PapelEmpresa): boolean {
    return this.form.controls.papeis.value.includes(papel);
  }

  alternarPapel(papel: PapelEmpresa): void {
    const atual = this.form.controls.papeis.value;
    this.form.controls.papeis.setValue(
      atual.includes(papel) ? atual.filter((p) => p !== papel) : [...atual, papel],
    );
  }

  async salvar(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.salvando.set(true);
    this.erro.set(null);
    this.errosDeCampo.set([]);
    try {
      const dados = this.montarCorpo();
      if (this.editando) {
        await firstValueFrom(this.servico.atualizar(this.idEdicao as string, dados));
      } else {
        await firstValueFrom(this.servico.criar(dados));
      }
      await this.router.navigateByUrl('/empresas');
    } catch (err) {
      this.mostrarErro(err);
    } finally {
      this.salvando.set(false);
    }
  }

  // cnpj vazio vai como null: na criação é ignorado, na edição remove o CNPJ.
  private montarCorpo(): EmpresaEntrada {
    const v = this.form.getRawValue();
    return {
      nome: v.nome.trim(),
      razaoSocial: texto(v.razaoSocial),
      cnpj: v.cnpj.trim() || null,
      papeis: v.papeis,
      contato: {
        telefones: telefonesDoForm(this.telefones.controls),
        email: texto(v.email),
        site: texto(v.site),
        instagram: texto(v.instagram),
      },
      endereco: {
        cep: v.cep.replace(/\D/g, '') || undefined,
        logradouro: texto(v.logradouro),
        numero: texto(v.numero),
        complemento: texto(v.complemento),
        bairro: texto(v.bairro),
        cidade: texto(v.cidade),
        uf: texto(v.uf)?.toUpperCase(),
      },
      observacoes: texto(v.observacoes),
    };
  }

  private async carregarPessoas(empresaId: string): Promise<void> {
    try {
      const res = await listarTodos((page, limit) =>
        this.prestadoresServico.listar({ page, limit, q: '', ativo: true, empresa: empresaId }),
      );
      this.pessoas.set(res.data.sort((a, b) => a.nome.localeCompare(b.nome)));
    } catch {
      this.erro.set('Não foi possível carregar as pessoas desta empresa.');
    }
  }

  private async carregarEmpresa(id: string): Promise<void> {
    this.carregando.set(true);
    try {
      const e = await firstValueFrom(this.servico.buscar(id));
      this.preencher(e);
    } catch {
      this.erro.set('Não foi possível carregar esta empresa.');
    } finally {
      this.carregando.set(false);
    }
  }

  private preencher(e: EmpresaDetalhe): void {
    this.form.patchValue({
      nome: e.nome,
      razaoSocial: e.razaoSocial ?? '',
      cnpj: e.cnpj ?? '',
      papeis: e.papeis ?? [],
      email: e.contato?.email ?? '',
      site: e.contato?.site ?? '',
      instagram: e.contato?.instagram ?? '',
      cep: e.endereco?.cep ?? '',
      logradouro: e.endereco?.logradouro ?? '',
      numero: e.endereco?.numero ?? '',
      complemento: e.endereco?.complemento ?? '',
      bairro: e.endereco?.bairro ?? '',
      cidade: e.endereco?.cidade ?? '',
      uf: e.endereco?.uf ?? '',
      observacoes: e.observacoes ?? '',
    });
    this.telefones.clear();
    for (const t of e.contato?.telefones ?? []) {
      this.telefones.push(criarTelefoneForm(this.fb, t as Telefone));
    }
  }

  private mostrarErro(err: unknown): void {
    if (err instanceof HttpErrorResponse) {
      const corpo = err.error?.error;
      if (err.status === 0) {
        this.erro.set('Não foi possível falar com a API.');
        return;
      }
      if (err.status === 401) {
        this.erro.set('Sua sessão terminou. Entre de novo.');
        return;
      }
      if (err.status === 409) {
        this.erro.set('Já existe uma empresa com este CNPJ.');
        return;
      }
      if (corpo?.details?.length) {
        this.errosDeCampo.set(corpo.details);
      }
      this.erro.set(corpo?.message ?? 'Não foi possível salvar.');
      return;
    }
    this.erro.set('Erro inesperado ao salvar.');
  }
}
