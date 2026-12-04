import path from "node:path";

const ENDPOINT = "https://uploads.pinata.cloud/v3/files";

export const ipfsAtivo = () => Boolean(process.env.PINATA_JWT?.trim());

export function mimeDe(arquivo) {
  const ext = path.extname(arquivo).toLowerCase();
  return (
    { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".gif": "image/gif", ".webp": "image/webp" }[ext] ??
    "application/octet-stream"
  );
}

async function enviar(blob, nome) {
  const jwt = process.env.PINATA_JWT?.trim();
  if (!jwt) throw new Error("PINATA_JWT não configurado no .env.");

  const form = new FormData();
  form.append("network", "public");
  form.append("name", nome);
  form.append("file", blob, nome);

  const res = await fetch(ENDPOINT, { method: "POST", headers: { Authorization: `Bearer ${jwt}` }, body: form });
  const texto = await res.text();

  if (!res.ok) {
    const dica =
      res.status === 401 || res.status === 403
        ? " (PINATA_JWT inválido ou sem permissão de upload: gere uma nova chave em app.pinata.cloud > API Keys)"
        : "";
    throw new Error(`Pinata respondeu ${res.status}${dica}: ${texto.slice(0, 200)}`);
  }

  let cid;
  try {
    cid = JSON.parse(texto)?.data?.cid;
  } catch {
  }
  if (!cid) throw new Error(`Resposta inesperada do Pinata: ${texto.slice(0, 200)}`);
  return cid;
}

export function enviarArquivo(buffer, nome, mime) {
  return enviar(new Blob([buffer], { type: mime }), nome);
}

export function enviarJSON(objeto, nome) {
  return enviar(new Blob([JSON.stringify(objeto, null, 2)], { type: "application/json" }), nome);
}

export function urlGateway(cid) {
  const base = (process.env.IPFS_GATEWAY || "https://ipfs.io/ipfs").replace(/\/$/, "");
  return `${base}/${cid}`;
}

export const cidDeUri = (uri) => String(uri).replace(/^ipfs:\/\//, "");
