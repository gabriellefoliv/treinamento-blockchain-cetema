import { AccountCreateTransaction, Hbar, PrivateKey } from "@hiero-ledger/sdk";
import { criarCliente } from "./lib/cliente.js";
import { lerContas, salvarContas, hashscanConta } from "./lib/estado.js";
import { titulo, perguntar, perguntarNumero, ok, aviso, info, executar } from "./lib/ui.js";

executar(async () => {
  titulo("Criar carteira de participante");
  const { client } = criarCliente();

  const apelido = await perguntar("Apelido do participante", "Participante");
  const saldo = await perguntarNumero("Saldo inicial em HBAR (sai da sua conta)", 1, { min: 0, max: 50 });

  const chave = PrivateKey.generateECDSA();

  info("Criando conta na testnet...");
  const resposta = await new AccountCreateTransaction()
    .setECDSAKeyWithAlias(chave.publicKey)
    .setInitialBalance(new Hbar(saldo))
    .setMaxAutomaticTokenAssociations(10)
    .execute(client);
  const recibo = await resposta.getReceipt(client);
  const contaId = recibo.accountId.toString();

  const contas = lerContas();
  contas.push({ apelido, accountId: contaId, chavePrivadaDer: chave.toStringDer(), criadaEm: new Date().toISOString() });
  salvarContas(contas);

  ok(`Carteira "${apelido}" criada: ${contaId}`);
  info(`HashScan: ${hashscanConta(contaId)}`);
  aviso("A chave privada ficou em contas.json. Esse arquivo NÃO deve ser compartilhado nem enviado ao GitHub.");
  info("Próximo passo:  npm run transferir");
  client.close();
});
