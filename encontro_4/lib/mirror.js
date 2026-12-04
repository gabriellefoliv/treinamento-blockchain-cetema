// lib/mirror.js
// Consultas de LEITURA no Mirror Node da Hedera (REST, gratuito, sem precisar de conta).
// É o mesmo serviço que alimenta o HashScan.

const BASE = () => (process.env.MIRROR_URL || "https://testnet.mirrornode.hedera.com").replace(/\/$/, "");

const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

// O Mirror Node demora alguns segundos para "enxergar" algo recém-criado.
// Por isso, em caso de 404 tentamos de novo algumas vezes quando `aguardar` é true.
async function obter(caminho, { aguardar = false, tentativas = 5, espera = 2500 } = {}) {
  const url = caminho.startsWith("http") ? caminho : `${BASE()}${caminho}`;
  let ultimo;
  for (let i = 0; i < tentativas; i++) {
    try {
      const res = await fetch(url);
      if (res.ok) return await res.json();
      ultimo = new Error(`Mirror Node respondeu ${res.status} em ${caminho}`);
      ultimo.status = res.status;
      if (res.status === 404 && !aguardar) break;
      if (res.status !== 404 && res.status < 500 && res.status !== 429) break;
    } catch (erro) {
      ultimo = new Error(`Não consegui falar com o Mirror Node (${erro.message}). Verifique sua internet.`);
    }
    await dormir(espera);
  }
  throw ultimo;
}

export function decodificarMetadata(base64) {
  if (!base64) return "";
  return Buffer.from(base64, "base64").toString("utf8");
}

export async function infoToken(tokenId, opcoes) {
  return obter(`/api/v1/tokens/${tokenId}`, opcoes);
}

// Lista todos os NFTs de uma coleção (com paginação). `dono` = Account ID atual.
export async function listarNfts(tokenId, opcoes) {
  const itens = [];
  let proximo = `/api/v1/tokens/${tokenId}/nfts?limit=100&order=asc`;
  while (proximo) {
    const pagina = await obter(proximo, opcoes);
    for (const n of pagina.nfts ?? []) {
      itens.push({
        serial: n.serial_number,
        dono: n.account_id,
        metadata: decodificarMetadata(n.metadata),
        queimado: Boolean(n.deleted),
        criadoEm: n.created_timestamp,
      });
    }
    proximo = pagina.links?.next ?? null;
  }
  return itens;
}

export async function infoConta(contaId, opcoes) {
  return obter(`/api/v1/accounts/${contaId}`, opcoes);
}

// Saldo em HBAR (o Mirror devolve em tinybars: 1 HBAR = 100.000.000 tinybars).
export async function saldoHbar(contaId, opcoes) {
  const conta = await infoConta(contaId, opcoes);
  return Number(conta.balance?.balance ?? 0) / 1e8;
}
