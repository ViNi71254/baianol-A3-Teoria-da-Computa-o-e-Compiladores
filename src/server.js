'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const util = require('util');
const { transpilar, transpileBaianJson } = require('./transpiler');
const { tokenizarBaianJson } = require('./jsonSubdialect');

const RAIZ = path.resolve(__dirname, '..');
const DIR_PUBLIC = path.join(RAIZ, 'public');
const DIR_EXEMPLOS = path.join(RAIZ, 'examples');
const PORTA_PADRAO = Number(process.env.PORT) || 3000;

const LEXEMAS_INFO = [
  { lexema: 'zorra', token: 'LET', equivalente: 'let', significado: 'Qualquer coisa; bagunça', pagina: 'p. 25' },
  { lexema: 'rebocado', token: 'CONST', equivalente: 'const', significado: 'Com certeza', pagina: 'p. 20' },
  { lexema: 'baba', token: 'FUNCTION', equivalente: 'function', significado: 'Jogo amador / rotina em grupo', pagina: 'p. 2' },
  { lexema: 'resultado', token: 'RETURN', equivalente: 'return', significado: 'Aí então..., conclusão...', pagina: 'p. 21' },
  { lexema: 'oxe', token: 'IF', equivalente: 'if', significado: 'Expressão de espanto, surpresa', pagina: 'p. 17' },
  { lexema: 'aonde', token: 'ELSE', equivalente: 'else', significado: 'De jeito nenhum', pagina: 'p. 1' },
  { lexema: 'rame_rame', token: 'WHILE', equivalente: 'while', significado: 'Coisa comum, rotineira, repetitiva', pagina: 'p. 20' },
  { lexema: 'arrodear', token: 'FOR', equivalente: 'for', significado: 'Dar a volta num lugar', pagina: 'p. 2' },
  { lexema: 'morreu_ai', token: 'BREAK', equivalente: 'break', significado: 'Fim de papo; encerrado', pagina: 'p. 15' },
  { lexema: 'siga_certo', token: 'CONTINUE', equivalente: 'continue', significado: 'Vá em frente', pagina: 'p. 22' },
  { lexema: 'repare', token: 'PRINT', equivalente: 'console.log(...)', significado: 'Olha só, veja aqui', pagina: 'p. 21' },
  { lexema: 'massa', token: 'TRUE', equivalente: 'true', significado: 'Jóia!, Legal!', pagina: 'p. 14' },
  { lexema: 'culhuda', token: 'FALSE', equivalente: 'false', significado: 'Mentira', pagina: 'p. 6' },
  { lexema: 'vazio', token: 'NULL', equivalente: 'null', significado: 'Livre, disponível', pagina: 'p. 25' },
  { lexema: 'mais', token: 'AND', equivalente: '&&', significado: 'Com', pagina: 'p. 13' },
  { lexema: 'possa_ser', token: 'OR', equivalente: '||', significado: 'Pode ser', pagina: 'p. 19' },
  { lexema: 'la_ele', token: 'NOT', equivalente: '!', significado: 'Outra pessoa, não eu', pagina: 'p. 13' },
  { lexema: 'armengue', token: 'TRY', equivalente: 'try', significado: 'Improviso, gambiarra', pagina: 'p. 2' },
  { lexema: 'esparro', token: 'CATCH', equivalente: 'catch', significado: 'Fria, situação complicada', pagina: 'p. 10' },
  { lexema: 'rumar', token: 'THROW', equivalente: 'throw', significado: 'Jogar, lançar', pagina: 'p. 21' },
  { lexema: 'peca', token: 'OBJECT_KW', equivalente: '{ ... }', significado: 'Buffet; armário (objeto / BaianJSON)', pagina: 'p. 18' },
  { lexema: 'renca', token: 'ARRAY_KW', equivalente: '[ ... ]', significado: 'Um monte (array / BaianJSON)', pagina: 'p. 21' },
  { lexema: 'assuntar', token: 'PARSE_JSON', equivalente: 'Parser BaianJSON', significado: 'Prestar atenção', pagina: 'p. 2' },
  { lexema: 'enrolar', token: 'STRINGIFY_JSON', equivalente: 'JSON.stringify', significado: 'Embrulhar', pagina: 'p. 9' },
];

const TITULOS_EXEMPLOS = {
  '01_media_aluno.baianol': '01 — Avaliação Acadêmica (variáveis, condicionais e lógica)',
  '02_barraca_acaraje.baianol': '02 — Barraca de Acarajé (funções, laços e try/catch)',
  '03_catalogo_salvador.baianol': '03 — Guia Cultural (BaianJSON integrado)',
  'dados_salvador.bjson': 'Dados de Salvador (BaianJSON standalone)',
};

function enviarJson(res, statusCode, dados) {
  const corpo = JSON.stringify(dados);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(corpo),
  });
  res.end(corpo);
}

function lerCorpoJson(req) {
  return new Promise((resolve, reject) => {
    let dados = '';
    let tamanho = 0;
    const limite = 1024 * 1024;

    req.on('data', (chunk) => {
      tamanho += chunk.length;
      if (tamanho > limite) {
        reject(new Error('Corpo da requisição excedeu o limite de 1MB.'));
        req.destroy();
        return;
      }
      dados += chunk.toString('utf8');
    });

    req.on('end', () => {
      if (!dados) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(dados));
      } catch (_err) {
        reject(new Error('JSON inválido no corpo da requisição.'));
      }
    });

    req.on('error', reject);
  });
}

function formatarErro(err, tipoFallback) {
  let linha = typeof err.linha === 'number' ? err.linha : null;
  let coluna = typeof err.coluna === 'number' ? err.coluna : null;
  if (linha === null && err.token && typeof err.token.linha === 'number') {
    linha = err.token.linha;
    coluna = err.token.coluna;
  }
  return {
    tipo: err.name && err.name !== 'Error' ? err.name : tipoFallback,
    mensagem: err.message || String(err),
    linha,
    coluna,
  };
}

function carregarExemplos() {
  const arquivos = fs.readdirSync(DIR_EXEMPLOS).sort();
  const baianol = [];
  const bjson = [];

  for (const nome of arquivos) {
    const caminho = path.join(DIR_EXEMPLOS, nome);
    const codigo = fs.readFileSync(caminho, 'utf8');
    const item = {
      id: nome,
      nome,
      titulo: TITULOS_EXEMPLOS[nome] || nome,
      codigo,
    };
    if (nome.endsWith('.baianol')) {
      baianol.push(item);
    } else if (nome.endsWith('.bjson')) {
      bjson.push(item);
    }
  }

  return { baianol, bjson };
}

function executarCodigoJs(codigoJs) {
  const saida = [];
  const registrar = (nivel, args) => {
    saida.push({
      nivel,
      texto: util.format(...args),
    });
  };

  const sandbox = {
    console: {
      log: (...args) => registrar('log', args),
      info: (...args) => registrar('log', args),
      warn: (...args) => registrar('warn', args),
      error: (...args) => registrar('error', args),
    },
    Math,
    Date,
    JSON,
    Number,
    String,
    Boolean,
    Array,
    Object,
    parseInt,
    parseFloat,
    isNaN,
    isFinite,
  };

  const inicio = process.hrtime.bigint();
  try {
    vm.runInNewContext(codigoJs, sandbox, {
      filename: 'playground.baianol.js',
      timeout: 2000,
    });
    const duracaoMs = Number(process.hrtime.bigint() - inicio) / 1e6;
    return { ok: true, saida, tempoExecucaoMs: Number(duracaoMs.toFixed(2)) };
  } catch (err) {
    const duracaoMs = Number(process.hrtime.bigint() - inicio) / 1e6;
    return {
      ok: false,
      saida,
      tempoExecucaoMs: Number(duracaoMs.toFixed(2)),
      erro: {
        tipo: 'ErroExecucao',
        mensagem: err && err.message ? err.message : String(err),
        linha: null,
        coluna: null,
      },
    };
  }
}

function criarServidor() {
  return http.createServer(async (req, res) => {
    const urlReq = new URL(req.url, 'http://localhost');
    const rota = urlReq.pathname;

    if (req.method === 'GET' && (rota === '/' || rota === '/index.html')) {
      const htmlPath = path.join(DIR_PUBLIC, 'index.html');
      try {
        const html = fs.readFileSync(htmlPath, 'utf8');
        res.writeHead(200, {
          'Content-Type': 'text/html; charset=utf-8',
          'Content-Length': Buffer.byteLength(html),
        });
        res.end(html);
      } catch (_err) {
        enviarJson(res, 500, { ok: false, erro: { tipo: 'ErroServidor', mensagem: 'Arquivo public/index.html não encontrado.' } });
      }
      return;
    }

    if (req.method === 'GET' && rota === '/api/exemplos') {
      try {
        enviarJson(res, 200, { ok: true, ...carregarExemplos() });
      } catch (err) {
        enviarJson(res, 500, { ok: false, erro: formatarErro(err, 'ErroServidor') });
      }
      return;
    }

    if (req.method === 'GET' && rota === '/api/lexemas') {
      enviarJson(res, 200, { ok: true, lexemas: LEXEMAS_INFO });
      return;
    }

    if (req.method === 'POST' && rota === '/api/transpilar') {
      try {
        const body = await lerCorpoJson(req);
        const codigo = typeof body.codigo === 'string' ? body.codigo : '';
        const inicio = process.hrtime.bigint();
        const { tokens, ast, codigoJs } = transpilar(codigo);
        const tempoMs = Number((Number(process.hrtime.bigint() - inicio) / 1e6).toFixed(2));
        enviarJson(res, 200, { ok: true, tokens, ast, codigoJs, tempoMs });
      } catch (err) {
        enviarJson(res, 400, { ok: false, erro: formatarErro(err, 'ErroTranspilacao') });
      }
      return;
    }

    if (req.method === 'POST' && rota === '/api/executar') {
      let body;
      try {
        body = await lerCorpoJson(req);
      } catch (err) {
        enviarJson(res, 400, { ok: false, erro: formatarErro(err, 'ErroRequisicao') });
        return;
      }

      const codigo = typeof body.codigo === 'string' ? body.codigo : '';
      let resultadoTranspilacao;
      let tempoTranspilacaoMs;

      try {
        const inicioT = process.hrtime.bigint();
        resultadoTranspilacao = transpilar(codigo);
        tempoTranspilacaoMs = Number((Number(process.hrtime.bigint() - inicioT) / 1e6).toFixed(2));
      } catch (err) {
        enviarJson(res, 400, { ok: false, erro: formatarErro(err, 'ErroTranspilacao') });
        return;
      }

      const execRes = executarCodigoJs(resultadoTranspilacao.codigoJs);
      enviarJson(res, execRes.ok ? 200 : 400, {
        ok: execRes.ok,
        tokens: resultadoTranspilacao.tokens,
        ast: resultadoTranspilacao.ast,
        codigoJs: resultadoTranspilacao.codigoJs,
        saida: execRes.saida,
        tempoTranspilacaoMs,
        tempoExecucaoMs: execRes.tempoExecucaoMs,
        erro: execRes.erro || null,
      });
      return;
    }

    if (req.method === 'POST' && rota === '/api/bjson') {
      try {
        const body = await lerCorpoJson(req);
        const codigo = typeof body.codigo === 'string' ? body.codigo : '';
        const inicio = process.hrtime.bigint();
        const tokens = tokenizarBaianJson(codigo);
        const jsonPadrao = transpileBaianJson(codigo, 2);
        const tempoMs = Number((Number(process.hrtime.bigint() - inicio) / 1e6).toFixed(2));
        enviarJson(res, 200, { ok: true, tokens, jsonPadrao, tempoMs });
      } catch (err) {
        enviarJson(res, 400, { ok: false, erro: formatarErro(err, 'ErroBaianJson') });
      }
      return;
    }

    enviarJson(res, 404, { ok: false, erro: { tipo: 'NaoEncontrado', mensagem: 'Rota não encontrada.' } });
  });
}

if (require.main === module) {
  const servidor = criarServidor();
  servidor.listen(PORTA_PADRAO, () => {
    console.log(`\n================================================`);
    console.log(`  Playground baianol# rodando em:`);
    console.log(`  http://localhost:${PORTA_PADRAO}`);
    console.log(`  Pressione Ctrl + C para encerrar.`);
    console.log(`================================================\n`);
  });
}

module.exports = { criarServidor, LEXEMAS_INFO };
