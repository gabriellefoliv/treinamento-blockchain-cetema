const esc = (t) =>
  String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export function gerarHtml({ colecao, hashscanColecao, itens }) {
  const cartoes = itens
    .map((n) => {
      const atributos = (n.atributos ?? [])
        .map((a) => `<span class="tag">${esc(a.trait_type)}: <b>${esc(a.value)}</b></span>`)
        .join("");
      const imagem = n.imagemSrc
        ? `<img src="${esc(n.imagemSrc)}" alt="${esc(n.nome)}" loading="lazy">`
        : `<div class="semimg">sem imagem</div>`;
      return `
      <article class="cartao${n.queimado ? " queimado" : ""}">
        ${imagem}
        <div class="corpo">
          <h3>${esc(n.nome)} <small>#${esc(n.serial)}</small></h3>
          ${n.descricao ? `<p>${esc(n.descricao)}</p>` : ""}
          <div class="tags">${atributos}</div>
          <p class="dono">${n.queimado ? "NFT queimado" : `Dono: <code>${esc(n.dono)}</code>`}</p>
          <a href="${esc(n.hashscan)}" target="_blank" rel="noopener">Ver no HashScan</a>
        </div>
      </article>`;
    })
    .join("\n");

  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Galeria: ${esc(colecao.nome)}</title>
<style>
  :root { --bg:#f4f8f9; --card:#fff; --texto:#17303b; --suave:#5b7280; --destaque:#0e7c86; }
  @media (prefers-color-scheme: dark) { :root { --bg:#0e1a20; --card:#172830; --texto:#e6f1f4; --suave:#93aab4; --destaque:#4fd1c5; } }
  * { box-sizing: border-box; }
  body { margin:0; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; background:var(--bg); color:var(--texto); }
  header { padding:32px 24px 8px; max-width:1100px; margin:0 auto; }
  header h1 { margin:0 0 4px; font-size:28px; }
  header p { margin:0; color:var(--suave); }
  header a { color:var(--destaque); }
  main { max-width:1100px; margin:0 auto; padding:16px 24px 48px; display:grid; gap:20px; grid-template-columns:repeat(auto-fill,minmax(240px,1fr)); }
  .cartao { background:var(--card); border-radius:14px; overflow:hidden; box-shadow:0 2px 10px rgba(0,0,0,.08); display:flex; flex-direction:column; }
  .cartao img, .semimg { width:100%; aspect-ratio:1/1; object-fit:cover; background:#cfe3e8; display:flex; align-items:center; justify-content:center; color:#5b7280; }
  .corpo { padding:14px 16px 16px; display:flex; flex-direction:column; gap:8px; }
  h3 { margin:0; font-size:17px; } h3 small { color:var(--suave); font-weight:500; }
  p { margin:0; font-size:14px; color:var(--suave); }
  .tags { display:flex; flex-wrap:wrap; gap:6px; }
  .tag { font-size:12px; padding:3px 8px; border-radius:999px; background:rgba(14,124,134,.12); color:var(--destaque); }
  code { font-size:12px; word-break:break-all; }
  a { color:var(--destaque); font-size:14px; }
  .queimado { opacity:.45; filter:grayscale(1); }
  .vazio { grid-column:1/-1; text-align:center; color:var(--suave); padding:48px 0; }
</style>
</head>
<body>
<header>
  <h1>${esc(colecao.nome)} <small>(${esc(colecao.simbolo)})</small></h1>
  <p>Coleção <code>${esc(colecao.tokenId)}</code> na Hedera testnet &middot; ${itens.length} NFT(s) &middot;
     <a href="${esc(hashscanColecao)}" target="_blank" rel="noopener">abrir no HashScan</a></p>
</header>
<main>
${cartoes || '<p class="vazio">Ainda não há NFTs nesta coleção.</p>'}
</main>
</body>
</html>
`;
}
