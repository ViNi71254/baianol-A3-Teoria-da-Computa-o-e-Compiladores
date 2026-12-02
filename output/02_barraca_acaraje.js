const PRECO_ACARAJE = 14;
const ADICIONAL_CAMARAO = 4.5;
function calcularTotalPedido(pedidos, limiteItens) {
  if (!pedidos || pedidos.length == 0) {
    throw "Pedido vazio! Não tem como fritar acarajé sem pedido.";
  }
  let total = 0;
  let processados = 0;
  for (let i = 0; i < pedidos.length; i++) {
    let item = pedidos[i];
    if (item == null) {
      continue;
    }
    if (processados >= limiteItens) {
      console.log("Limite da chapa atingido! Morreu aí por enquanto.");
      break;
    }
    let valorItem = PRECO_ACARAJE;
    if (item.comCamarao) {
      valorItem += ADICIONAL_CAMARAO;
    }
    total += valorItem * item.quantidade;
    processados++;
  }
  return total;
}
let comanda = [{
  cliente: "Lucas",
  quantidade: 2,
  comCamarao: true
}, null, {
  cliente: "Raí",
  quantidade: 1,
  comCamarao: false
}, {
  cliente: "Witan",
  quantidade: 3,
  comCamarao: true
}];
try {
  let valorConta = calcularTotalPedido(comanda, 3);
  console.log("=== Barraca de Acarajé - Rio Vermelho ===");
  console.log("Total da comanda: R$", valorConta.toFixed(2));
  let parcelasRestantes = 3;
  let valorParcela = valorConta / parcelasRestantes;
  while (parcelasRestantes > 0) {
    console.log("Recebendo parcela restante nº", parcelasRestantes, "- R$", valorParcela.toFixed(2));
    parcelasRestantes--;
  }
  console.log("Conta quitada com sucesso!");
} catch (erro) {
  console.log("Deu esparro no atendimento:", erro);
}
