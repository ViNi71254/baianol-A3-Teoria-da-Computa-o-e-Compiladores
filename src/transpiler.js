'use strict';

const { tokenizar } = require('./lexer');
const { parsear } = require('./parser');
const { gerarCodigoJS } = require('./generator');
const { parseBaianJson, transpileBaianJson } = require('./jsonSubdialect');

function transpilar(codigoBaianol) {
  const tokens = tokenizar(codigoBaianol);
  const ast = parsear(tokens);
  const codigoJs = gerarCodigoJS(ast);
  return { tokens, ast, codigoJs };
}

module.exports = {
  transpilar,
  tokenizar,
  parsear,
  gerarCodigoJS,
  parseBaianJson,
  transpileBaianJson,
};
