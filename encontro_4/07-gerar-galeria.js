import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { exigirColecao, hashscanNft, hashscanToken, RAIZ } from "./lib/estado.js";
import { listarNfts } from "./lib/mirror.js";
import { urlGateway } from "./lib/ipfs.js";
import { gerarHtml } from "./lib/galeria.js";
import { titulo, ok, aviso, info, executar } from "./lib/ui.js";

function srcDaImagem(nft) {
  if (nft?.imagemCid) return urlGateway(nft.imagemCid);
  if (nft?.imagemArquivo && fs.existsSync(nft.imagemArquivo)) {
    const relativo = path.relative(RAIZ, nft.imagemArquivo);
    return relativo.startsWith("..") ? pathToFileURL(nft.imagemArquivo).href : relativo.split(path.sep).join("/");
  }
  return null;
}

executar(async () => {
  titulo("Gerar galeria");
  const { colecao, nfts: locais } = exigirColecao();

  info("Consultando a rede...");
  const naRede = await listarNfts(colecao.tokenId, { aguardar: true });

  const itens = naRede.map((n) => {
    const local = locais.find((l) => l.serial === n.serial);
    return {
      serial: n.serial,
      nome: local?.nome ?? `NFT ${n.serial}`,
      descricao: local?.descricao ?? "",
      atributos: local?.atributos ?? [],
      imagemSrc: srcDaImagem(local),
      dono: n.dono,
      queimado: n.queimado,
      hashscan: hashscanNft(colecao.tokenId, n.serial),
    };
  });

  const html = gerarHtml({ colecao, hashscanColecao: hashscanToken(colecao.tokenId), itens });
  const saida = path.join(RAIZ, "galeria.html");
  fs.writeFileSync(saida, html);

  ok(`Galeria gerada com ${itens.length} NFT(s): galeria.html`);
  info(`Abra no navegador: ${pathToFileURL(saida).href}`);
  if (itens.some((i) => !i.imagemSrc)) aviso("Alguns NFTs não têm imagem conhecida neste computador (foram mintados em outro lugar).");
});
