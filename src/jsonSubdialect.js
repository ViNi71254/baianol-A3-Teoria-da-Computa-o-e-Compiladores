'use strict';

/**
 * Transpilador do subdialeto BaianJSON (.bjson) para JSON padrão (RFC 8259).
 *
 * Lexemas do BaianJSON (extraídos do Dicionário Baianês):
 *   - peca { ... }  -> Objeto JSON { ... }  ("Peça": armário/buffet)
 *   - renca [ ... ] -> Array JSON [ ... ]   ("Renca": um monte)
 *   - massa         -> true                 ("Massa!": jóia, legal)
 *   - culhuda       -> false                ("Culhuda": mentira)
 *   - vazio         -> null                 ("Vazio": livre, disponível)
 */

class ErroBaianJson extends Error {
  constructor(mensagem, linha, coluna) {
    super(`Erro BaianJSON [linha ${linha}, coluna ${coluna}]: ${mensagem}`);
    this.name = 'ErroBaianJson';
    this.linha = linha;
    this.coluna = coluna;
  }
}

const BJSON_KEYWORDS = {
  peca: 'PECA',
  'peça': 'PECA',
  renca: 'RENCA',
  massa: 'MASSA',
  culhuda: 'CULHUDA',
  vazio: 'VAZIO',
};

function tokenizarBaianJson(texto) {
  const tokens = [];
  let pos = 0;
  let linha = 1;
  let coluna = 1;

  const atual = () => (pos < texto.length ? texto[pos] : null);
  const proximo = () => (pos + 1 < texto.length ? texto[pos + 1] : null);
  const avancar = () => {
    const ch = texto[pos++];
    if (ch === '\n') {
      linha++;
      coluna = 1;
    } else {
      coluna++;
    }
    return ch;
  };

  while (pos < texto.length) {
    const ch = atual();

    // Espaços
    if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n') {
      avancar();
      continue;
    }

    // Comentário de linha permitido no subdialeto
    if (ch === '/' && proximo() === '/') {
      while (atual() !== null && atual() !== '\n') avancar();
      continue;
    }

    const l = linha;
    const c = coluna;

    // Strings (aspas duplas conforme JSON)
    if (ch === '"') {
      avancar();
      let str = '';
      while (atual() !== null && atual() !== '"') {
        const car = avancar();
        if (car === '\\') {
          const esc = avancar();
          if (esc === null) throw new ErroBaianJson('Escape incompleto na string.', l, c);
          switch (esc) {
            case 'n': str += '\n'; break;
            case 't': str += '\t'; break;
            case 'r': str += '\r'; break;
            case '\\': str += '\\'; break;
            case '"': str += '"'; break;
            case '/': str += '/'; break;
            default: str += esc;
          }
        } else {
          str += car;
        }
      }
      if (atual() !== '"') throw new ErroBaianJson('String não fechada.', l, c);
      avancar();
      tokens.push({ tipo: 'STRING', valor: str, linha: l, coluna: c });
      continue;
    }

    // Números (inteiros, decimais e negativos)
    if ((ch >= '0' && ch <= '9') || (ch === '-' && proximo() !== null && proximo() >= '0' && proximo() <= '9')) {
      let numStr = '';
      if (ch === '-') numStr += avancar();
      while (atual() !== null && atual() >= '0' && atual() <= '9') numStr += avancar();
      if (atual() === '.') {
        numStr += avancar();
        if (atual() === null || !(atual() >= '0' && atual() <= '9')) {
          throw new ErroBaianJson('Número decimal malformado.', l, c);
        }
        while (atual() !== null && atual() >= '0' && atual() <= '9') numStr += avancar();
      }
      tokens.push({ tipo: 'NUMERO', valor: Number(numStr), linha: l, coluna: c });
      continue;
    }

    // Palavras-chave do BaianJSON
    if (/[\p{L}_]/u.test(ch)) {
      let palavra = '';
      while (atual() !== null && /[\p{L}_]/u.test(atual())) palavra += avancar();
      if (Object.prototype.hasOwnProperty.call(BJSON_KEYWORDS, palavra)) {
        tokens.push({ tipo: BJSON_KEYWORDS[palavra], valor: palavra, linha: l, coluna: c });
        continue;
      }
      throw new ErroBaianJson(`Lexema desconhecido no BaianJSON: '${palavra}'.`, l, c);
    }

    // Símbolos estruturais
    const simbolos = {
      '{': 'ABRE_CHAVE',
      '}': 'FECHA_CHAVE',
      '[': 'ABRE_COLCHETE',
      ']': 'FECHA_COLCHETE',
      ':': 'DOIS_PONTOS',
      ',': 'VIRGULA',
    };
    if (Object.prototype.hasOwnProperty.call(simbolos, ch)) {
      avancar();
      tokens.push({ tipo: simbolos[ch], valor: ch, linha: l, coluna: c });
      continue;
    }

    throw new ErroBaianJson(`Caractere inválido '${ch}'.`, l, c);
  }

  tokens.push({ tipo: 'EOF', valor: null, linha, coluna });
  return tokens;
}

class ParserBaianJson {
  constructor(tokens) {
    this.tokens = tokens;
    this.pos = 0;
  }

  espiar() {
    return this.tokens[this.pos];
  }

  avancar() {
    return this.tokens[this.pos++];
  }

  consumir(tipo, msg) {
    const tok = this.espiar();
    if (tok.tipo !== tipo) {
      throw new ErroBaianJson(`${msg} Encontrado '${tok.valor ?? tok.tipo}'.`, tok.linha, tok.coluna);
    }
    return this.avancar();
  }

  parse() {
    const valor = this.parseValor();
    if (this.espiar().tipo !== 'EOF') {
      const tok = this.espiar();
      throw new ErroBaianJson(`Conteúdo extra inesperado '${tok.valor}'.`, tok.linha, tok.coluna);
    }
    return valor;
  }

  parseValor() {
    const tok = this.espiar();
    switch (tok.tipo) {
      case 'PECA':
      case 'ABRE_CHAVE':
        return this.parseObjeto();
      case 'RENCA':
      case 'ABRE_COLCHETE':
        return this.parseArray();
      case 'STRING':
        this.avancar();
        return tok.valor;
      case 'NUMERO':
        this.avancar();
        return tok.valor;
      case 'MASSA':
        this.avancar();
        return true;
      case 'CULHUDA':
        this.avancar();
        return false;
      case 'VAZIO':
        this.avancar();
        return null;
      default:
        throw new ErroBaianJson(`Valor inesperado '${tok.valor ?? tok.tipo}'.`, tok.linha, tok.coluna);
    }
  }

  parseObjeto() {
    if (this.espiar().tipo === 'PECA') this.avancar();
    this.consumir('ABRE_CHAVE', "Esperado '{' para abrir objeto BaianJSON.");
    const obj = {};
    if (this.espiar().tipo !== 'FECHA_CHAVE') {
      while (true) {
        const chave = this.consumir('STRING', 'Chave de objeto BaianJSON deve ser string entre aspas duplas.');
        this.consumir('DOIS_PONTOS', "Esperado ':' após chave.");
        obj[chave.valor] = this.parseValor();
        if (this.espiar().tipo === 'VIRGULA') {
          this.avancar();
        } else {
          break;
        }
      }
    }
    this.consumir('FECHA_CHAVE', "Esperado '}' para fechar objeto BaianJSON.");
    return obj;
  }

  parseArray() {
    if (this.espiar().tipo === 'RENCA') this.avancar();
    this.consumir('ABRE_COLCHETE', "Esperado '[' para abrir array BaianJSON.");
    const arr = [];
    if (this.espiar().tipo !== 'FECHA_COLCHETE') {
      while (true) {
        arr.push(this.parseValor());
        if (this.espiar().tipo === 'VIRGULA') {
          this.avancar();
        } else {
          break;
        }
      }
    }
    this.consumir('FECHA_COLCHETE', "Esperado ']' para fechar array BaianJSON.");
    return arr;
  }
}

/**
 * Converte texto em BaianJSON diretamente para um valor JavaScript.
 */
function parseBaianJson(texto) {
  const tokens = tokenizarBaianJson(texto);
  const parser = new ParserBaianJson(tokens);
  return parser.parse();
}

/**
 * Transpila um texto em BaianJSON para string JSON padrão formatada.
 */
function transpileBaianJson(texto, espacos = 2) {
  const valorJs = parseBaianJson(texto);
  return JSON.stringify(valorJs, null, espacos);
}

module.exports = {
  ErroBaianJson,
  tokenizarBaianJson,
  ParserBaianJson,
  parseBaianJson,
  transpileBaianJson,
};
