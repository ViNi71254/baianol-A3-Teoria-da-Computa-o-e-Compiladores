'use strict';

const assert = require('assert');
const fs = require('fs');
const http = require('http');
const path = require('path');
const vm = require('vm');
const { transpilar, parseBaianJson, transpileBaianJson } = require('../src/transpiler');
const { ErroLexico } = require('../src/lexer');
const { ErroSintatico } = require('../src/parser');
const { ErroBaianJson } = require('../src/jsonSubdialect');
const { criarServidor } = require('../src/server');

let passou = 0;

async function teste(nome, fn) {
  try {
    await fn();
    passou++;
    console.log(`  [OK] ${nome}`);
  } catch (err) {
    console.error(`  [FALHOU] ${nome}`);
    console.error(err);
    process.exitCode = 1;
  }
}

function requisitar(porta, metodo, rota, corpoObj) {
  return new Promise((resolve, reject) => {
    const corpo = corpoObj ? JSON.stringify(corpoObj) : null;
    const headers = corpo
      ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(corpo) }
      : {};
    const req = http.request({ hostname: '127.0.0.1', port: porta, path: rota, method: metodo, headers }, (res) => {
      let dados = '';
      res.on('data', (chunk) => { dados += chunk; });
      res.on('end', () => resolve({ status: res.statusCode, body: dados }));
    });
    req.on('error', reject);
    if (corpo) req.write(corpo);
    req.end();
  });
}

async function executarSuite() {
  console.log('=== Executando Suíte de Testes do Transpilador baianol# ===\n');

  await teste('1. Declaração de variáveis (zorra/rebocado) e aritmética', () => {
    const { codigoJs } = transpilar('rebocado a = 10; zorra b = a * 2 + 5;');
    assert.ok(codigoJs.includes('const a = 10;'));
    assert.ok(codigoJs.includes('let b = a * 2 + 5;'));
  });

  await teste('2. Condicionais (oxe/aonde) e operadores lógicos (mais/possa_ser/la_ele)', () => {
    const { codigoJs } = transpilar(`
      zorra status = "";
      oxe (massa mais la_ele culhuda) {
        status = "ok";
      } aonde {
        status = "erro";
      }
      status;
    `);
    const res = vm.runInNewContext(codigoJs);
    assert.strictEqual(res, 'ok');
  });

  await teste('3. Funções (baba/resultado) e laço arrodear (for)', () => {
    const { codigoJs } = transpilar(`
      baba somarAte(n) {
        zorra s = 0;
        arrodear (zorra i = 1; i <= n; i++) {
          s += i;
        }
        resultado s;
      }
      somarAte(5);
    `);
    const res = vm.runInNewContext(codigoJs);
    assert.strictEqual(res, 15);
  });

  await teste('4. Laço rame_rame (while), morreu_ai (break) e siga_certo (continue)', () => {
    const { codigoJs } = transpilar(`
      zorra i = 0;
      zorra soma = 0;
      rame_rame (i < 10) {
        i++;
        oxe (i == 3) { siga_certo; }
        oxe (i == 6) { morreu_ai; }
        soma += i;
      }
      soma;
    `);
    const res = vm.runInNewContext(codigoJs);
    assert.strictEqual(res, 12);
  });

  await teste('5. Tratamento de exceções (armengue/esparro/rumar)', () => {
    const { codigoJs } = transpilar(`
      zorra msg = "";
      armengue {
        rumar "falha controlada";
      } esparro (e) {
        msg = e;
      }
      msg;
    `);
    const res = vm.runInNewContext(codigoJs);
    assert.strictEqual(res, 'falha controlada');
  });

  await teste('6. Subdialeto BaianJSON standalone (.bjson -> JSON padrão)', () => {
    const bjsonPath = path.join(__dirname, '..', 'examples', 'dados_salvador.bjson');
    const texto = fs.readFileSync(bjsonPath, 'utf8');
    const obj = parseBaianJson(texto);
    assert.strictEqual(obj.cidade, 'Salvador');
    assert.strictEqual(obj.ehCapital, true);
    assert.strictEqual(obj.temNeve, false);
    assert.strictEqual(obj.patrocinador, null);
    assert.strictEqual(obj.pontosTuristicos.length, 3);

    const jsonStr = transpileBaianJson(texto);
    assert.deepStrictEqual(JSON.parse(jsonStr), obj);
  });

  await teste('7. Detecção de Erro Léxico, Erro Sintático e Erro BaianJSON', () => {
    assert.throws(() => transpilar('zorra x = @;'), ErroLexico);
    assert.throws(() => transpilar('rebocado semValor;'), ErroSintatico);
    assert.throws(() => parseBaianJson('peca { "a": desconhecido }'), ErroBaianJson);
  });

  await teste('8. Execução completa dos 3 programas de exemplo', () => {
    const dirEx = path.join(__dirname, '..', 'examples');
    const exemplos = [
      '01_media_aluno.baianol',
      '02_barraca_acaraje.baianol',
      '03_catalogo_salvador.baianol',
    ];
    for (const arq of exemplos) {
      const src = fs.readFileSync(path.join(dirEx, arq), 'utf8');
      const { codigoJs } = transpilar(src);
      const logs = [];
      vm.runInNewContext(codigoJs, {
        console: { log: (...a) => logs.push(a.join(' ')) },
      });
      assert.ok(logs.length > 0, `O programa ${arq} deveria produzir saída.`);
    }
  });

  await teste('9. Interface Web Playground (rotas /, /api/exemplos, /api/executar e /api/bjson)', async () => {
    const servidor = criarServidor();
    await new Promise((resolve) => servidor.listen(0, '127.0.0.1', resolve));
    const porta = servidor.address().port;

    try {
      const home = await requisitar(porta, 'GET', '/');
      assert.strictEqual(home.status, 200);
      assert.ok(home.body.includes('baianol# Playground'));

      const exemplos = await requisitar(porta, 'GET', '/api/exemplos');
      const exemplosJson = JSON.parse(exemplos.body);
      assert.strictEqual(exemplosJson.ok, true);
      assert.strictEqual(exemplosJson.baianol.length, 3);
      assert.strictEqual(exemplosJson.bjson.length, 1);

      const execRes = await requisitar(porta, 'POST', '/api/executar', {
        codigo: 'zorra x = 7; repare("Nota:", x);'
      });
      const execJson = JSON.parse(execRes.body);
      assert.strictEqual(execJson.ok, true);
      assert.strictEqual(execJson.saida[0].texto, 'Nota: 7');

      const bjsonRes = await requisitar(porta, 'POST', '/api/bjson', {
        codigo: 'peca { "ok": massa, "erro": culhuda, "obs": vazio }'
      });
      const bjsonJson = JSON.parse(bjsonRes.body);
      assert.strictEqual(bjsonJson.ok, true);
      assert.strictEqual(JSON.parse(bjsonJson.jsonPadrao).ok, true);
    } finally {
      await new Promise((resolve) => servidor.close(resolve));
    }
  });

  console.log(`\nTotal de testes aprovados: ${passou}`);
}

executarSuite();
