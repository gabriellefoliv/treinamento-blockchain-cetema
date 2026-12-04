# Encontro 4: Oficina de NFTs na Hedera

Nesta oficina cada participante **cria a própria coleção de NFTs**, escolhe (ou traz) uma **imagem**, define nome, descrição e atributos, minta, presenteia colegas, queima e monta uma **galeria** no navegador. Tudo na **testnet** da Hedera (sem custo real).

## O que você vai aprender na prática

| Conceito | Onde aparece |
|---|---|
| Coleção, tesouraria, símbolo, suprimento limitado ou ilimitado | `01-criar-colecao.js` |
| Chaves de um token (Admin e Supply) | `01-criar-colecao.js` e `05-consultar-colecao.js` |
| Royalty (taxa customizada do HTS) | `01-criar-colecao.js` |
| Imagem no IPFS + metadado no padrão HIP-412 + limite de 100 bytes on-chain | `02-mintar-nft.js` |
| Mint de várias cópias numeradas (serials) | `02-mintar-nft.js` |
| Criar contas por código com associação automática | `03-criar-carteira.js` |
| Transferência de NFT e associação de token | `04-transferir-nft.js` |
| Leitura pública via Mirror Node (sem conta, sem taxa) | `05-consultar-colecao.js` |
| Burn (queimar) | `06-queimar-nft.js` |
| Vitrine visual dos NFTs | `07-gerar-galeria.js` |

## Como um NFT com imagem funciona

```
   sua imagem  ──►  IPFS  ──►  CID da imagem
                                     │
        JSON HIP-412 (nome, descrição, atributos, image: ipfs://CID-da-imagem)
                                     │
                                     ▼
                    IPFS  ──►  CID do JSON
                                     │
        só este link curto (ipfs://CID-do-JSON, ~66 bytes) vai para a blockchain
                                     │
                                     ▼
                         TokenMintTransaction  ──►  NFT com número de série
```

A blockchain guarda **quem é o dono** e **um link**. A imagem fica no IPFS. Isso mantém o custo baixo e é o padrão usado pelos marketplaces.

## Pré-requisitos

- Node.js 18 ou mais recente (`node --version`)
- Conta na testnet da Hedera com chave **ECDSA** ([portal.hedera.com](https://portal.hedera.com)), a mesma do Encontro 2
- Saldo de pelo menos ~20 HBAR de teste (o portal tem faucet)
- *(Opcional, recomendado)* conta gratuita no Pinata para publicar as imagens no IPFS

## Setup

```bash
npm install
cp .env.example .env      # no Windows: copy .env.example .env
```

Abra o `.env` e preencha:

- `OPERATOR_ID`: sua conta (`0.0.12345`)
- `OPERATOR_KEY`: o campo **DER Encoded Private Key** do portal (começa com `303...`). Não é o EVM Address nem a chave pública.
- `PINATA_JWT`: veja abaixo (opcional)

Depois rode a verificação, que confere tudo de uma vez:

```bash
npm run verificar
```

### Publicar imagens de verdade (Pinata, ~2 minutos)

1. Crie uma conta gratuita em [app.pinata.cloud](https://app.pinata.cloud)
2. Menu **API Keys** → **New Key** → permita upload de arquivos (Files: Write) → crie
3. Copie o **JWT** (aparece uma única vez) e cole em `PINATA_JWT=` no `.env`

> A interface do Pinata pode mudar de nome de menu; o que importa é gerar uma chave de API com permissão de upload e copiar o JWT.

**Sem o `PINATA_JWT`** tudo funciona em *modo demonstração*: o NFT é mintado normalmente, mas a imagem fica só no seu computador e **não aparece no HashScan**. A galeria local (`npm run galeria`) mostra a imagem de qualquer forma.

## Roteiro sugerido (60 min)

| Tempo | Atividade | Comando |
|---|---|---|
| 0 a 10 | Conferir ambiente de todos | `npm run verificar` |
| 10 a 20 | Cada um cria sua coleção (nome temático!) | `npm run colecao` |
| 20 a 35 | Mintar o primeiro NFT com a imagem de exemplo e depois com uma foto própria | `npm run mintar` |
| 35 a 45 | Criar carteira de um colega e presentear com um NFT | `npm run carteira`, `npm run transferir` |
| 45 a 52 | Consultar a coleção de outra pessoa (só ler, sem `.env`) | `npm run consultar -- 0.0.XXXXX` |
| 52 a 57 | Montar a galeria e mostrar na tela | `npm run galeria` |
| 57 a 60 | Queimar um NFT e discutir o que é irreversível | `npm run queimar` |

### Desafios lúdicos

- **Tema da turma:** cada pessoa cria uma coleção com um tema (animais do Cerrado, rios do Brasil, memes do curso) e uma limitada a 5 unidades.
- **Raridade:** use atributos como `raridade=Comum`, `Rara`, `Lendária` e veja quem consegue a mais rara.
- **Troca:** duas pessoas trocam NFTs de coleções diferentes e conferem no HashScan quem é o dono de cada um.
- **Edição limitada:** crie uma coleção com limite de 3 e tente mintar o quarto NFT. Leia a mensagem de erro.
- **Detetive:** abra o HashScan e descubra, só pelo Token ID de um colega, quantos NFTs existem e quem é o dono de cada um.

## Arquivos gerados durante a aula

| Arquivo | O que é | Pode compartilhar? |
|---|---|---|
| `estado.json` | Coleção e NFTs criados por você | Sim |
| `contas.json` | Carteiras de teste **com chaves privadas** | **Não** |
| `metadados/` | JSONs do modo demonstração | Sim |
| `galeria.html` | Vitrine dos NFTs | Sim |

Todos já estão no `.gitignore`. Para recomeçar do zero, apague `estado.json` e `contas.json`.

## Problemas comuns

| Mensagem | Causa provável | Solução |
|---|---|---|
| `Não encontrei OPERATOR_ID / OPERATOR_KEY` | `.env` ausente, com nome errado (`.env.txt`) ou em outra pasta | Rode `npm run verificar` e siga as dicas |
| `INVALID_SIGNATURE` | `OPERATOR_KEY` é de outra conta ou é o campo errado do portal | Copie a **DER Encoded Private Key** da mesma conta |
| `INSUFFICIENT_PAYER_BALANCE` | Sem HBAR | Use o faucet no portal |
| `TOKEN_MAX_SUPPLY_REACHED` | A coleção limitada já está cheia | Crie outra coleção |
| `TOKEN_NOT_ASSOCIATED_TO_ACCOUNT` | O destinatário ainda não associou a coleção | O script associa sozinho se a carteira foi criada por `npm run carteira`; para contas externas, a pessoa precisa associar |
| `Pinata respondeu 401` | `PINATA_JWT` inválido | Gere uma nova chave com permissão de upload |
| `Mirror Node respondeu 404` logo após criar | O Mirror leva alguns segundos para enxergar o novo | Os scripts já tentam de novo; aguarde e repita |
| A imagem não aparece no HashScan | Modo demonstração (sem `PINATA_JWT`) ou gateway do IPFS lento | Configure o Pinata; o gateway público às vezes demora minutos para a primeira consulta |

Para ver o erro técnico completo de qualquer script: `DEBUG=1 npm run mintar` (no Windows PowerShell: `$env:DEBUG=1; npm run mintar`).

## Notas técnicas

- O limite de metadado por NFT na Hedera é **100 bytes**, por isso só o link vai para a rede.
- **Admin Key** e **Supply Key** são definidas na criação e usam a sua própria chave. Chaves não definidas nunca podem ser adicionadas depois.
- Royalty só é cobrado quando o NFT é trocado **por valor** (HBAR ou token) na mesma transferência. Transferências simples, como as desta oficina, não cobram.
- Para queimar, o NFT precisa estar na tesouraria.
- As taxas do HTS são fixas em dólar e pagas em HBAR. Consulte valores atuais na [calculadora oficial](https://hedera.com/fees).
- SDK: [`@hiero-ledger/sdk`](https://www.npmjs.com/package/@hiero-ledger/sdk). Confira a versão mais recente antes da aula.

## Estrutura

```
encontro4_codigo/
├── 00-verificar-ambiente.js   confere Node, .env, chave, saldo
├── 01-criar-colecao.js        cria a coleção (nome, símbolo, limite, royalty)
├── 02-mintar-nft.js           imagem + atributos + mint
├── 03-criar-carteira.js       cria contas de participantes
├── 04-transferir-nft.js       presenteia / troca NFTs
├── 05-consultar-colecao.js    leitura pública (sem .env)
├── 06-queimar-nft.js          destrói um NFT
├── 07-gerar-galeria.js        monta galeria.html
├── lib/                       código de apoio (cliente, IPFS, Mirror Node, menus)
└── imagens/                   4 ilustrações de exemplo (ou coloque as suas aqui)
```
