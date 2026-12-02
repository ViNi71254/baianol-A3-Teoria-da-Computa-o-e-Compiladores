'use strict';

const TOKEN_TYPES = {
  // Palavras-chave (lexemas do baianês)
  LET: 'LET',               // zorra
  CONST: 'CONST',           // rebocado
  FUNCTION: 'FUNCTION',     // baba
  RETURN: 'RETURN',         // resultado
  IF: 'IF',                 // oxe
  ELSE: 'ELSE',             // aonde
  WHILE: 'WHILE',           // rame_rame
  FOR: 'FOR',               // arrodear
  BREAK: 'BREAK',           // morreu_ai
  CONTINUE: 'CONTINUE',     // siga_certo
  PRINT: 'PRINT',           // repare
  TRUE: 'TRUE',             // massa
  FALSE: 'FALSE',           // culhuda
  NULL: 'NULL',             // vazio
  AND: 'AND',               // mais
  OR: 'OR',                 // possa_ser
  NOT: 'NOT',               // la_ele
  TRY: 'TRY',               // armengue
  CATCH: 'CATCH',           // esparro
  THROW: 'THROW',           // rumar
  OBJECT_KW: 'OBJECT_KW',   // peca (objeto / BaianJSON)
  ARRAY_KW: 'ARRAY_KW',     // renca (array / BaianJSON)
  PARSE_JSON: 'PARSE_JSON', // assuntar (parser de BaianJSON)
  STRINGIFY_JSON: 'STRINGIFY_JSON', // enrolar (serializador JSON)

  // Literais e identificadores
  IDENTIFICADOR: 'IDENTIFICADOR',
  NUMERO: 'NUMERO',
  STRING: 'STRING',

  // Operadores
  ATRIB: 'ATRIB',           // =
  MAIS_IGUAL: 'MAIS_IGUAL', // +=
  MENOS_IGUAL: 'MENOS_IGUAL', // -=
  MULT_IGUAL: 'MULT_IGUAL', // *=
  DIV_IGUAL: 'DIV_IGUAL',   // /=
  INC: 'INC',               // ++
  DEC: 'DEC',               // --

  IGUAL_ESTRITO: 'IGUAL_ESTRITO', // ===
  DIF_ESTRITO: 'DIF_ESTRITO',     // !==
  IGUAL: 'IGUAL',           // ==
  DIFERENTE: 'DIFERENTE',   // !=
  MENOR: 'MENOR',           // <
  MENOR_IGUAL: 'MENOR_IGUAL', // <=
  MAIOR: 'MAIOR',           // >
  MAIOR_IGUAL: 'MAIOR_IGUAL', // >=

  SOMA: 'SOMA',             // +
  SUB: 'SUB',               // -
  MULT: 'MULT',             // *
  DIV: 'DIV',               // /
  MOD: 'MOD',               // %

  // Delimitadores
  ABRE_PAREN: 'ABRE_PAREN',       // (
  FECHA_PAREN: 'FECHA_PAREN',     // )
  ABRE_CHAVE: 'ABRE_CHAVE',       // {
  FECHA_CHAVE: 'FECHA_CHAVE',     // }
  ABRE_COLCHETE: 'ABRE_COLCHETE', // [
  FECHA_COLCHETE: 'FECHA_COLCHETE', // ]
  VIRGULA: 'VIRGULA',             // ,
  DOIS_PONTOS: 'DOIS_PONTOS',     // :
  PONTO_VIRGULA: 'PONTO_VIRGULA', // ;
  PONTO: 'PONTO',                 // .

  EOF: 'EOF',
};

const PALAVRAS_CHAVE = {
  zorra: TOKEN_TYPES.LET,
  rebocado: TOKEN_TYPES.CONST,
  baba: TOKEN_TYPES.FUNCTION,
  resultado: TOKEN_TYPES.RETURN,
  oxe: TOKEN_TYPES.IF,
  'ôxe': TOKEN_TYPES.IF,
  oxente: TOKEN_TYPES.IF,
  aonde: TOKEN_TYPES.ELSE,
  rame_rame: TOKEN_TYPES.WHILE,
  arrodear: TOKEN_TYPES.FOR,
  morreu_ai: TOKEN_TYPES.BREAK,
  'morreu_aí': TOKEN_TYPES.BREAK,
  siga_certo: TOKEN_TYPES.CONTINUE,
  repare: TOKEN_TYPES.PRINT,
  massa: TOKEN_TYPES.TRUE,
  culhuda: TOKEN_TYPES.FALSE,
  vazio: TOKEN_TYPES.NULL,
  mais: TOKEN_TYPES.AND,
  possa_ser: TOKEN_TYPES.OR,
  la_ele: TOKEN_TYPES.NOT,
  'lá_ele': TOKEN_TYPES.NOT,
  armengue: TOKEN_TYPES.TRY,
  esparro: TOKEN_TYPES.CATCH,
  rumar: TOKEN_TYPES.THROW,
  peca: TOKEN_TYPES.OBJECT_KW,
  'peça': TOKEN_TYPES.OBJECT_KW,
  renca: TOKEN_TYPES.ARRAY_KW,
  assuntar: TOKEN_TYPES.PARSE_JSON,
  enrolar: TOKEN_TYPES.STRINGIFY_JSON,
};

module.exports = {
  TOKEN_TYPES,
  PALAVRAS_CHAVE,
};
