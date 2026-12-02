const MEDIA_MINIMA = 7;
const FREQUENCIA_MINIMA = 75;
let nomeEstudante = "Vinicius";
let notaA1 = 7.5;
let notaA2 = 8;
let notaA3 = 9;
let frequencia = 88;
let entregouTrabalho = true;
let estaSuspenso = false;
let mediaFinal = (notaA1 + notaA2 + notaA3) / 3;
console.log("=== Boletim em baianol# ===");
console.log("Estudante:", nomeEstudante);
console.log("Média Final:", mediaFinal.toFixed(2));
if (mediaFinal >= MEDIA_MINIMA && frequencia >= FREQUENCIA_MINIMA && !estaSuspenso) {
  console.log("Situação: Aprovado! Tá massa demais, pivete!");
} else if (mediaFinal >= 5 || entregouTrabalho) {
  console.log("Situação: Recuperação — bora assuntar para passar na final!");
} else {
  console.log("Situação: Reprovado — aí fedeu, precisa estudar mais no próximo semestre.");
}
