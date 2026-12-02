// Runtime embutido para o subdialeto BaianJSON (função 'assuntar')
function __assuntarBaianJson(texto) {
  const kw = { peca: 'PECA', 'peça': 'PECA', renca: 'RENCA', massa: 'MASSA', culhuda: 'CULHUDA', vazio: 'VAZIO' };
  const tokens = [];
  let pos = 0;
  while (pos < texto.length) {
    const ch = texto[pos];
    if (/\s/.test(ch)) { pos++; continue; }
    if (ch === '/' && texto[pos + 1] === '/') { while (pos < texto.length && texto[pos] !== '\n') pos++; continue; }
    if (ch === '"') {
      pos++;
      let s = '';
      while (pos < texto.length && texto[pos] !== '"') {
        if (texto[pos] === '\\') { pos++; s += texto[pos++]; } else { s += texto[pos++]; }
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
    if (/[\p{L}_]/u.test(ch)) {
      let w = '';
      while (pos < texto.length && /[\p{L}_]/u.test(texto[pos])) w += texto[pos++];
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

let dadosBrutos = "peca { \"cidade\": \"Salvador\", \"estado\": \"BA\", \"ativo\": massa, \"pontos\": renca [ peca { \"nome\": \"Farol da Barra\", \"aberto\": massa, \"entrada\": 15, \"observacao\": vazio }, peca { \"nome\": \"Pelourinho\", \"aberto\": massa, \"entrada\": 0, \"observacao\": \"Centro Histórico\" }, peca { \"nome\": \"Forte São Marcelo\", \"aberto\": culhuda, \"entrada\": 20, \"observacao\": \"Em manutenção\" } ] }";
let catalogo = __assuntarBaianJson(dadosBrutos);
function filtrarAbertos(listaPontos) {
  let abertos = [];
  for (let i = 0; i < listaPontos.length; i++) {
    let local = listaPontos[i];
    if (local.aberto == true) {
      abertos.push({
        destino: local.nome,
        gratuito: local.entrada == 0,
        taxa: local.entrada
      });
    }
  }
  return abertos;
}
let destinosAbertos = filtrarAbertos(catalogo.pontos);
let resumo = {
  cidade: catalogo.cidade,
  uf: catalogo.estado,
  totalAbertos: destinosAbertos.length,
  roteiro: destinosAbertos
};
console.log("=== Guia Soteropolitano (BaianJSON -> JSON) ===");
console.log(JSON.stringify(resumo, null, 2));
