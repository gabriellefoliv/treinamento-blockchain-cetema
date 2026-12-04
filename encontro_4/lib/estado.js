import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const pasta = () => process.env.ESTADO_DIR || RAIZ;
const arquivoEstado = () => path.join(pasta(), "estado.json");
const arquivoContas = () => path.join(pasta(), "contas.json");

function ler(arquivo, padrao) {
  try {
    return JSON.parse(fs.readFileSync(arquivo, "utf8"));
  } catch {
    return padrao;
  }
}

export function lerEstado() {
  const e = ler(arquivoEstado(), {});
  return { colecao: e.colecao ?? null, colecoesAnteriores: e.colecoesAnteriores ?? [], nfts: e.nfts ?? [] };
}

export function salvarEstado(estado) {
  fs.writeFileSync(arquivoEstado(), JSON.stringify(estado, null, 2));
}

export function exigirColecao() {
  const estado = lerEstado();
  if (!estado.colecao) {
    throw new Error("Nenhuma coleção encontrada. Rode antes:  npm run colecao");
  }
  return estado;
}

export function lerContas() {
  return ler(arquivoContas(), []);
}

export function salvarContas(contas) {
  fs.writeFileSync(arquivoContas(), JSON.stringify(contas, null, 2));
}

export const hashscanToken = (tokenId) => `https://hashscan.io/testnet/token/${tokenId}`;
export const hashscanNft = (tokenId, serial) => `https://hashscan.io/testnet/token/${tokenId}/${serial}`;
export const hashscanConta = (contaId) => `https://hashscan.io/testnet/account/${contaId}`;
