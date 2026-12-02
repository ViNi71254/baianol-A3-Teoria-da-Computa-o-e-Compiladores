'use strict';

const RUNTIME_ASSUNTAR = `// Runtime embutido para o subdialeto BaianJSON (função 'assuntar')
function __assuntarBaianJson(texto) {
  const kw = { peca: 'PECA', 'peça': 'PECA', renca: 'RENCA', massa: 'MASSA', culhuda: 'CULHUDA', vazio: 'VAZIO' };
  const tokens = [];
  let pos = 0;
  while (pos < texto.length) {
    const ch = texto[pos];
    if (/\\s/.test(ch)) { pos++; continue; }
    if (ch === '/' && texto[pos + 1] === '/') { while (pos < texto.length && texto[pos] !== '\\n') pos++; continue; }
    if (ch === '"') {
      pos++;
      let s = '';
      while (pos < texto.length && texto[pos] !== '"') {
        if (texto[pos] === '\\\\') { pos++; s += texto[pos++]; } else { s += texto[pos++]; }
      }
      pos++;
      tokens.push({ t: 'STR', v: s });
      continue;
    }
    if ((ch >= '0' && ch <= '9') || (ch === '-' && texto[pos + 1] >= '0' && texto[pos + 1] <= '9')) {
      let n = '';
      if (ch === '-') n += texto[pos++];
      while (pos < texto.length && /[0-9.]/.test(texto[pos])) n += texto[pos++];
      tokens.push({ t: 'NUM', v: Number(n) });
      continue;
    }
    if (/[\\p{L}_]/u.test(ch)) {
      let w = '';
      while (pos < texto.length && /[\\p{L}_]/u.test(texto[pos])) w += texto[pos++];
      if (!kw[w]) throw new SyntaxError("Lexema desconhecido no BaianJSON: " + w);
      tokens.push({ t: kw[w], v: w });
      continue;
    }
    tokens.push({ t: ch, v: ch });
    pos++;
  }
  let i = 0;
  const parseVal = () => {
    const tok = tokens[i];
    if (tok.t === 'PECA' || tok.t === '{') {
      if (tok.t === 'PECA') i++;
      i++; // '{'
      const obj = {};
      while (tokens[i] && tokens[i].t !== '}') {
        const k = tokens[i++].v;
        i++; // ':'
        obj[k] = parseVal();
        if (tokens[i] && tokens[i].t === ',') i++;
      }
      i++; // '}'
      return obj;
    }
    if (tok.t === 'RENCA' || tok.t === '[') {
      if (tok.t === 'RENCA') i++;
      i++; // '['
      const arr = [];
      while (tokens[i] && tokens[i].t !== ']') {
        arr.push(parseVal());
        if (tokens[i] && tokens[i].t === ',') i++;
      }
      i++; // ']'
      return arr;
    }
    i++;
    if (tok.t === 'MASSA') return true;
    if (tok.t === 'CULHUDA') return false;
    if (tok.t === 'VAZIO') return null;
    return tok.v;
  };
  return parseVal();
}
`;

class GeradorJS {
  constructor() {
    this.usaAssuntar = false;
  }

  indent(nivel) {
    return '  '.repeat(nivel);
  }

  gerar(ast) {
    this.usaAssuntar = false;
    const linhas = ast.corpo.map((no) => this.gerarDeclaracao(no, 0));
    const corpoJs = linhas.join('\n');

    if (this.usaAssuntar) {
      return `${RUNTIME_ASSUNTAR}\n${corpoJs}\n`;
    }
    return `${corpoJs}\n`;
  }

  gerarDeclaracao(no, nivel) {
    const pad = this.indent(nivel);

    switch (no.tipo) {
      case 'DeclaracaoVar': {
        const kw = no.constante ? 'const' : 'let';
        if (no.inicializador) {
          return `${pad}${kw} ${no.nome} = ${this.gerarExpressao(no.inicializador, nivel)};`;
        }
        return `${pad}${kw} ${no.nome};`;
      }

      case 'DeclaracaoFuncao': {
        const params = no.parametros.join(', ');
        const bloco = this.gerarBloco(no.corpo, nivel);
        return `${pad}function ${no.nome}(${params}) ${bloco}`;
      }

      case 'Bloco':
        return `${pad}${this.gerarBloco(no, nivel)}`;

      case 'ComandoIf': {
        let codigo = `${pad}if (${this.gerarExpressao(no.condicao, nivel)}) ${this.gerarBloco(no.entao, nivel)}`;
        if (no.senao) {
          if (no.senao.tipo === 'ComandoIf') {
            codigo += ` else ${this.gerarDeclaracao(no.senao, nivel).trimStart()}`;
          } else {
            codigo += ` else ${this.gerarBloco(no.senao, nivel)}`;
          }
        }
        return codigo;
      }

      case 'ComandoWhile':
        return `${pad}while (${this.gerarExpressao(no.condicao, nivel)}) ${this.gerarBloco(no.corpo, nivel)}`;

      case 'ComandoFor': {
        let init = '';
        if (no.inicializacao) {
          if (no.inicializacao.tipo === 'DeclaracaoVar') {
            const kw = no.inicializacao.constante ? 'const' : 'let';
            const val = no.inicializacao.inicializador
              ? ` = ${this.gerarExpressao(no.inicializacao.inicializador, nivel)}`
              : '';
            init = `${kw} ${no.inicializacao.nome}${val}`;
          } else {
            init = this.gerarExpressao(no.inicializacao, nivel);
          }
        }
        const cond = no.condicao ? this.gerarExpressao(no.condicao, nivel) : '';
        const passo = no.passo ? this.gerarExpressao(no.passo, nivel) : '';
        return `${pad}for (${init}; ${cond}; ${passo}) ${this.gerarBloco(no.corpo, nivel)}`;
      }

      case 'ComandoTryCatch': {
        const tryBloco = this.gerarBloco(no.blocoTry, nivel);
        const catchBloco = this.gerarBloco(no.blocoCatch, nivel);
        return `${pad}try ${tryBloco} catch (${no.paramErro}) ${catchBloco}`;
      }

      case 'ComandoThrow':
        return `${pad}throw ${this.gerarExpressao(no.valor, nivel)};`;

      case 'ComandoReturn':
        if (no.valor) {
          return `${pad}return ${this.gerarExpressao(no.valor, nivel)};`;
        }
        return `${pad}return;`;

      case 'ComandoBreak':
        return `${pad}break;`;

      case 'ComandoContinue':
        return `${pad}continue;`;

      case 'ComandoPrint': {
        const args = no.argumentos.map((a) => this.gerarExpressao(a, nivel)).join(', ');
        return `${pad}console.log(${args});`;
      }

      case 'ComandoExpressao':
        return `${pad}${this.gerarExpressao(no.expressao, nivel)};`;

      default:
        throw new Error(`Nó de declaração não suportado no gerador: ${no.tipo}`);
    }
  }

  gerarBloco(bloco, nivel) {
    if (bloco.declaracoes.length === 0) return '{}';
    const interno = bloco.declaracoes.map((d) => this.gerarDeclaracao(d, nivel + 1)).join('\n');
    return `{\n${interno}\n${this.indent(nivel)}}`;
  }

  gerarExpressao(no, nivel) {
    switch (no.tipo) {
      case 'LiteralNumero':
        return String(no.valor);

      case 'LiteralString':
        return JSON.stringify(no.valor);

      case 'LiteralBooleano':
        return no.valor ? 'true' : 'false';

      case 'LiteralNulo':
        return 'null';

      case 'Identificador':
        return no.nome;

      case 'Atribuicao':
        return `${this.gerarExpressao(no.esquerda, nivel)} ${no.operador} ${this.gerarExpressao(no.direita, nivel)}`;

      case 'Binario':
        return `${this.gerarExpressao(no.esquerda, nivel)} ${no.operador} ${this.gerarExpressao(no.direita, nivel)}`;

      case 'Unario':
        return `${no.operador}${this.gerarExpressao(no.operando, nivel)}`;

      case 'PosFixo':
        return `${this.gerarExpressao(no.operando, nivel)}${no.operador}`;

      case 'Agrupamento':
        return `(${this.gerarExpressao(no.expressao, nivel)})`;

      case 'Chamada': {
        const alvo = this.gerarExpressao(no.alvo, nivel);
        const args = no.argumentos.map((a) => this.gerarExpressao(a, nivel)).join(', ');
        return `${alvo}(${args})`;
      }

      case 'ChamadaAssuntar': {
        this.usaAssuntar = true;
        const args = no.argumentos.map((a) => this.gerarExpressao(a, nivel)).join(', ');
        return `__assuntarBaianJson(${args})`;
      }

      case 'ChamadaEnrolar': {
        const args = no.argumentos.map((a) => this.gerarExpressao(a, nivel)).join(', ');
        return `JSON.stringify(${args})`;
      }

      case 'AcessoPropriedade':
        return `${this.gerarExpressao(no.objeto, nivel)}.${no.propriedade}`;

      case 'AcessoIndice':
        return `${this.gerarExpressao(no.objeto, nivel)}[${this.gerarExpressao(no.indice, nivel)}]`;

      case 'LiteralObjeto': {
        if (no.propriedades.length === 0) return '{}';
        const props = no.propriedades.map((p) => {
          const chaveFmt = p.chaveEhString ? JSON.stringify(p.chave) : p.chave;
          return `${this.indent(nivel + 1)}${chaveFmt}: ${this.gerarExpressao(p.valor, nivel + 1)}`;
        });
        return `{\n${props.join(',\n')}\n${this.indent(nivel)}}`;
      }

      case 'LiteralArray': {
        if (no.elementos.length === 0) return '[]';
        const els = no.elementos.map((e) => this.gerarExpressao(e, nivel));
        return `[${els.join(', ')}]`;
      }

      default:
        throw new Error(`Nó de expressão não suportado no gerador: ${no.tipo}`);
    }
  }
}

function gerarCodigoJS(ast) {
  return new GeradorJS().gerar(ast);
}

module.exports = { GeradorJS, gerarCodigoJS };
