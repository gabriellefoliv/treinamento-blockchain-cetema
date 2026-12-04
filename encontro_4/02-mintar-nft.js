import fs from "node:fs";
import path from "node:path";
import { TokenId, TokenMintTransaction } from "@hiero-ledger/sdk";
import { criarCliente } from "./lib/cliente.js";
import { exigirColecao, salvarEstado, hashscanNft, RAIZ } from "./lib/estado.js";
import { ipfsAtivo, enviarArquivo, enviarJSON, mimeDe, urlGateway } from "./lib/ipfs.js";
import { titulo, perguntar, perguntarNumero, escolher, confirmar, ok, aviso, info, executar, cinza } from "./lib/ui.js";

const EXTENSOES = [".png", ".jpg", ".jpeg", ".gif", ".webp"];
const PASTA_IMAGENS = path.join(RAIZ, "imagens");
const PASTA_METADADOS = path.join(RAIZ, "metadados");

const bonito = (arquivo) =>
  path
    .basename(arquivo, path.extname(arquivo))
    .replace(/[-_]+/g, " ")
    .replace(/\b\p{L}/gu, (l) => l.toUpperCase());

const slug = (t) =>
  t
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40) || "nft";

async function escolherImagem() {
  const locais = fs.existsSync(PASTA_IMAGENS)
    ? fs.readdirSync(PASTA_IMAGENS).filter((f) => EXTENSOES.includes(path.extname(f).toLowerCase()))
    : [];
  const opcoes = [...locais.map((f) => `imagens/${f}`), "Usar uma foto minha (digitar o caminho do arquivo)"];
  const i = await escolher("Qual imagem será o seu NFT?", opcoes);
  if (i < locais.length) return path.join(PASTA_IMAGENS, locais[i]);

  for (; ;) {
    const bruto = await perguntar("Caminho da imagem (pode arrastar o arquivo para o terminal)");
    const caminho = path.resolve(bruto.replace(/^["']|["']$/g, ""));
    if (fs.existsSync(caminho) && fs.statSync(caminho).isFile()) {
      if (!EXTENSOES.includes(path.extname(caminho).toLowerCase())) {
        aviso(`Use um arquivo ${EXTENSOES.join(", ")}.`);
        continue;
      }
      return caminho;
    }
    aviso("Arquivo não encontrado. Tente de novo.");
  }
}

executar(async () => {
  titulo("Mintar NFT");
  const estado = exigirColecao();
  const { colecao } = estado;
  info(`Coleção: ${colecao.nome} (${colecao.tokenId})`);

  const { client } = criarCliente();

  const arquivoImagem = await escolherImagem();
  const tamanhoMB = fs.statSync(arquivoImagem).size / 1024 / 1024;
  if (tamanhoMB > 10) aviso(`A imagem tem ${tamanhoMB.toFixed(1)} MB. Imagens menores (até ~5 MB) carregam mais rápido.`);

  const nome = await perguntar("Nome do NFT", bonito(arquivoImagem));
  const descricao = await perguntar("Descrição", `Obra da coleção ${colecao.nome}`);

  console.log(cinza("\nAtributos deixam o NFT mais interessante (ex.: raridade=Lendária, bioma=Cerrado)."));
  console.log(cinza("Digite chave=valor e ENTER. ENTER vazio para terminar."));
  const atributos = [];
  while (atributos.length < 8) {
    const linha = await perguntar(`Atributo ${atributos.length + 1}`);
    if (!linha) break;
    const [chave, ...resto] = linha.split("=");
    if (!chave.trim() || resto.length === 0) {
      aviso("Use o formato chave=valor.");
      continue;
    }
    atributos.push({ trait_type: chave.trim(), value: resto.join("=").trim() });
  }

  const quantidade = await perguntarNumero("Quantas cópias numeradas deste NFT? (1 a 10)", 1, { min: 1, max: 10 });

  const modoIpfs = ipfsAtivo();
  if (!modoIpfs) {
    aviso("Modo demonstração: sem PINATA_JWT a imagem NÃO será publicada no IPFS (não aparecerá no HashScan).");
  }
  if (!(await confirmar(`Mintar ${quantidade} NFT(s) "${nome}" agora?`, true))) return;

  const base = `${slug(nome)}-${Date.now()}`;
  let imagemUri;
  let imagemCid = null;
  let metadataUri;
  let metadataCid = null;

  const metadado = {
    name: nome,
    description: descricao,
    creator: colecao.tesouraria,
    type: mimeDe(arquivoImagem),
    format: "HIP412@2.0.0",
    attributes: atributos,
    properties: { colecao: colecao.nome },
  };

  if (modoIpfs) {
    info("Publicando a imagem no IPFS...");
    imagemCid = await enviarArquivo(fs.readFileSync(arquivoImagem), path.basename(arquivoImagem), mimeDe(arquivoImagem));
    imagemUri = `ipfs://${imagemCid}`;
    ok(`Imagem publicada: ${imagemUri}`);

    metadado.image = imagemUri;
    info("Publicando o metadado (JSON) no IPFS...");
    metadataCid = await enviarJSON(metadado, `${base}.json`);
    metadataUri = `ipfs://${metadataCid}`;
    ok(`Metadado publicado: ${metadataUri}`);
  } else {
    fs.mkdirSync(PASTA_METADADOS, { recursive: true });
    metadado.image = `file://${path.basename(arquivoImagem)}`;
    fs.writeFileSync(path.join(PASTA_METADADOS, `${base}.json`), JSON.stringify(metadado, null, 2));
    metadataUri = `local:${base}.json`;
    ok(`Metadado salvo localmente: metadados/${base}.json`);
  }

  const bytes = Buffer.byteLength(metadataUri);
  if (bytes > 100) throw new Error(`METADATA_TOO_LONG: ${bytes} bytes (limite 100).`);
  info(`Metadado on-chain: "${metadataUri}" (${bytes}/100 bytes)`);

  info("Mintando na blockchain...");
  const resposta = await new TokenMintTransaction()
    .setTokenId(TokenId.fromString(colecao.tokenId))
    .setMetadata(Array.from({ length: quantidade }, () => Buffer.from(metadataUri)))
    .execute(client);
  const recibo = await resposta.getReceipt(client);
  const seriais = recibo.serials.map((s) => Number(s.toString()));

  for (const serial of seriais) {
    estado.nfts.push({
      serial,
      nome,
      descricao,
      atributos,
      imagemArquivo: arquivoImagem,
      imagemCid,
      metadataUri,
      criadoEm: new Date().toISOString(),
    });
  }
  salvarEstado(estado);

  console.log();
  ok(`${seriais.length} NFT(s) mintado(s)! Números de série: ${seriais.join(", ")}`);
  for (const serial of seriais) info(`#${serial}: ${hashscanNft(colecao.tokenId, serial)}`);
  if (imagemCid) info(`Imagem no navegador: ${urlGateway(imagemCid)}`);
  info("Os NFTs novos ficam na conta tesouraria. Para presentear alguém:  npm run transferir");
  client.close();
});
