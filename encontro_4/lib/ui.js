import readline from "node:readline";

const cor = (codigo) => (texto) =>
  process.stdout.isTTY ? `\x1b[${codigo}m${texto}\x1b[0m` : String(texto);

export const negrito = cor(1);
export const cinza = cor(90);
export const vermelho = cor(31);
export const verde = cor(32);
export const amarelo = cor(33);
export const ciano = cor(36);

export const ok = (t) => console.log(`${verde("[ok]")} ${t}`);
export const aviso = (t) => console.log(`${amarelo("[!]")} ${t}`);
export const falha = (t) => console.log(`${vermelho("[x]")} ${t}`);
export const info = (t) => console.log(`${ciano("->")} ${t}`);

export function titulo(texto) {
  const linha = "=".repeat(Math.max(texto.length + 4, 40));
  console.log(`\n${ciano(linha)}\n${negrito("  " + texto)}\n${ciano(linha)}\n`);
}

let rl = null;
let fim = false;
const fila = [];
const esperando = [];

function iniciar() {
  if (rl) return;
  rl = readline.createInterface({ input: process.stdin, terminal: false });
  rl.on("line", (linha) => {
    const espera = esperando.shift();
    if (espera) espera(linha);
    else fila.push(linha);
  });
  rl.on("close", () => {
    fim = true;
    while (esperando.length) esperando.shift()(null);
  });
}

function lerLinha() {
  iniciar();
  if (fila.length) return Promise.resolve(fila.shift());
  if (fim) return Promise.resolve(null);
  return new Promise((resolve) => esperando.push(resolve));
}

export function fechar() {
  if (rl) rl.close();
}

export async function perguntar(texto, padrao = "") {
  const dica = padrao !== "" ? cinza(` [${padrao}]`) : "";
  process.stdout.write(`${texto}${dica}: `);
  const linha = await lerLinha();
  if (linha === null) {
    process.stdout.write("\n");
    return String(padrao);
  }
  const valor = linha.trim();
  return valor === "" ? String(padrao) : valor;
}

export async function perguntarNumero(texto, padrao, { min = -Infinity, max = Infinity } = {}) {
  for (; ;) {
    const resposta = await perguntar(texto, padrao);
    const n = Number(resposta);
    if (Number.isInteger(n) && n >= min && n <= max) return n;
    aviso(`Digite um número inteiro entre ${min} e ${max}.`);
  }
}

export async function escolher(pergunta, opcoes, padrao = 1) {
  console.log(`\n${negrito(pergunta)}`);
  opcoes.forEach((o, i) => console.log(`  ${amarelo(String(i + 1).padStart(2))}) ${o}`));
  for (; ;) {
    const resposta = await perguntar("Sua escolha", padrao);
    const n = Number(resposta);
    if (Number.isInteger(n) && n >= 1 && n <= opcoes.length) return n - 1;
    aviso(`Escolha um número de 1 a ${opcoes.length}.`);
  }
}

export async function confirmar(texto, padrao = true) {
  const resposta = (await perguntar(`${texto} (${padrao ? "S/n" : "s/N"})`, "")).toLowerCase();
  if (resposta === "") return padrao;
  return ["s", "sim", "y", "yes"].includes(resposta);
}

const DICAS = [
  ["INSUFFICIENT_PAYER_BALANCE", "Saldo insuficiente na conta operadora. Peça mais HBAR de teste no portal.hedera.com."],
  ["INVALID_SIGNATURE", "Assinatura inválida: a OPERATOR_KEY não corresponde à OPERATOR_ID. Confira se copiou a 'DER Encoded Private Key' da MESMA conta."],
  ["TOKEN_MAX_SUPPLY_REACHED", "A coleção atingiu o limite de NFTs (suprimento máximo). Crie outra coleção ou use suprimento ilimitado."],
  ["TOKEN_NOT_ASSOCIATED_TO_ACCOUNT", "A conta de destino ainda não está associada ao token."],
  ["NO_REMAINING_AUTOMATIC_ASSOCIATIONS", "A conta de destino não tem mais vagas de associação automática."],
  ["SENDER_DOES_NOT_OWN_NFT_SERIAL_NO", "A conta de origem não é dona desse NFT (confira o número de série)."],
  ["INVALID_NFT_ID", "Esse número de série não existe nessa coleção."],
  ["METADATA_TOO_LONG", "O metadado do NFT passou de 100 bytes. Use um link curto (ex.: ipfs://CID)."],
  ["TOKEN_HAS_NO_SUPPLY_KEY", "Essa coleção foi criada sem Supply Key, então não dá para mintar nem queimar."],
  ["INVALID_ACCOUNT_ID", "Account ID inválido. O formato é 0.0.12345."],
  ["BUSY", "A rede está ocupada. Tente de novo em alguns segundos."],
];

export function explicarErro(erro) {
  const texto = `${erro?.status?.toString?.() ?? ""} ${erro?.message ?? erro}`;
  for (const [codigo, dica] of DICAS) {
    if (texto.includes(codigo)) return `${dica}\n    (código da rede: ${codigo})`;
  }
  return erro?.message ?? String(erro);
}

// Executa a função principal de um script, fecha a leitura e trata erros.
export async function executar(principal) {
  let codigo = 0;
  try {
    await principal();
  } catch (erro) {
    falha(explicarErro(erro));
    if (process.env.DEBUG) console.error(erro);
    codigo = 1;
  } finally {
    fechar();
  }
  process.exit(codigo || process.exitCode || 0);
}
