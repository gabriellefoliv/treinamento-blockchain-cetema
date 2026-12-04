import "dotenv/config";
import { PrivateKey } from "@hiero-ledger/sdk";
import { lerChave } from "./lib/cliente.js";
import { infoConta } from "./lib/mirror.js";
import { ipfsAtivo } from "./lib/ipfs.js";
import { titulo, ok, aviso, falha, info, executar, amarelo } from "./lib/ui.js";

executar(async () => {
  titulo("Verificação do ambiente");
  let problemas = 0;

  const major = Number(process.versions.node.split(".")[0]);
  if (major >= 18) ok(`Node.js ${process.versions.node}`);
  else {
    falha(`Node.js ${process.versions.node} é antigo. Instale a versão 18 ou mais recente.`);
    problemas++;
  }

  const id = process.env.OPERATOR_ID?.trim();
  const chaveTxt = process.env.OPERATOR_KEY?.trim();
  if (!id || !chaveTxt) {
    falha("OPERATOR_ID / OPERATOR_KEY não encontrados.");
    info("Confira: o arquivo se chama exatamente '.env'? Está nesta pasta? Sem aspas e sem espaços ao redor do '='?");
    problemas++;
  } else if (!/^\d+\.\d+\.\d+$/.test(id)) {
    falha(`OPERATOR_ID "${id}" não tem o formato 0.0.12345.`);
    problemas++;
  } else {
    ok(`OPERATOR_ID = ${id}`);

    let chave = null;
    try {
      chave = lerChave(chaveTxt);
      ok("OPERATOR_KEY é uma chave privada válida");
    } catch (e) {
      falha(e.message);
      info("Dica: no portal, copie o campo 'DER Encoded Private Key' (NÃO o 'EVM Address' nem a chave pública).");
      problemas++;
    }

    try {
      const conta = await infoConta(id);
      const saldo = Number(conta.balance?.balance ?? 0) / 1e8;
      ok(`Conta encontrada na testnet. Saldo: ${saldo.toFixed(2)} HBAR`);
      if (saldo < 20) {
        aviso("Saldo baixo para a aula (recomendo 20+ HBAR). Peça mais no portal.hedera.com.");
      }
      const chaveRede = conta.key?.key?.toLowerCase();
      if (chave && chaveRede) {
        const minha = chave.publicKey.toStringRaw().toLowerCase();
        if (minha === chaveRede) ok("A chave privada corresponde à conta");
        else {
          aviso("Não consegui confirmar que a OPERATOR_KEY pertence a essa conta.");
          info("Se for isso mesmo, os próximos passos darão 'INVALID_SIGNATURE'. Confira se copiou a chave da MESMA conta do OPERATOR_ID.");
        }
      }
    } catch (e) {
      falha(`Não consegui consultar a conta: ${e.message}`);
      problemas++;
    }
  }

  if (ipfsAtivo()) ok("PINATA_JWT configurado: as imagens serão publicadas no IPFS");
  else {
    aviso("PINATA_JWT não configurado: modo demonstração (a imagem NÃO aparecerá no HashScan).");
    info("Para publicar de verdade, veja o passo a passo no README (leva 2 minutos).");
  }

  console.log();
  if (problemas === 0) ok(amarelo("Tudo certo! Pode seguir para:  npm run colecao"));
  else {
    falha(`${problemas} problema(s) para resolver antes de continuar.`);
    process.exitCode = 1;
  }
});
