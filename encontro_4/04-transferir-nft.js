import { AccountId, TokenId, TransferTransaction, TokenAssociateTransaction } from "@hiero-ledger/sdk";
import { criarCliente, lerChave } from "./lib/cliente.js";
import { exigirColecao, lerContas, hashscanNft } from "./lib/estado.js";
import { listarNfts } from "./lib/mirror.js";
import { titulo, perguntar, escolher, confirmar, ok, aviso, info, executar, explicarErro } from "./lib/ui.js";

const PRECISA_ASSOCIAR = ["TOKEN_NOT_ASSOCIATED_TO_ACCOUNT", "NO_REMAINING_AUTOMATIC_ASSOCIATIONS"];
const statusDe = (e) => `${e?.status?.toString?.() ?? ""} ${e?.message ?? ""}`;

executar(async () => {
  titulo("Transferir NFT");
  const estado = exigirColecao();
  const { colecao } = estado;
  const tokenId = TokenId.fromString(colecao.tokenId);
  const { client, operatorId } = criarCliente();
  const contas = lerContas();

  info("Consultando donos atuais na rede...");
  let nfts;
  try {
    nfts = (await listarNfts(colecao.tokenId, { aguardar: true })).filter((n) => !n.queimado);
  } catch (e) {
    aviso(`Mirror Node indisponível (${e.message}). Usando o que está salvo localmente.`);
    nfts = estado.nfts.map((n) => ({ serial: n.serial, dono: operatorId.toString() }));
  }
  if (nfts.length === 0) throw new Error("Não há NFTs para transferir. Rode antes:  npm run mintar");

  const nomeDe = (serial) => estado.nfts.find((n) => n.serial === serial)?.nome ?? "(sem nome local)";
  const apelidoDe = (id) => (id === operatorId.toString() ? "você (tesouraria)" : (contas.find((c) => c.accountId === id)?.apelido ?? "externa"));

  const iNft = await escolher(
    "Qual NFT você quer transferir?",
    nfts.map((n) => `#${n.serial}  ${nomeDe(n.serial)}   dono: ${n.dono} (${apelidoDe(n.dono)})`)
  );
  const nft = nfts[iNft];

  const destinos = contas.filter((c) => c.accountId !== nft.dono);
  const opcoes = [...destinos.map((c) => `${c.apelido} (${c.accountId})`), "Digitar outro Account ID"];
  const iDestino = await escolher("Para quem?", opcoes);
  let destinoId;
  let destinoConta = null;
  if (iDestino < destinos.length) {
    destinoConta = destinos[iDestino];
    destinoId = destinoConta.accountId;
  } else {
    destinoId = (await perguntar("Account ID de destino (formato 0.0.12345)")).trim();
    destinoConta = contas.find((c) => c.accountId === destinoId) ?? null;
  }
  AccountId.fromString(destinoId); // valida o formato

  const origemConta = nft.dono === operatorId.toString() ? null : contas.find((c) => c.accountId === nft.dono);
  if (nft.dono !== operatorId.toString() && !origemConta) {
    throw new Error(`O NFT #${nft.serial} pertence a ${nft.dono}, e não tenho a chave dessa conta para assinar a saída.`);
  }

  if (!(await confirmar(`Transferir #${nft.serial} de ${nft.dono} para ${destinoId}?`, true))) return;

  async function enviar() {
    const tx = new TransferTransaction()
      .addNftTransfer(tokenId, nft.serial, AccountId.fromString(nft.dono), AccountId.fromString(destinoId))
      .freezeWith(client);
    if (origemConta) await tx.sign(lerChave(origemConta.chavePrivadaDer));
    const resposta = await tx.execute(client);
    await resposta.getReceipt(client);
  }

  try {
    await enviar();
  } catch (erro) {
    const texto = statusDe(erro);
    if (!PRECISA_ASSOCIAR.some((c) => texto.includes(c))) throw erro;

    aviso(explicarErro(erro));
    if (!destinoConta) {
      throw new Error(
        "Quem recebe precisa se associar à coleção antes (TokenAssociateTransaction), assinando com a própria chave.\n" +
        "    Peça para a pessoa associar o token " + colecao.tokenId + " na carteira dela e tente de novo."
      );
    }
    info("Tenho a chave dessa carteira: vou associar a coleção a ela e tentar de novo.");
    const assoc = new TokenAssociateTransaction().setAccountId(destinoId).setTokenIds([tokenId]).freezeWith(client);
    await assoc.sign(lerChave(destinoConta.chavePrivadaDer));
    await (await assoc.execute(client)).getReceipt(client);
    ok("Conta associada à coleção.");
    await enviar();
  }

  ok(`NFT #${nft.serial} agora é de ${destinoId}`);
  info(`HashScan: ${hashscanNft(colecao.tokenId, nft.serial)}`);
  client.close();
});
