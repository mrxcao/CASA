import { ImagensEditorComponent } from '../../shared/imagens/imagens-editor.component';
import { listarTodos } from '../../shared/listar-todos';
import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ManuaisService } from '../manuais.service';
import { ItemManual, ManualDetalhe, TipoItemManual } from '../manuais.model';
import { ProdutosService } from '../../produtos/produtos.service';
import { ProdutoDetalhe } from '../../produtos/produtos.model';
import { texto } from '../../shared/contato-forms';

type TipoArquivo = Exclude<TipoItemManual, 'texto' | 'link'>;

@Component({
  selector: 'app-manual-form',
  imports: [ReactiveFormsModule, RouterLink, ImagensEditorComponent],
  templateUrl: './manual-form.component.html',
  styleUrl: './manual-form.component.css',
})
export class ManualFormComponent {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly servico = inject(ManuaisService);
  private readonly produtosServico = inject(ProdutosService);
  private readonly router = inject(Router);
  private readonly rota = inject(ActivatedRoute);

  readonly idEdicao = this.rota.snapshot.paramMap.get('id');
  readonly editando = this.idEdicao !== null;

  readonly produtos = signal<ProdutoDetalhe[]>([]);
  readonly manual = signal<ManualDetalhe | null>(null);
  readonly carregando = signal(false);
  readonly salvando = signal(false);
  readonly erro = signal<string | null>(null);
  readonly errosDeCampo = signal<{ campo: string; mensagem: string }[]>([]);
  readonly erroConteudo = signal<string | null>(null);
  readonly enviandoItem = signal(false);

  readonly form = this.fb.group({
    produto: ['', Validators.required],
    titulo: ['', [Validators.required, Validators.maxLength(150)]],
  });

  readonly textoForm = this.fb.group({
    texto: ['', [Validators.required, Validators.maxLength(20000)]],
  });
  readonly linkForm = this.fb.group({
    url: ['', [Validators.required, Validators.pattern(/^https:\/\/\S+$/)]],
  });
  readonly arquivoForm = this.fb.group({
    tipo: this.fb.control<TipoArquivo>('pdf'),
  });
  arquivoSelecionado: File | null = null;

  constructor() {
    this.carregarProdutos();
    if (this.editando) this.carregarManual(this.idEdicao as string);
  }

  rotuloItem(item: ItemManual): string {
    return item.tipo === 'texto'
      ? 'Texto'
      : item.tipo === 'link'
        ? 'Link'
        : `Arquivo (${item.tipo})`;
  }

  resumoItem(item: ItemManual): string {
    if (item.tipo === 'texto') return item.texto ?? '';
    if (item.tipo === 'link') return item.url ?? '';
    return item.arquivo?.nomeOriginal ?? '';
  }

  async salvar(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.salvando.set(true);
    this.erro.set(null);
    this.errosDeCampo.set([]);
    const v = this.form.getRawValue();
    const dados = { produto: v.produto, titulo: v.titulo.trim() };
    try {
      if (this.editando) {
        await firstValueFrom(this.servico.atualizar(this.idEdicao as string, dados));
        await this.router.navigateByUrl('/manuais');
      } else {
        // Depois de criar, abre o manual para incluir o conteúdo.
        const criado = await firstValueFrom(this.servico.criar(dados));
        await this.router.navigateByUrl(`/manuais/${criado._id}`);
      }
    } catch (err) {
      this.mostrarErro(err);
    } finally {
      this.salvando.set(false);
    }
  }

  async adicionarTexto(): Promise<void> {
    if (this.textoForm.invalid) return this.textoForm.markAllAsTouched();
    await this.executarItem(
      () =>
        this.servico.adicionarTexto(
          this.idEdicao as string,
          texto(this.textoForm.getRawValue().texto) as string,
        ),
      () => this.textoForm.reset({ texto: '' }),
    );
  }

  async adicionarLink(): Promise<void> {
    if (this.linkForm.invalid) return this.linkForm.markAllAsTouched();
    await this.executarItem(
      () =>
        this.servico.adicionarLink(this.idEdicao as string, this.linkForm.getRawValue().url.trim()),
      () => this.linkForm.reset({ url: '' }),
    );
  }

  arquivoEscolhido(evento: Event): void {
    const entrada = evento.target as HTMLInputElement;
    this.arquivoSelecionado = entrada.files?.[0] ?? null;
  }

  async enviarArquivo(): Promise<void> {
    if (!this.arquivoSelecionado) {
      this.erroConteudo.set('Escolha um arquivo.');
      return;
    }
    const arquivo = this.arquivoSelecionado;
    const tipo = this.arquivoForm.getRawValue().tipo;
    await this.executarItem(
      () => this.servico.adicionarArquivo(this.idEdicao as string, tipo, arquivo),
      () => (this.arquivoSelecionado = null),
    );
  }

  async removerItem(item: ItemManual): Promise<void> {
    if (!confirm('Remover este item do manual? O arquivo, se houver, também é apagado.')) return;
    await this.executarItem(() => this.servico.removerItem(this.idEdicao as string, item._id));
  }

  // Baixa o arquivo autenticado e salva com o nome original. Clique direto, sem pop-up.
  async baixarArquivo(item: ItemManual): Promise<void> {
    if (!item.arquivo) return;
    try {
      const blob = await firstValueFrom(this.servico.baixarArquivo(item.arquivo.chave));
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = item.arquivo.nomeOriginal;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      this.erroConteudo.set('Não foi possível baixar o arquivo.');
    }
  }

  // Toda alteração de conteúdo devolve erro na seção de conteúdo; depois recarrega o manual.
  private async executarItem(
    acao: () => ReturnType<ManuaisService['adicionarTexto']>,
    depois?: () => void,
  ): Promise<void> {
    this.enviandoItem.set(true);
    this.erroConteudo.set(null);
    try {
      await firstValueFrom(acao());
      depois?.();
      await this.recarregar();
    } catch (err) {
      this.erroConteudo.set(this.mensagemDeErro(err));
    } finally {
      this.enviandoItem.set(false);
    }
  }

  private async recarregar(): Promise<void> {
    this.manual.set(await firstValueFrom(this.servico.buscar(this.idEdicao as string)));
  }

  private async carregarProdutos(): Promise<void> {
    const res = await listarTodos((page, limit) =>
      this.produtosServico.listar({ page, limit, q: '', ativo: true }),
    );
    this.produtos.set(res.data);
  }

  private async carregarManual(id: string): Promise<void> {
    this.carregando.set(true);
    try {
      const m = await firstValueFrom(this.servico.buscar(id));
      this.form.patchValue({ produto: m.produto, titulo: m.titulo });
      this.manual.set(m);
    } catch {
      this.erro.set('Não foi possível carregar este manual.');
    } finally {
      this.carregando.set(false);
    }
  }

  private mensagemDeErro(err: unknown): string {
    if (err instanceof HttpErrorResponse) {
      if (err.status === 0) return 'Não foi possível falar com a API.';
      if (err.status === 401) return 'Sua sessão terminou. Entre de novo.';
      if (err.status === 413) return 'Arquivo grande demais para este tipo.';
      if (err.status === 415) return 'Tipo de arquivo não aceito.';
      return err.error?.error?.message ?? 'Não foi possível concluir.';
    }
    return 'Erro inesperado.';
  }

  private mostrarErro(err: unknown): void {
    if (err instanceof HttpErrorResponse && err.error?.error?.details?.length) {
      this.errosDeCampo.set(err.error.error.details);
    }
    this.erro.set(this.mensagemDeErro(err));
  }
}
