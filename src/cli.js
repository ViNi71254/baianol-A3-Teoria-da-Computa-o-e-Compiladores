#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { transpilar, transpileBaianJson } = require('./transpiler');

function mostrarAjuda() {
  console.log(`
Transpilador baianol# -> JavaScript (Node.js)
Uso:
  node src/cli.js <arquivo.baianol> [-o <saida.js>] [--run] [--ast]
  node src/cli.js --json <arquivo.bjson> [-o <saida.json>]
  node src/cli.js --all-examples

Opções:
  -o <caminho>     Define o arquivo de saída
  --run            Executa o código JavaScript gerado imediatamente no Node.js
  --ast            Exibe a Árvore Sintática Abstrata (AST) em JSON
  --json           Ativa o modo transpilador do subdialeto BaianJSON (.bjson -> .json)
  --all-examples   Transpila todos os programas e o .bjson da pasta examples/ para output/
`);
}

function transpilarArquivoBaianol(entrada, saida, opcoes = {}) {
  const codigoFonte = fs.readFileSync(entrada, 'utf8');
  const { ast, codigoJs } = transpilar(codigoFonte);

  if (opcoes.ast) {
    console.log(JSON.stringify(ast, null, 2));
  }

  if (saida) {
    fs.mkdirSync(path.dirname(saida), { recursive: true });
    fs.writeFileSync(saida, codigoJs, 'utf8');
    console.log(`[baianol#] Transpilado com sucesso: ${entrada} -> ${saida}`);
  } else if (!opcoes.run) {
    console.log(codigoJs);
  }

  if (opcoes.run) {
    console.log(`\n--- Executando ${path.basename(entrada)} no Node.js ---`);
    vm.runInNewContext(codigoJs, { console, process, Buffer, setTimeout, clearTimeout }, { filename: saida || entrada });
  }
}

function transpilarArquivoBjson(entrada, saida) {
  const conteudo = fs.readFileSync(entrada, 'utf8');
  const jsonPadrao = transpileBaianJson(conteudo, 2);
  if (saida) {
    fs.mkdirSync(path.dirname(saida), { recursive: true });
    fs.writeFileSync(saida, jsonPadrao + '\n', 'utf8');
    console.log(`[BaianJSON] Transpilado com sucesso: ${entrada} -> ${saida}`);
  } else {
    console.log(jsonPadrao);
  }
}

function main() {
  const args = process.argv.slice(2);
  if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
    mostrarAjuda();
    process.exit(0);
  }

  if (args.includes('--all-examples')) {
    const raiz = path.resolve(__dirname, '..');
    const dirEx = path.join(raiz, 'examples');
    const dirOut = path.join(raiz, 'output');
    fs.mkdirSync(dirOut, { recursive: true });

    const arquivos = fs.readdirSync(dirEx).sort();
    for (const arq of arquivos) {
      const fullIn = path.join(dirEx, arq);
      if (arq.endsWith('.baianol')) {
        const outName = arq.replace(/\.baianol$/, '.js');
        transpilarArquivoBaianol(fullIn, path.join(dirOut, outName));
      } else if (arq.endsWith('.bjson')) {
        const outName = arq.replace(/\.bjson$/, '.json');
        transpilarArquivoBjson(fullIn, path.join(dirOut, outName));
      }
    }
    return;
  }

  const modoJson = args.includes('--json');
  const rodar = args.includes('--run');
  const mostrarAst = args.includes('--ast');

  let saida = null;
  const idxOut = args.indexOf('-o');
  if (idxOut !== -1 && args[idxOut + 1]) {
    saida = args[idxOut + 1];
  }

  const entrada = args.find(
    (a, i) => !a.startsWith('-') && !(idxOut !== -1 && i === idxOut + 1)
  );

  if (!entrada) {
    console.error('Erro: informe o arquivo de entrada.');
    mostrarAjuda();
    process.exit(1);
  }

  try {
    if (modoJson) {
      transpilarArquivoBjson(entrada, saida);
    } else {
      transpilarArquivoBaianol(entrada, saida, { run: rodar, ast: mostrarAst });
    }
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}
