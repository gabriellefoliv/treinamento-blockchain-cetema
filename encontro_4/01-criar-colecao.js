import { TokenCreateTransaction, TokenType, TokenSupplyType, CustomRoyaltyFee } from "@hiero-ledger/sdk";
import { criarCliente } from "./lib/cliente.js";
import { lerEstado, salvarEstado, hashscanToken } from "./lib/estado.js";
import { titulo, perguntar, perguntarNumero, escolher, confirmar, ok, aviso, info, executar, negrito } from "./lib/ui.js";

function sugerirSimbolo(nome) {
  const letras = nome
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9 ]/g, "")
    .split(/\s+/)
    .filter(Boolean);
  const iniciais = letras.map((p) => p[0]).join("");
  return (iniciais.length >= 2 ? iniciais : (letras[0] ?? "NFT")).toUpperCase().slice(0, 5);
}

executar(async () => {
  titulo("Criar coleção de NFTs");
  const { client, operatorId, operatorKey } = criarCliente();
  const estado = lerEstado();

  if (estado.colecao) {
    aviso(`Já existe a coleção "${estado.colecao.nome}" (${estado.colecao.tokenId}).`);
    if (!(await confirmar("Criar uma NOVA coleção mesmo assim?", false))) {
      info("Ok, mantendo a coleção atual.");
      return;
    }
  }

  const nome = await perguntar("Nome da coleção", "Rios do Brasil");
  if (Buffer.byteLength(nome) > 100) throw new Error("O nome passou de 100 bytes. Use um nome mais curto.");

  const simbolo = (await perguntar("Símbolo (até 5 letras)", sugerirSimbolo(nome))).toUpperCase().slice(0, 5);

  const tipo = await escolher("Quantos NFTs essa coleção poderá ter?", [
    "Ilimitado (posso mintar quantos quiser)",
    "Limitado (edição especial, com teto fixo)",
  ]);
  const limitada = tipo === 1;
  const maximo = limitada ? await perguntarNumero("Qual o limite de NFTs?", 10, { min: 1, max: 100000 }) : null;

  console.log(
    "\nRoyalty: porcentagem que volta para você (criador) quando o NFT é revendido POR VALOR.\n" +
    "Transferências simples entre contas, como as da aula, não cobram royalty."
  );
  const royalty = await perguntarNumero("Royalty em % (0 = sem royalty)", 0, { min: 0, max: 100 });

  console.log(`\n${negrito("Resumo")}`);
  console.log(`  Nome:      ${nome}`);
  console.log(`  Símbolo:   ${simbolo}`);
  console.log(`  Limite:    ${limitada ? maximo + " NFTs" : "ilimitado"}`);
  console.log(`  Royalty:   ${royalty}%`);
  console.log(`  Tesouraria (dona dos NFTs novos) e chaves: ${operatorId}\n`);
  if (!(await confirmar("Criar agora na testnet?", true))) return;

  let tx = new TokenCreateTransaction()
    .setTokenName(nome)
    .setTokenSymbol(simbolo)
    .setTokenType(TokenType.NonFungibleUnique)
    .setDecimals(0)
    .setInitialSupply(0) // NFT sempre começa com zero: cada unidade nasce no mint
    .setTreasuryAccountId(operatorId)
    .setSupplyType(limitada ? TokenSupplyType.Finite : TokenSupplyType.Infinite)
    .setAdminKey(operatorKey.publicKey) // permite alterar o token depois
    .setSupplyKey(operatorKey.publicKey); // permite mintar e queimar

  if (limitada) tx = tx.setMaxSupply(maximo);
  if (royalty > 0) {
    tx = tx.setCustomFees([
      new CustomRoyaltyFee().setNumerator(royalty).setDenominator(100).setFeeCollectorAccountId(operatorId),
    ]);
  }

  info("Enviando para a rede...");
  const resposta = await tx.execute(client);
  const recibo = await resposta.getReceipt(client);
  const tokenId = recibo.tokenId.toString();

  if (estado.colecao) estado.colecoesAnteriores.push({ ...estado.colecao, nfts: estado.nfts });
  estado.colecao = { tokenId, nome, simbolo, limitada, maximo, royaltyPercentual: royalty, tesouraria: operatorId.toString(), criadaEm: new Date().toISOString() };
  estado.nfts = [];
  salvarEstado(estado);

  ok(`Coleção criada! Token ID: ${tokenId}`);
  info(`HashScan: ${hashscanToken(tokenId)}`);
  info("Próximo passo:  npm run mintar");
  client.close();
});
