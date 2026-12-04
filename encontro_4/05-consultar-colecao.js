import { lerEstado, hashscanNft, hashscanToken } from "./lib/estado.js";
import { infoToken, listarNfts } from "./lib/mirror.js";
import { titulo, executar, info, aviso, negrito, cinza, vermelho } from "./lib/ui.js";

executar(async () => {
  const estado = lerEstado();
  const tokenId = process.argv[2] || estado.colecao?.tokenId;
  if (!tokenId) throw new Error("Informe um Token ID:  npm run consultar -- 0.0.123456  (ou crie sua coleção com npm run colecao)");

  titulo(`Coleção ${tokenId}`);
  const token = await infoToken(tokenId, { aguardar: true });

  console.log(`${negrito("Nome:")}            ${token.name}  (${token.symbol})`);
  console.log(`${negrito("Tipo:")}            ${token.type}`);
  console.log(`${negrito("Tesouraria:")}      ${token.treasury_account_id}`);
  console.log(`${negrito("NFTs em circulação:")} ${token.total_supply}`);
  console.log(`${negrito("Limite:")}          ${token.supply_type === "FINITE" ? token.max_supply : "ilimitado"}`);
  console.log(`${negrito("Royalty:")}         ${token.custom_fees?.royalty_fees?.length ? token.custom_fees.royalty_fees.map((r) => `${(r.amount.numerator / r.amount.denominator) * 100}%`).join(", ") : "nenhum"}`);
  console.log(`${negrito("Chaves:")}          ${["admin_key", "supply_key", "freeze_key", "wipe_key", "pause_key", "kyc_key"].filter((k) => token[k]).map((k) => k.replace("_key", "")).join(", ") || "nenhuma"}`);
  console.log(cinza(`HashScan: ${hashscanToken(tokenId)}`));

  const nfts = await listarNfts(tokenId, { aguardar: true });
  console.log(`\n${negrito("NFTs")} (${nfts.length})`);
  if (nfts.length === 0) return info("Ainda não há NFTs mintados.");

  console.log(cinza("  serial  dono            metadado on-chain"));
  for (const n of nfts) {
    const estadoNft = n.queimado ? vermelho(" [queimado]") : "";
    console.log(`  #${String(n.serial).padEnd(5)} ${String(n.dono).padEnd(15)} ${n.metadata}${estadoNft}`);
  }
  console.log(cinza(`\nExemplo de link: ${hashscanNft(tokenId, nfts[0].serial)}`));
  if (nfts.some((n) => n.metadata.startsWith("local:"))) {
    aviso("Há NFTs em modo demonstração (metadado 'local:'), sem imagem pública.");
  }
});
