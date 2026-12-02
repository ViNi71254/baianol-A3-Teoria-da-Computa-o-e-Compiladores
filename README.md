# Transpilador `baianol` → JavaScript (Node.js)

Projeto desenvolvido para a Avaliação A3 da disciplina **Teoria da Computação e Compiladores** (UNIFACS — 2026/2).

O **baianol#** é uma linguagem de programação inspirada no **dialeto soteropolitano**, com todos os seus lexemas extraídos do *Dicionário Baianês Online* e acompanhada do subdialeto **BaianJSON** (`.bjson`). O transpilador foi implementado em **JavaScript puro (Node.js)**, sem dependências externas, seguindo a arquitetura clássica de compiladores e contando com **Interface Web (Playground IDE)** e **Interface CLI**:

1. **Analisador Léxico (`src/lexer.js`)** — tokenização com rastreamento de linha/coluna e tratamento de comentários e strings.
2. **Analisador Sintático (`src/parser.js`)** — *Recursive Descent Parser* com precedência de operadores e geração de AST.
3. **Gerador de Código (`src/generator.js`)** — percorre a AST e gera código JavaScript executável no Node.js.
4. **Subdialeto BaianJSON (`src/jsonSubdialect.js`)** — lexer, parser e transpilador dedicado para converter `.bjson` em JSON padrão (RFC 8259).
5. **Interface Web — Playground IDE (`src/server.js` e `public/index.html`)** — editor interativo no navegador servido via módulo nativo `http` do Node.js, exibindo em tempo real **Console**, **JavaScript Gerado**, **Tabela de Tokens**, **AST**, **Modo BaianJSON**, **Guia de Lexemas** e diagnóstico de erros com linha/coluna.

## Equipe

| Integrante | RA | Função / Responsabilidade |
| :--- | :--- | :--- |
| **Vinicius dos Santos Santana (Líder)** | 12724121934 | Coordenação geral, arquitetura, especificação dos lexemas e gramática EBNF |
| **Lucas Gaspar Vieira** | 12724136365 | Analisador Léxico (`lexer.js`, `tokens.js`) e tratamento de erros léxicos |
| **Raí Lapa de Souza** | 12723132815 | Analisador Sintático (`parser.js`) e construção da AST |
| **Witan Mendes Paixão Nascimento de Jesus** | 12724123796 | Gerador de Código (`generator.js`), pipeline (`transpiler.js`), CLI (`cli.js`) e servidor web (`server.js`) |
| **Vinicius de Jesus Rocha Reis** | 12724120214 | Subdialeto BaianJSON (`jsonSubdialect.js`), Interface Web (`public/index.html`), 3 programas de exemplo e testes |

## Como executar

Pré-requisito: **Node.js 16+** instalado (não é necessário rodar `npm install`).

### 1. Abrir a Interface Web (Playground IDE)

```bash
npm start
```

Depois, abra o navegador em **`http://localhost:3000`**.

### 2. Comandos via Terminal (CLI e Testes)

```bash
# Rodar a suíte de testes automatizados (inclui validação da interface web)
npm test

# Transpilar todos os exemplos (.baianol -> .js e .bjson -> .json) para a pasta output/
npm run build:examples

# Transpilar e executar os 3 programas diretamente no Node.js
npm run run:ex1
npm run run:ex2
npm run run:ex3

# Transpilar um arquivo específico em baianol#
node src/cli.js examples/01_media_aluno.baianol -o output/01_media_aluno.js --run

# Transpilar um arquivo do subdialeto BaianJSON (.bjson -> .json)
node src/cli.js --json examples/dados_salvador.bjson -o output/dados_salvador.json
```

## Principais Lexemas do `baianol#`

| Lexema | Equivalente JS / JSON | Origem no Dicionário Baianês |
| :--- | :--- | :--- |
| `zorra` | `let` | Qualquer coisa; bagunça |
| `rebocado` | `const` | Com certeza |
| `baba` | `function` | Jogo amador / rotina em grupo |
| `resultado` | `return` | Aí então..., conclusão... |
| `oxe` | `if` | Expressão de espanto, surpresa |
| `aonde` | `else` | De jeito nenhum |
| `rame_rame` | `while` | Coisa comum, rotineira, repetitiva |
| `arrodear` | `for` | Dar a volta num lugar |
| `morreu_ai` | `break` | Fim de papo; encerrado |
| `siga_certo` | `continue` | Vá em frente |
| `repare` | `console.log` | Olha só, veja aqui |
| `massa` | `true` | Jóia!, Legal! |
| `culhuda` | `false` | Mentira |
| `vazio` | `null` | Livre, disponível |
| `mais` | `&&` | Com |
| `possa_ser` | `||` | Pode ser |
| `la_ele` | `!` | Outra pessoa, não eu |
| `armengue` | `try` | Improviso, gambiarra |
| `esparro` | `catch` | Fria |
| `rumar` | `throw` | Jogar, lançar |
| `peca` | `{ ... }` | Peça (armário/buffet) — objetos e BaianJSON |
| `renca` | `[ ... ]` | Um monte — arrays e BaianJSON |
| `assuntar` | Parser BaianJSON | Prestar atenção |
| `enrolar` | `JSON.stringify` | Embrulhar |
