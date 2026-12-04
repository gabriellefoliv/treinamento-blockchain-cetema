import { TokenId, TokenBurnTransaction } from "@hiero-ledger/sdk";
import { criarCliente } from "./lib/cliente.js";
import { exigirColecao, salvarEstado } from "./lib/estado.js";
import { listarNfts } from "./lib/mirror.js";
import { titulo, escolher, confirmar, ok, aviso, info, executar } from "./lib/ui.js";

executar(async () => {
  titulo("Queimar NFT");
  const estado = exigirColecao();
  const { colecao } = estado;
  const { client, operatorId } = criarCliente();

  info("Consultando NFTs na tesouraria...");
  const todos = await listarNfts(colecao.tokenId, { aguardar: true });
  const queimaveis = todos.filter((n) => !n.queimado && n.dono === operatorId.toString());
  if (queimaveis.length === 0) {
    aviso("Nenhum NFT na tesouraria. (NFTs que já foram transferidos precisam voltar para ela antes de serem queimados.)");
    return;
  }

  const nomeDe = (s) => estado.nfts.find((n) => n.serial === s)?.nome ?? "(sem nome local)";
  const i = await escolher("Qual NFT queimar?", queimaveis.map((n) => `#${n.serial}  ${nomeDe(n.serial)}`));
  const alvo = queimaveis[i];

  aviso("Isso é IRREVERSÍVEL: o NFT deixa de existir e o histórico registra a queima.");
  if (!(await confirmar(`Queimar o NFT #${alvo.serial}?`, false))) return;

  const resposta = await new TokenBurnTransaction()
    .setTokenId(TokenId.fromString(colecao.tokenId))
    .setSerials([alvo.serial])
    .execute(client);
  await resposta.getReceipt(client);

  const salvo = estado.nfts.find((n) => n.serial === alvo.serial);
  if (salvo) salvo.queimado = true;
  salvarEstado(estado);

  ok(`NFT #${alvo.serial} queimado.`);
  client.close();
});
