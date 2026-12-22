import { Component, inject, signal } from '@angular/core';
import {
  FormArray,
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { PrestadoresService } from '../prestadores.service';
import {
  Empresa,
  Prestador,
  PrestadorEntrada,
  Telefone,
  TipoPrestador,
  TipoTelefone,
} from '../prestadores.model';

type TelefoneForm = FormGroup<{ tipo: FormControl<TipoTelefone>; numero: FormControl<string> }>;

@Component({
  selector: 'app-prestador-form',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './prestador-form.component.html',
  styleUrl: './prestador-form.component.css',
})
export class PrestadorFormComponent {
  private readonly fb = inject(FormBuilder);
  private readonly servico = inject(PrestadoresService);
  private readonly router = inject(Router);
  private readonly rota = inject(ActivatedRoute);

  readonly idEdicao = this.rota.snapshot.paramMap.get('id');
  readonly editando = this.idEdicao !== null;

  readonly tipos = signal<TipoPrestador[]>([]);
  readonly empresas = signal<Empresa[]>([]);
  readonly carregando = signal(false);
  readonly salvando = signal(false);
  readonly erro = signal<string | null>(null);
  readonly errosDeCampo = signal<{ campo: string; mensagem: string }[]>([]);

  readonly form = this.fb.nonNullable.group({
    nome: ['', [Validators.required, Validators.maxLength(150)]],
    tipos: this.fb.nonNullable.control<string[]>([], Validators.required),
    empresa: [''],
    conselho: ['', Validators.maxLength(20)],
    numeroRegistro: ['', Validators.maxLength(30)],
    ufRegistro: ['', Validators.pattern(/^([A-Za-z]{2})?$/)],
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
    nota: [''],
    observacoes: ['', Validators.maxLength(2000)],
  });

  constructor() {
    this.carregarApoio();
    if (this.editando) this.carregarPrestador(this.idEdicao as string);
  }

  get telefones(): FormArray<TelefoneForm> {
    return this.form.controls.telefones;
  }

  adicionarTelefone(): void {
    this.telefones.push(this.criarTelefone());
  }

  removerTelefone(indice: number): void {
    this.telefones.removeAt(indice);
  }

  marcado(id: string): boolean {
    return this.form.controls.tipos.value.includes(id);
  }

  alternarTipo(id: string): void {
    const atual = this.form.controls.tipos.value;
    this.form.controls.tipos.setValue(
      atual.includes(id) ? atual.filter((t) => t !== id) : [...atual, id],
    );
    this.form.controls.tipos.markAsTouched();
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
      await this.router.navigateByUrl('/prestadores');
    } catch (err) {
      this.mostrarErro(err);
    } finally {
      this.salvando.set(false);
    }
  }

  private criarTelefone(t?: Telefone): TelefoneForm {
    return this.fb.nonNullable.group({
      tipo: this.fb.nonNullable.control<TipoTelefone>(t?.tipo ?? 'celular'),
      numero: this.fb.nonNullable.control(t?.numero ?? '', Validators.pattern(/^(\+\d{10,15})?$/)),
    });
  }

  private async carregarApoio(): Promise<void> {
    const [tipos, empresas] = await Promise.all([
      firstValueFrom(this.servico.tipos()),
      firstValueFrom(this.servico.empresas()),
    ]);
    this.tipos.set(tipos.data);
    this.empresas.set(empresas.data);
  }

  private async carregarPrestador(id: string): Promise<void> {
    this.carregando.set(true);
    try {
      const p = await firstValueFrom(this.servico.buscar(id));
      this.preencher(p);
    } catch {
      this.erro.set('Não foi possível carregar este prestador.');
    } finally {
      this.carregando.set(false);
    }
  }

  private preencher(p: Prestador): void {
    this.form.patchValue({
      nome: p.nome,
      tipos: p.tipos,
      empresa: p.empresa ?? '',
      conselho: p.registroProfissional?.conselho ?? '',
      numeroRegistro: p.registroProfissional?.numero ?? '',
      ufRegistro: p.registroProfissional?.uf ?? '',
      email: p.contato?.email ?? '',
      site: p.contato?.site ?? '',
      instagram: p.contato?.instagram ?? '',
      cep: p.endereco?.cep ?? '',
      logradouro: p.endereco?.logradouro ?? '',
      numero: p.endereco?.numero ?? '',
      complemento: p.endereco?.complemento ?? '',
      bairro: p.endereco?.bairro ?? '',
      cidade: p.endereco?.cidade ?? '',
      uf: p.endereco?.uf ?? '',
      nota: p.nota ? String(p.nota) : '',
      observacoes: p.observacoes ?? '',
    });
    this.telefones.clear();
    for (const t of p.contato?.telefones ?? []) this.telefones.push(this.criarTelefone(t));
  }

  // Monta o corpo aceito pela API: sem campos vazios, com null só para remover vínculo ou nota.
  private montarCorpo(): PrestadorEntrada {
    const v = this.form.getRawValue();
    const texto = (s: string) => s.trim() || undefined;

    const telefones = this.telefones.controls
      .map((g) => g.getRawValue())
      .filter((t) => t.numero.trim())
      .map((t) => ({ tipo: t.tipo, numero: t.numero.trim() }));

    return {
      nome: v.nome.trim(),
      tipos: v.tipos,
      empresa: v.empresa || null,
      registroProfissional: {
        conselho: texto(v.conselho),
        numero: texto(v.numeroRegistro),
        uf: texto(v.ufRegistro)?.toUpperCase(),
      },
      contato: {
        telefones,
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
      nota: v.nota ? Number(v.nota) : null,
      observacoes: texto(v.observacoes),
    };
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
      if (corpo?.details?.length) {
        this.errosDeCampo.set(corpo.details);
      }
      this.erro.set(corpo?.message ?? 'Não foi possível salvar.');
      return;
    }
    this.erro.set('Erro inesperado ao salvar.');
  }
}
