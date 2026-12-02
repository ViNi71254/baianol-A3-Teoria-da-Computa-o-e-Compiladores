'use strict';

const { TOKEN_TYPES, PALAVRAS_CHAVE } = require('./tokens');

class ErroLexico extends Error {
  constructor(mensagem, linha, coluna) {
    super(`Erro Léxico [linha ${linha}, coluna ${coluna}]: ${mensagem}`);
    this.name = 'ErroLexico';
    this.linha = linha;
    this.coluna = coluna;
  }
}

class Lexer {
  constructor(codigoFonte) {
    this.codigo = codigoFonte;
    this.pos = 0;
    this.linha = 1;
    this.coluna = 1;
    this.tokens = [];
  }

  atual() {
    return this.pos < this.codigo.length ? this.codigo[this.pos] : null;
  }

  proximo(offset = 1) {
    const idx = this.pos + offset;
    return idx < this.codigo.length ? this.codigo[idx] : null;
  }

  avancar() {
    const ch = this.codigo[this.pos++];
    if (ch === '\n') {
      this.linha++;
      this.coluna = 1;
    } else {
      this.coluna++;
    }
    return ch;
  }

  ehInicioIdentificador(ch) {
    return ch !== null && /[\p{L}_$]/u.test(ch);
  }

  ehParteIdentificador(ch) {
    return ch !== null && /[\p{L}\p{N}_$]/u.test(ch);
  }

  ehDigito(ch) {
    return ch !== null && ch >= '0' && ch <= '9';
  }

  pularEspacosEComentarios() {
    while (this.pos < this.codigo.length) {
      const ch = this.atual();

      // Espaços em branco
      if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n') {
        this.avancar();
        continue;
      }

      // Comentário de linha: // ...
      if (ch === '/' && this.proximo() === '/') {
        while (this.atual() !== null && this.atual() !== '\n') {
          this.avancar();
        }
        continue;
      }

      // Comentário de bloco: /* ... */
      if (ch === '/' && this.proximo() === '*') {
        const linhaInicio = this.linha;
        const colInicio = this.coluna;
        this.avancar(); // /
        this.avancar(); // *
        let fechou = false;
        while (this.atual() !== null) {
          if (this.atual() === '*' && this.proximo() === '/') {
            this.avancar();
            this.avancar();
            fechou = true;
            break;
          }
          this.avancar();
        }
        if (!fechou) {
          throw new ErroLexico('Comentário de bloco não fechado.', linhaInicio, colInicio);
        }
        continue;
      }

      break;
    }
  }

  lerString(delimitador) {
    const linhaInicio = this.linha;
    const colInicio = this.coluna;
    this.avancar(); // consome aspa inicial
    let valor = '';

    while (this.atual() !== null && this.atual() !== delimitador) {
      const ch = this.avancar();
      if (ch === '\\') {
        const esc = this.avancar();
        if (esc === null) {
          throw new ErroLexico('String terminada inesperadamente após barra invertida.', linhaInicio, colInicio);
        }
        switch (esc) {
          case 'n': valor += '\n'; break;
          case 't': valor += '\t'; break;
          case 'r': valor += '\r'; break;
          case '\\': valor += '\\'; break;
          case '"': valor += '"'; break;
          case "'": valor += "'"; break;
          default: valor += esc;
        }
      } else if (ch === '\n') {
        throw new ErroLexico('Quebra de linha não permitida dentro de string.', linhaInicio, colInicio);
      } else {
        valor += ch;
      }
    }

    if (this.atual() !== delimitador) {
      throw new ErroLexico('String não fechada.', linhaInicio, colInicio);
    }

    this.avancar(); // consome aspa final
    return { tipo: TOKEN_TYPES.STRING, valor, linha: linhaInicio, coluna: colInicio };
  }

  lerNumero() {
    const linhaInicio = this.linha;
    const colInicio = this.coluna;
    let lexema = '';
    let temPonto = false;

    while (this.ehDigito(this.atual()) || (this.atual() === '.' && !temPonto && this.ehDigito(this.proximo()))) {
      if (this.atual() === '.') temPonto = true;
      lexema += this.avancar();
    }

    return {
      tipo: TOKEN_TYPES.NUMERO,
      valor: Number(lexema),
      lexema,
      linha: linhaInicio,
      coluna: colInicio,
    };
  }

  lerIdentificadorOuPalavraChave() {
    const linhaInicio = this.linha;
    const colInicio = this.coluna;
    let lexema = '';

    while (this.ehParteIdentificador(this.atual())) {
      lexema += this.avancar();
    }

    if (Object.prototype.hasOwnProperty.call(PALAVRAS_CHAVE, lexema)) {
      return {
        tipo: PALAVRAS_CHAVE[lexema],
        valor: lexema,
        linha: linhaInicio,
        coluna: colInicio,
      };
    }

    return {
      tipo: TOKEN_TYPES.IDENTIFICADOR,
      valor: lexema,
      linha: linhaInicio,
      coluna: colInicio,
    };
  }

  tokenizar() {
    while (this.pos < this.codigo.length) {
      this.pularEspacosEComentarios();
      if (this.pos >= this.codigo.length) break;

      const ch = this.atual();
      const linha = this.linha;
      const coluna = this.coluna;

      // Strings
      if (ch === '"' || ch === "'") {
        this.tokens.push(this.lerString(ch));
        continue;
      }

      // Números
      if (this.ehDigito(ch)) {
        this.tokens.push(this.lerNumero());
        continue;
      }

      // Identificadores e palavras-chave do baianês
      if (this.ehInicioIdentificador(ch)) {
        this.tokens.push(this.lerIdentificadorOuPalavraChave());
        continue;
      }

      // Operadores de 3 caracteres
      const tres = this.codigo.slice(this.pos, this.pos + 3);
      if (tres === '===') {
        this.avancar(); this.avancar(); this.avancar();
        this.tokens.push({ tipo: TOKEN_TYPES.IGUAL_ESTRITO, valor: '===', linha, coluna });
        continue;
      }
      if (tres === '!==') {
        this.avancar(); this.avancar(); this.avancar();
        this.tokens.push({ tipo: TOKEN_TYPES.DIF_ESTRITO, valor: '!==', linha, coluna });
        continue;
      }

      // Operadores de 2 caracteres
      const dois = this.codigo.slice(this.pos, this.pos + 2);
      const mapaDois = {
        '==': TOKEN_TYPES.IGUAL,
        '!=': TOKEN_TYPES.DIFERENTE,
        '<=': TOKEN_TYPES.MENOR_IGUAL,
        '>=': TOKEN_TYPES.MAIOR_IGUAL,
        '+=': TOKEN_TYPES.MAIS_IGUAL,
        '-=': TOKEN_TYPES.MENOS_IGUAL,
        '*=': TOKEN_TYPES.MULT_IGUAL,
        '/=': TOKEN_TYPES.DIV_IGUAL,
        '++': TOKEN_TYPES.INC,
        '--': TOKEN_TYPES.DEC,
      };
      if (Object.prototype.hasOwnProperty.call(mapaDois, dois)) {
        this.avancar(); this.avancar();
        this.tokens.push({ tipo: mapaDois[dois], valor: dois, linha, coluna });
        continue;
      }

      // Operadores e delimitadores de 1 caractere
      const mapaUm = {
        '=': TOKEN_TYPES.ATRIB,
        '<': TOKEN_TYPES.MENOR,
        '>': TOKEN_TYPES.MAIOR,
        '+': TOKEN_TYPES.SOMA,
        '-': TOKEN_TYPES.SUB,
        '*': TOKEN_TYPES.MULT,
        '/': TOKEN_TYPES.DIV,
        '%': TOKEN_TYPES.MOD,
        '(': TOKEN_TYPES.ABRE_PAREN,
        ')': TOKEN_TYPES.FECHA_PAREN,
        '{': TOKEN_TYPES.ABRE_CHAVE,
        '}': TOKEN_TYPES.FECHA_CHAVE,
        '[': TOKEN_TYPES.ABRE_COLCHETE,
        ']': TOKEN_TYPES.FECHA_COLCHETE,
        ',': TOKEN_TYPES.VIRGULA,
        ':': TOKEN_TYPES.DOIS_PONTOS,
        ';': TOKEN_TYPES.PONTO_VIRGULA,
        '.': TOKEN_TYPES.PONTO,
      };
      if (Object.prototype.hasOwnProperty.call(mapaUm, ch)) {
        this.avancar();
        this.tokens.push({ tipo: mapaUm[ch], valor: ch, linha, coluna });
        continue;
      }

      throw new ErroLexico(`Caractere inesperado '${ch}'.`, linha, coluna);
    }

    this.tokens.push({ tipo: TOKEN_TYPES.EOF, valor: null, linha: this.linha, coluna: this.coluna });
    return this.tokens;
  }
}

function tokenizar(codigoFonte) {
  return new Lexer(codigoFonte).tokenizar();
}

module.exports = { Lexer, ErroLexico, tokenizar };
