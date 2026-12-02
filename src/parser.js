'use strict';

const { TOKEN_TYPES } = require('./tokens');

class ErroSintatico extends Error {
  constructor(mensagem, token) {
    const loc = token ? `[linha ${token.linha}, coluna ${token.coluna}]` : '[fim de arquivo]';
    super(`Erro Sintático ${loc}: ${mensagem}`);
    this.name = 'ErroSintatico';
    this.token = token;
  }
}

class Parser {
  constructor(tokens) {
    this.tokens = tokens;
    this.pos = 0;
  }

  espiar(offset = 0) {
    const idx = this.pos + offset;
    return idx < this.tokens.length ? this.tokens[idx] : this.tokens[this.tokens.length - 1];
  }

  avancar() {
    const token = this.espiar();
    if (token.tipo !== TOKEN_TYPES.EOF) {
      this.pos++;
    }
    return token;
  }

  verificar(tipo) {
    return this.espiar().tipo === tipo;
  }

  casar(...tipos) {
    for (const tipo of tipos) {
      if (this.verificar(tipo)) {
        return this.avancar();
      }
    }
    return null;
  }

  consumir(tipo, mensagem) {
    if (this.verificar(tipo)) {
      return this.avancar();
    }
    const atual = this.espiar();
    throw new ErroSintatico(`${mensagem} Encontrado '${atual.valor ?? atual.tipo}'.`, atual);
  }

  pontoVirgulaOpcional() {
    this.casar(TOKEN_TYPES.PONTO_VIRGULA);
  }

  parsePrograma() {
    const corpo = [];
    while (!this.verificar(TOKEN_TYPES.EOF)) {
      corpo.push(this.parseDeclaracao());
    }
    return { tipo: 'Programa', corpo };
  }

  parseDeclaracao() {
    const tok = this.espiar();

    switch (tok.tipo) {
      case TOKEN_TYPES.LET:
      case TOKEN_TYPES.CONST:
        return this.parseDeclaracaoVar(true);
      case TOKEN_TYPES.FUNCTION:
        return this.parseDeclaracaoFuncao();
      case TOKEN_TYPES.IF:
        return this.parseIf();
      case TOKEN_TYPES.WHILE:
        return this.parseWhile();
      case TOKEN_TYPES.FOR:
        return this.parseFor();
      case TOKEN_TYPES.TRY:
        return this.parseTryCatch();
      case TOKEN_TYPES.THROW:
        return this.parseThrow();
      case TOKEN_TYPES.RETURN:
        return this.parseReturn();
      case TOKEN_TYPES.BREAK:
        this.avancar();
        this.pontoVirgulaOpcional();
        return { tipo: 'ComandoBreak' };
      case TOKEN_TYPES.CONTINUE:
        this.avancar();
        this.pontoVirgulaOpcional();
        return { tipo: 'ComandoContinue' };
      case TOKEN_TYPES.PRINT:
        return this.parsePrint();
      case TOKEN_TYPES.ABRE_CHAVE:
        return this.parseBloco();
      default: {
        const expressao = this.parseExpressao();
        this.pontoVirgulaOpcional();
        return { tipo: 'ComandoExpressao', expressao };
      }
    }
  }

  parseDeclaracaoVar(consumirPontoVirgula = true) {
    const kw = this.avancar();
    const constante = kw.tipo === TOKEN_TYPES.CONST;
    const id = this.consumir(TOKEN_TYPES.IDENTIFICADOR, "Esperado nome da variável após 'zorra' ou 'rebocado'.");

    let inicializador = null;
    if (this.casar(TOKEN_TYPES.ATRIB)) {
      inicializador = this.parseExpressao();
    } else if (constante) {
      throw new ErroSintatico("Constante declarada com 'rebocado' precisa ser inicializada.", id);
    }

    if (consumirPontoVirgula) {
      this.pontoVirgulaOpcional();
    }

    return {
      tipo: 'DeclaracaoVar',
      constante,
      nome: id.valor,
      inicializador,
    };
  }

  parseDeclaracaoFuncao() {
    this.consumir(TOKEN_TYPES.FUNCTION, "Esperado 'baba'.");
    const nome = this.consumir(TOKEN_TYPES.IDENTIFICADOR, "Esperado nome da função após 'baba'.");
    this.consumir(TOKEN_TYPES.ABRE_PAREN, "Esperado '(' após o nome da função.");

    const parametros = [];
    if (!this.verificar(TOKEN_TYPES.FECHA_PAREN)) {
      do {
        const param = this.consumir(TOKEN_TYPES.IDENTIFICADOR, 'Esperado nome de parâmetro.');
        parametros.push(param.valor);
      } while (this.casar(TOKEN_TYPES.VIRGULA));
    }

    this.consumir(TOKEN_TYPES.FECHA_PAREN, "Esperado ')' após os parâmetros.");
    const corpo = this.parseBloco();

    return {
      tipo: 'DeclaracaoFuncao',
      nome: nome.valor,
      parametros,
      corpo,
    };
  }

  parseBloco() {
    this.consumir(TOKEN_TYPES.ABRE_CHAVE, "Esperado '{' para abrir bloco.");
    const declaracoes = [];
    while (!this.verificar(TOKEN_TYPES.FECHA_CHAVE) && !this.verificar(TOKEN_TYPES.EOF)) {
      declaracoes.push(this.parseDeclaracao());
    }
    this.consumir(TOKEN_TYPES.FECHA_CHAVE, "Esperado '}' para fechar bloco.");
    return { tipo: 'Bloco', declaracoes };
  }

  parseIf() {
    this.consumir(TOKEN_TYPES.IF, "Esperado 'oxe'.");
    this.consumir(TOKEN_TYPES.ABRE_PAREN, "Esperado '(' após 'oxe'.");
    const condicao = this.parseExpressao();
    this.consumir(TOKEN_TYPES.FECHA_PAREN, "Esperado ')' após condição do 'oxe'.");
    const entao = this.parseBloco();

    let senao = null;
    if (this.casar(TOKEN_TYPES.ELSE)) {
      if (this.verificar(TOKEN_TYPES.IF)) {
        senao = this.parseIf();
      } else {
        senao = this.parseBloco();
      }
    }

    return { tipo: 'ComandoIf', condicao, entao, senao };
  }

  parseWhile() {
    this.consumir(TOKEN_TYPES.WHILE, "Esperado 'rame_rame'.");
    this.consumir(TOKEN_TYPES.ABRE_PAREN, "Esperado '(' após 'rame_rame'.");
    const condicao = this.parseExpressao();
    this.consumir(TOKEN_TYPES.FECHA_PAREN, "Esperado ')' após condição do 'rame_rame'.");
    const corpo = this.parseBloco();
    return { tipo: 'ComandoWhile', condicao, corpo };
  }

  parseFor() {
    this.consumir(TOKEN_TYPES.FOR, "Esperado 'arrodear'.");
    this.consumir(TOKEN_TYPES.ABRE_PAREN, "Esperado '(' após 'arrodear'.");

    let inicializacao = null;
    if (!this.verificar(TOKEN_TYPES.PONTO_VIRGULA)) {
      if (this.verificar(TOKEN_TYPES.LET) || this.verificar(TOKEN_TYPES.CONST)) {
        inicializacao = this.parseDeclaracaoVar(false);
      } else {
        inicializacao = this.parseExpressao();
      }
    }
    this.consumir(TOKEN_TYPES.PONTO_VIRGULA, "Esperado ';' após inicialização do 'arrodear'.");

    let condicao = null;
    if (!this.verificar(TOKEN_TYPES.PONTO_VIRGULA)) {
      condicao = this.parseExpressao();
    }
    this.consumir(TOKEN_TYPES.PONTO_VIRGULA, "Esperado ';' após condição do 'arrodear'.");

    let passo = null;
    if (!this.verificar(TOKEN_TYPES.FECHA_PAREN)) {
      passo = this.parseExpressao();
    }
    this.consumir(TOKEN_TYPES.FECHA_PAREN, "Esperado ')' após cabeçalho do 'arrodear'.");

    const corpo = this.parseBloco();
    return { tipo: 'ComandoFor', inicializacao, condicao, passo, corpo };
  }

  parseTryCatch() {
    this.consumir(TOKEN_TYPES.TRY, "Esperado 'armengue'.");
    const blocoTry = this.parseBloco();
    this.consumir(TOKEN_TYPES.CATCH, "Esperado 'esparro' após bloco 'armengue'.");
    this.consumir(TOKEN_TYPES.ABRE_PAREN, "Esperado '(' após 'esparro'.");
    const paramErro = this.consumir(TOKEN_TYPES.IDENTIFICADOR, "Esperado identificador de erro em 'esparro'.");
    this.consumir(TOKEN_TYPES.FECHA_PAREN, "Esperado ')' após identificador de erro.");
    const blocoCatch = this.parseBloco();

    return {
      tipo: 'ComandoTryCatch',
      blocoTry,
      paramErro: paramErro.valor,
      blocoCatch,
    };
  }

  parseThrow() {
    this.consumir(TOKEN_TYPES.THROW, "Esperado 'rumar'.");
    const valor = this.parseExpressao();
    this.pontoVirgulaOpcional();
    return { tipo: 'ComandoThrow', valor };
  }

  parseReturn() {
    this.consumir(TOKEN_TYPES.RETURN, "Esperado 'resultado'.");
    let valor = null;
    if (
      !this.verificar(TOKEN_TYPES.PONTO_VIRGULA) &&
      !this.verificar(TOKEN_TYPES.FECHA_CHAVE) &&
      !this.verificar(TOKEN_TYPES.EOF)
    ) {
      valor = this.parseExpressao();
    }
    this.pontoVirgulaOpcional();
    return { tipo: 'ComandoReturn', valor };
  }

  parsePrint() {
    this.consumir(TOKEN_TYPES.PRINT, "Esperado 'repare'.");
    this.consumir(TOKEN_TYPES.ABRE_PAREN, "Esperado '(' após 'repare'.");
    const argumentos = this.parseListaArgumentos();
    this.consumir(TOKEN_TYPES.FECHA_PAREN, "Esperado ')' após argumentos de 'repare'.");
    this.pontoVirgulaOpcional();
    return { tipo: 'ComandoPrint', argumentos };
  }

  parseListaArgumentos() {
    const args = [];
    if (!this.verificar(TOKEN_TYPES.FECHA_PAREN)) {
      do {
        args.push(this.parseExpressao());
      } while (this.casar(TOKEN_TYPES.VIRGULA));
    }
    return args;
  }

  // ===== Expressões com precedência =====

  parseExpressao() {
    return this.parseAtribuicao();
  }

  parseAtribuicao() {
    const esquerda = this.parseOu();
    const op = this.casar(
      TOKEN_TYPES.ATRIB,
      TOKEN_TYPES.MAIS_IGUAL,
      TOKEN_TYPES.MENOS_IGUAL,
      TOKEN_TYPES.MULT_IGUAL,
      TOKEN_TYPES.DIV_IGUAL
    );
    if (op) {
      const direita = this.parseAtribuicao();
      return { tipo: 'Atribuicao', operador: op.valor, esquerda, direita };
    }
    return esquerda;
  }

  parseOu() {
    let no = this.parseE();
    while (this.casar(TOKEN_TYPES.OR)) {
      const direita = this.parseE();
      no = { tipo: 'Binario', operador: '||', esquerda: no, direita };
    }
    return no;
  }

  parseE() {
    let no = this.parseIgualdade();
    while (this.casar(TOKEN_TYPES.AND)) {
      const direita = this.parseIgualdade();
      no = { tipo: 'Binario', operador: '&&', esquerda: no, direita };
    }
    return no;
  }

  parseIgualdade() {
    let no = this.parseComparacao();
    let op;
    while (
      (op = this.casar(
        TOKEN_TYPES.IGUAL_ESTRITO,
        TOKEN_TYPES.DIF_ESTRITO,
        TOKEN_TYPES.IGUAL,
        TOKEN_TYPES.DIFERENTE
      ))
    ) {
      const direita = this.parseComparacao();
      no = { tipo: 'Binario', operador: op.valor, esquerda: no, direita };
    }
    return no;
  }

  parseComparacao() {
    let no = this.parseAdicao();
    let op;
    while (
      (op = this.casar(
        TOKEN_TYPES.MENOR,
        TOKEN_TYPES.MENOR_IGUAL,
        TOKEN_TYPES.MAIOR,
        TOKEN_TYPES.MAIOR_IGUAL
      ))
    ) {
      const direita = this.parseAdicao();
      no = { tipo: 'Binario', operador: op.valor, esquerda: no, direita };
    }
    return no;
  }

  parseAdicao() {
    let no = this.parseMultiplicacao();
    let op;
    while ((op = this.casar(TOKEN_TYPES.SOMA, TOKEN_TYPES.SUB))) {
      const direita = this.parseMultiplicacao();
      no = { tipo: 'Binario', operador: op.valor, esquerda: no, direita };
    }
    return no;
  }

  parseMultiplicacao() {
    let no = this.parseUnario();
    let op;
    while ((op = this.casar(TOKEN_TYPES.MULT, TOKEN_TYPES.DIV, TOKEN_TYPES.MOD))) {
      const direita = this.parseUnario();
      no = { tipo: 'Binario', operador: op.valor, esquerda: no, direita };
    }
    return no;
  }

  parseUnario() {
    if (this.casar(TOKEN_TYPES.NOT)) {
      return { tipo: 'Unario', operador: '!', operando: this.parseUnario() };
    }
    const op = this.casar(TOKEN_TYPES.SUB, TOKEN_TYPES.SOMA);
    if (op) {
      return { tipo: 'Unario', operador: op.valor, operando: this.parseUnario() };
    }
    return this.parsePosFixo();
  }

  parsePosFixo() {
    let no = this.parsePrimario();

    while (true) {
      if (this.casar(TOKEN_TYPES.ABRE_PAREN)) {
        const argumentos = this.parseListaArgumentos();
        this.consumir(TOKEN_TYPES.FECHA_PAREN, "Esperado ')' na chamada de função.");
        no = { tipo: 'Chamada', alvo: no, argumentos };
      } else if (this.casar(TOKEN_TYPES.PONTO)) {
        const prop = this.consumir(TOKEN_TYPES.IDENTIFICADOR, "Esperado nome de propriedade após '.'.");
        no = { tipo: 'AcessoPropriedade', objeto: no, propriedade: prop.valor };
      } else if (this.casar(TOKEN_TYPES.ABRE_COLCHETE)) {
        const indice = this.parseExpressao();
        this.consumir(TOKEN_TYPES.FECHA_COLCHETE, "Esperado ']' após índice.");
        no = { tipo: 'AcessoIndice', objeto: no, indice };
      } else if (this.verificar(TOKEN_TYPES.INC) || this.verificar(TOKEN_TYPES.DEC)) {
        const op = this.avancar();
        no = { tipo: 'PosFixo', operador: op.valor, operando: no };
      } else {
        break;
      }
    }

    return no;
  }

  parsePrimario() {
    const tok = this.espiar();

    if (this.casar(TOKEN_TYPES.NUMERO)) {
      return { tipo: 'LiteralNumero', valor: tok.valor };
    }
    if (this.casar(TOKEN_TYPES.STRING)) {
      return { tipo: 'LiteralString', valor: tok.valor };
    }
    if (this.casar(TOKEN_TYPES.TRUE)) {
      return { tipo: 'LiteralBooleano', valor: true };
    }
    if (this.casar(TOKEN_TYPES.FALSE)) {
      return { tipo: 'LiteralBooleano', valor: false };
    }
    if (this.casar(TOKEN_TYPES.NULL)) {
      return { tipo: 'LiteralNulo' };
    }
    if (this.casar(TOKEN_TYPES.IDENTIFICADOR)) {
      return { tipo: 'Identificador', nome: tok.valor };
    }
    if (this.casar(TOKEN_TYPES.PARSE_JSON)) {
      this.consumir(TOKEN_TYPES.ABRE_PAREN, "Esperado '(' após 'assuntar'.");
      const argumentos = this.parseListaArgumentos();
      this.consumir(TOKEN_TYPES.FECHA_PAREN, "Esperado ')' após argumentos de 'assuntar'.");
      return { tipo: 'ChamadaAssuntar', argumentos };
    }
    if (this.casar(TOKEN_TYPES.STRINGIFY_JSON)) {
      this.consumir(TOKEN_TYPES.ABRE_PAREN, "Esperado '(' após 'enrolar'.");
      const argumentos = this.parseListaArgumentos();
      this.consumir(TOKEN_TYPES.FECHA_PAREN, "Esperado ')' após argumentos de 'enrolar'.");
      return { tipo: 'ChamadaEnrolar', argumentos };
    }
    if (this.verificar(TOKEN_TYPES.OBJECT_KW) || this.verificar(TOKEN_TYPES.ABRE_CHAVE)) {
      return this.parseObjetoLiteral();
    }
    if (this.verificar(TOKEN_TYPES.ARRAY_KW) || this.verificar(TOKEN_TYPES.ABRE_COLCHETE)) {
      return this.parseArrayLiteral();
    }
    if (this.casar(TOKEN_TYPES.ABRE_PAREN)) {
      const expr = this.parseExpressao();
      this.consumir(TOKEN_TYPES.FECHA_PAREN, "Esperado ')' para fechar agrupamento.");
      return { tipo: 'Agrupamento', expressao: expr };
    }

    throw new ErroSintatico(`Token inesperado '${tok.valor ?? tok.tipo}' ao analisar expressão.`, tok);
  }

  parseObjetoLiteral() {
    this.casar(TOKEN_TYPES.OBJECT_KW); // 'peca' opcional
    this.consumir(TOKEN_TYPES.ABRE_CHAVE, "Esperado '{' para iniciar objeto (peca).");
    const propriedades = [];

    if (!this.verificar(TOKEN_TYPES.FECHA_CHAVE)) {
      do {
        if (this.verificar(TOKEN_TYPES.FECHA_CHAVE)) break; // permite vírgula final
        const chaveTok = this.espiar();
        let chave;
        let chaveEhString = false;
        if (this.casar(TOKEN_TYPES.STRING)) {
          chave = chaveTok.valor;
          chaveEhString = true;
        } else if (this.casar(TOKEN_TYPES.IDENTIFICADOR)) {
          chave = chaveTok.valor;
        } else {
          throw new ErroSintatico('Esperado chave (identificador ou string) no objeto.', chaveTok);
        }
        this.consumir(TOKEN_TYPES.DOIS_PONTOS, "Esperado ':' após chave do objeto.");
        const valor = this.parseExpressao();
        propriedades.push({ chave, chaveEhString, valor });
      } while (this.casar(TOKEN_TYPES.VIRGULA));
    }

    this.consumir(TOKEN_TYPES.FECHA_CHAVE, "Esperado '}' para fechar objeto.");
    return { tipo: 'LiteralObjeto', propriedades };
  }

  parseArrayLiteral() {
    this.casar(TOKEN_TYPES.ARRAY_KW); // 'renca' opcional
    this.consumir(TOKEN_TYPES.ABRE_COLCHETE, "Esperado '[' para iniciar lista (renca).");
    const elementos = [];

    if (!this.verificar(TOKEN_TYPES.FECHA_COLCHETE)) {
      do {
        if (this.verificar(TOKEN_TYPES.FECHA_COLCHETE)) break; // permite vírgula final
        elementos.push(this.parseExpressao());
      } while (this.casar(TOKEN_TYPES.VIRGULA));
    }

    this.consumir(TOKEN_TYPES.FECHA_COLCHETE, "Esperado ']' para fechar lista.");
    return { tipo: 'LiteralArray', elementos };
  }
}

function parsear(tokens) {
  return new Parser(tokens).parsePrograma();
}

module.exports = { Parser, ErroSintatico, parsear };
