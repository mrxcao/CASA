// Cria dados de exemplo no banco configurado no .env, para conferir a organização.
// Todos os registros têm o prefixo "EXEMPLO - " e são apagados antes de cada criação.
// Uso: node --env-file=.env scripts/exemplos.js            (limpa e recria)
//      node --env-file=.env scripts/exemplos.js --limpar   (só remove os exemplos)
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { conectarBanco, desconectarBanco } from '../src/db/mongoose.js';
import { env } from '../src/config/env.js';
import { storage } from '../src/shared/storage/index.js';
import { removerChaves, anexarImagem } from '../src/modules/arquivos/arquivo.service.js';
import * as tipos from '../src/modules/tiposPrestador/tipoPrestador.service.js';
import * as empresas from '../src/modules/empresas/empresa.service.js';
import * as lojas from '../src/modules/lojas/loja.service.js';
import * as prestadores from '../src/modules/prestadores/prestador.service.js';
import * as especialidades from '../src/modules/especialidades/especialidade.service.js';
import * as produtos from '../src/modules/produtos/produto.service.js';
import * as manuais from '../src/modules/manuais/manual.service.js';
import * as calendario from '../src/modules/calendario/calendario.service.js';
import { TipoPrestador } from '../src/modules/tiposPrestador/tipoPrestador.model.js';
import { Empresa } from '../src/modules/empresas/empresa.model.js';
import { Loja } from '../src/modules/lojas/loja.model.js';
import { Prestador } from '../src/modules/prestadores/prestador.model.js';
import { Especialidade } from '../src/modules/especialidades/especialidade.model.js';
import { Produto } from '../src/modules/produtos/produto.model.js';
import { Manual } from '../src/modules/manuais/manual.model.js';
import { Calendario } from '../src/modules/calendario/calendario.model.js';
import { TipoCalendario } from '../src/modules/tiposCalendario/tipoCalendario.model.js';
import { jpeg, pdf, png } from '../tests/helpers/arquivos.js';

const P = 'EXEMPLO - ';
const limparSo = process.argv.includes('--limpar');

// Mesmo formato que o multer entrega: um arquivo temporário com caminho, tamanho e nome.
function temporario(buffer, nome) {
  const caminho = path.join(storage.pastaTemporaria, randomUUID());
  fs.writeFileSync(caminho, buffer);
  return { path: caminho, size: buffer.length, originalname: nome };
}

function chavesDe(doc) {
  return [
    ...(doc.imagens ?? []).map((i) => i.chave),
    doc.notaFiscal?.chave,
    ...(doc.conteudo ?? []).map((c) => c.arquivo?.chave),
  ].filter(Boolean);
}

async function limpar() {
  const alvos = [
    [Calendario, 'titulo'],
    [Manual, 'titulo'],
    [Produto, 'nome'],
    [Prestador, 'nome'],
    [Especialidade, 'nome'],
    [Loja, 'nome'],
    [Empresa, 'nome'],
    [TipoPrestador, 'nome'],
  ];
  const removidos = {};
  for (const [Model, campo] of alvos) {
    const docs = await Model.find({ [campo]: new RegExp(`^${P}`) }).lean();
    await removerChaves(docs.flatMap(chavesDe));
    const { deletedCount } = await Model.deleteMany({ [campo]: new RegExp(`^${P}`) });
    removidos[Model.modelName] = deletedCount;
  }
  return removidos;
}

async function criarExemplos() {
  const tipoEletricista = await tipos.criar({
    nome: `${P}Eletricista`,
    atendeNaCasa: true,
    descricao: 'Instalações e reparos elétricos.',
  });
  const tipoDentista = await tipos.criar({ nome: `${P}Dentista`, atendeNaCasa: false });
  const tipoMedico = await tipos.criar({ nome: `${P}Médico`, atendeNaCasa: false });

  // Especialidades pertencem a um tipo (Médico → Oncologista). Um prestador pode ter várias.
  const oncologista = await especialidades.criar({
    nome: `${P}Oncologista`,
    tipo: String(tipoMedico._id),
  });
  const cardiologista = await especialidades.criar({
    nome: `${P}Cardiologista`,
    tipo: String(tipoMedico._id),
  });
  const clinico = await especialidades.criar({
    nome: `${P}Clínico geral`,
    tipo: String(tipoMedico._id),
  });
  const instalacao = await especialidades.criar({
    nome: `${P}Instalação residencial`,
    tipo: String(tipoEletricista._id),
  });
  const energiaSolar = await especialidades.criar({
    nome: `${P}Energia solar`,
    tipo: String(tipoEletricista._id),
  });
  const ortodontia = await especialidades.criar({
    nome: `${P}Ortodontia`,
    tipo: String(tipoDentista._id),
  });
  // Desativada de propósito: prestador que a usar deve receber ESPECIALIDADE_INVALIDA.
  const endodontia = await especialidades.criar({
    nome: `${P}Endodontia (desativada)`,
    tipo: String(tipoDentista._id),
  });
  await especialidades.desativar(String(endodontia._id));

  const fabricante = await empresas.criar({
    nome: `${P}Fabricante Inversor X`,
    papeis: ['fabricante'],
    contato: { site: 'https://exemplo.com', email: 'contato@exemplo.com' },
  });
  const eletrica = await empresas.criar({
    nome: `${P}Elétrica Silva`,
    papeis: ['prestadora'],
    endereco: { cidade: 'Campinas', uf: 'SP' },
  });

  const lojaOnline = await lojas.criar({
    nome: `${P}Loja online`,
    online: true,
    contato: { site: 'https://exemplo.com/loja' },
  });
  const lojaFisica = await lojas.criar({
    nome: `${P}Loja física`,
    online: false,
    endereco: {
      cep: '13010000',
      logradouro: 'Rua Exemplo',
      numero: '100',
      bairro: 'Centro',
      cidade: 'Campinas',
      uf: 'SP',
    },
  });

  const carlos = await prestadores.criar({
    nome: `${P}Carlos Eletricista`,
    tipos: [String(tipoEletricista._id)],
    especialidades: [String(instalacao._id), String(energiaSolar._id)],
    empresa: String(eletrica._id),
    contato: { telefones: [{ tipo: 'whatsapp', numero: '+5519999999999' }] },
    endereco: { cidade: 'Campinas', uf: 'SP' },
    nota: 5,
    observacoes: 'Atende urgências.',
  });
  const ana = await prestadores.criar({
    nome: `${P}Dra. Ana Dentista`,
    tipos: [String(tipoDentista._id)],
    especialidades: [String(ortodontia._id)],
    registroProfissional: { conselho: 'CRO', numero: '12345', uf: 'SP' },
    nota: 4,
  });
  // Dois médicos: um com N especialidades, outro sem nenhuma (o campo é opcional).
  await prestadores.criar({
    nome: `${P}Dr. Paulo Médico`,
    tipos: [String(tipoMedico._id)],
    especialidades: [String(oncologista._id), String(cardiologista._id)],
    registroProfissional: { conselho: 'CRM', numero: '54321', uf: 'SP' },
  });
  await prestadores.criar({
    nome: `${P}Dra. Lúcia Clínica`,
    tipos: [String(tipoMedico._id)],
    especialidades: [String(clinico._id)],
    registroProfissional: { conselho: 'CRM', numero: '99887', uf: 'SP' },
  });

  const geladeira = await produtos.criar({
    nome: `${P}Geladeira da cozinha`,
    categoria: 'eletrodoméstico',
    marca: 'Marca X',
    modelo: 'Frost 400',
    loja: String(lojaFisica._id),
    dataCompra: new Date('2026-03-10'),
    valorCentavos: 379900,
    garantiaAte: new Date('2027-03-10'),
    comodo: 'Cozinha',
  });
  const inversor = await produtos.criar({
    nome: `${P}Inversor solar`,
    categoria: 'energia',
    fabricante: String(fabricante._id),
    loja: String(lojaOnline._id),
    dataCompra: new Date('2026-06-01'),
    valorCentavos: 1250000,
    garantiaAte: new Date('2031-06-01'),
    comodo: 'Área de serviço',
  });

  // Arquivos reais: nota fiscal e foto da geladeira.
  await produtos.anexarNotaFiscal(
    String(geladeira._id),
    temporario(pdf(2048), 'nota-geladeira.pdf'),
  );
  await anexarImagem(Produto, String(geladeira._id), temporario(png(), 'geladeira.png'));
  await anexarImagem(Produto, String(geladeira._id), temporario(jpeg(), 'geladeira-verso.jpg'));

  // Manual vazio (permitido) e manual com texto, link e PDF no mesmo conteúdo.
  const manualVazio = await manuais.criar({
    produto: String(geladeira._id),
    titulo: `${P}Manual da geladeira (ainda vazio)`,
  });
  const manualCompleto = await manuais.criar({
    produto: String(inversor._id),
    titulo: `${P}Manual do inversor`,
  });
  await manuais.adicionarItem(String(manualCompleto._id), {
    tipo: 'texto',
    texto: 'Desligue o disjuntor antes de começar.',
  });
  await manuais.adicionarItem(String(manualCompleto._id), {
    tipo: 'link',
    url: 'https://exemplo.com/video-instalacao',
  });
  await manuais.adicionarArquivo(
    String(manualCompleto._id),
    'pdf',
    temporario(pdf(4096), 'manual-inversor.pdf'),
  );

  // Tipos do calendário: criados se não existirem (cadastro real, não é apagado pelo --limpar).
  const tipoVisita = await TipoCalendario.findOneAndUpdate(
    { nome: 'Visita de prestador' },
    { $setOnInsert: { nome: 'Visita de prestador', vinculo: 'prestador' } },
    { upsert: true, new: true },
  );
  const tipoCompra = await TipoCalendario.findOneAndUpdate(
    { nome: 'Compra' },
    { $setOnInsert: { nome: 'Compra', vinculo: 'produto' } },
    { upsert: true, new: true },
  );

  await calendario.criar({
    tipo: String(tipoVisita._id),
    prestador: String(carlos._id),
    entrada: new Date('2026-12-10T13:00:00-03:00'),
    saida: new Date('2026-12-10T15:00:00-03:00'),
    titulo: `${P}Troca de disjuntor`,
    descricao: 'Troca do disjuntor da cozinha.',
    valorCentavos: 15000,
    status: 'realizado',
  });
  await calendario.criar({
    tipo: String(tipoVisita._id),
    prestador: String(ana._id),
    entrada: new Date('2027-01-15T09:00:00-03:00'),
    titulo: `${P}Limpeza`,
    status: 'agendado',
  });
  await calendario.criar({
    tipo: String(tipoCompra._id),
    produto: String(inversor._id),
    loja: String(lojaOnline._id),
    entrada: new Date('2026-06-01T10:00:00Z'),
    titulo: `${P}Compra do inversor`,
    valorCentavos: 1250000,
    status: 'realizado',
  });

  return { manualVazioId: String(manualVazio._id) };
}

async function resumo() {
  const contar = async (Model) => Model.countDocuments({ nome: new RegExp(`^${P}`) });
  const manuaisComItens = await Manual.find({ titulo: new RegExp(`^${P}`) }).lean();
  return {
    banco: env.MONGODB_DB,
    tiposPrestador: await contar(TipoPrestador),
    empresas: await contar(Empresa),
    lojas: await contar(Loja),
    especialidades: await contar(Especialidade),
    prestadores: await contar(Prestador),
    produtos: await contar(Produto),
    manuais: manuaisComItens.map((m) => ({
      titulo: m.titulo,
      itens: m.conteudo.map((c) => c.tipo),
      imagens: m.imagens.length,
    })),
    calendario: await Calendario.countDocuments({ titulo: new RegExp(`^${P}`) }),
  };
}

try {
  await conectarBanco();
  const removidos = await limpar();
  console.log('Exemplos anteriores removidos:', removidos);

  if (limparSo) {
    console.log('Modo --limpar: nada criado.');
  } else {
    await criarExemplos();
    console.log('Exemplos criados:');
    console.log(JSON.stringify(await resumo(), null, 2));
  }
} catch (err) {
  console.error('Falha:', err.message);
  process.exitCode = 1;
} finally {
  await desconectarBanco();
}
