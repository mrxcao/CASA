import { ImagensEditorComponent } from '../../shared/imagens/imagens-editor.component';
import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormArray, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { LojasService } from '../lojas.service';
import { LojaDetalhe, LojaEntrada } from '../lojas.model';
import { Telefone } from '../../prestadores/prestadores.model';
import {
  criarTelefoneForm,
  telefonesDoForm,
  TelefoneForm,
  texto,
} from '../../shared/contato-forms';

@Component({
  selector: 'app-loja-form',
  imports: [ReactiveFormsModule, RouterLink, ImagensEditorComponent],
  templateUrl: './loja-form.component.html',
  styleUrl: './loja-form.component.css',
})
export class LojaFormComponent {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly servico = inject(LojasService);
  private readonly router = inject(Router);
  private readonly rota = inject(ActivatedRoute);

  readonly idEdicao = this.rota.snapshot.paramMap.get('id');
  readonly editando = this.idEdicao !== null;

  readonly carregando = signal(false);
  readonly salvando = signal(false);
  readonly erro = signal<string | null>(null);
  readonly errosDeCampo = signal<{ campo: string; mensagem: string }[]>([]);

  readonly form = this.fb.group({
    nome: ['', [Validators.required, Validators.maxLength(150)]],
    online: [false],
    cnpj: ['', Validators.pattern(/^(\d{14})?$/)],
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
    if (this.editando) this.carregarLoja(this.idEdicao as string);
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
      await this.router.navigateByUrl('/lojas');
    } catch (err) {
      this.mostrarErro(err);
    } finally {
      this.salvando.set(false);
    }
  }

  // cnpj vazio vai como null: na criação é ignorado, na edição remove o CNPJ.
  private montarCorpo(): LojaEntrada {
    const v = this.form.getRawValue();
    return {
      nome: v.nome.trim(),
      online: v.online,
      cnpj: v.cnpj.trim() || null,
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

  private async carregarLoja(id: string): Promise<void> {
    this.carregando.set(true);
    try {
      const l = await firstValueFrom(this.servico.buscar(id));
      this.preencher(l);
    } catch {
      this.erro.set('Não foi possível carregar esta loja.');
    } finally {
      this.carregando.set(false);
    }
  }

  private preencher(l: LojaDetalhe): void {
    this.form.patchValue({
      nome: l.nome,
      online: l.online,
      cnpj: l.cnpj ?? '',
      email: l.contato?.email ?? '',
      site: l.contato?.site ?? '',
      instagram: l.contato?.instagram ?? '',
      cep: l.endereco?.cep ?? '',
      logradouro: l.endereco?.logradouro ?? '',
      numero: l.endereco?.numero ?? '',
      complemento: l.endereco?.complemento ?? '',
      bairro: l.endereco?.bairro ?? '',
      cidade: l.endereco?.cidade ?? '',
      uf: l.endereco?.uf ?? '',
      observacoes: l.observacoes ?? '',
    });
    this.telefones.clear();
    for (const t of l.contato?.telefones ?? []) {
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
        this.erro.set('Já existe uma loja com este CNPJ.');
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
