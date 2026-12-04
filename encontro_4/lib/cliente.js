import "dotenv/config";
import { Client, AccountId, PrivateKey } from "@hiero-ledger/sdk";

export function lerChave(texto) {
  const limpo = String(texto).trim().replace(/^0x/i, "");
  const tentativas = [
    () => PrivateKey.fromStringECDSA(limpo),
    () => PrivateKey.fromStringED25519(limpo),
    () => PrivateKey.fromStringDer(limpo),
  ];
  for (const tentar of tentativas) {
    try {
      return tentar();
    } catch {
    }
  }
  throw new Error(
    "Não consegui interpretar a chave privada. Use a 'DER Encoded Private Key' do portal (começa com 303...)."
  );
}

export function criarCliente() {
  const id = process.env.OPERATOR_ID?.trim();
  const chave = process.env.OPERATOR_KEY?.trim();

  if (!id || !chave) {
    throw new Error(
      "Não encontrei OPERATOR_ID / OPERATOR_KEY.\n" +
      "    1) Existe um arquivo chamado exatamente '.env' nesta pasta? (e não '.env.example' ou '.env.txt')\n" +
      "    2) Ele tem as linhas OPERATOR_ID=0.0.xxxx e OPERATOR_KEY=303...? (sem aspas e sem espaços ao redor do '=')\n" +
      "    3) Você está rodando o comando dentro da pasta do projeto?"
    );
  }

  let operatorId;
  try {
    operatorId = AccountId.fromString(id);
  } catch {
    throw new Error(`OPERATOR_ID inválido ("${id}"). O formato correto é 0.0.12345.`);
  }

  const operatorKey = lerChave(chave);
  const client = Client.forTestnet().setOperator(operatorId, operatorKey);
  return { client, operatorId, operatorKey };
}
