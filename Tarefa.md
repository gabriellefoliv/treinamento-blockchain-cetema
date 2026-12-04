# Tarefa: Cofre com token e smart contract

## O que fazer

Criar um **contrato "Cofrinho"** que guarda tokens e só deixa o dono retirar.

## Requisitos

1. **Token:** crie um token fungível seu (nome e símbolo à escolha) com `npm run token`.
2. **Contrato `Cofrinho.sol`** com:
   - `depositar(valor)`: qualquer pessoa envia tokens ao contrato e o saldo dela fica registrado em um `mapping`.
   - `sacar(valor)`: cada pessoa só saca até o que depositou.
   - `saldoDe(endereco)`: consulta o saldo registrado.
   - Eventos `Depositado` e `Sacado`.
   - Atualize o estado **antes** de mexer nos tokens (lição da reentrância).
3. **Script `deploy-cofrinho.js`:** compila, publica e associa o token ao contrato.
4. **Script `usar-cofrinho.js`:** com duas contas, uma deposita e saca; a outra tenta sacar mais do que depositou (deve falhar).
5. **Script `ler-eventos.js`:** lista os depósitos e saques lendo os eventos pelo Mirror Node (use `lib/mirror.js` e `lib/abi.js` como base).

## Esqueleto do contrato

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

interface IERC20Minimo {
    function transfer(address para, uint256 valor) external returns (bool);
    function transferFrom(address de, address para, uint256 valor) external returns (bool);
}

contract Cofrinho {
    IERC20Minimo public immutable token;
    mapping(address => uint256) public saldos;

    event Depositado(address indexed quem, uint256 valor);
    event Sacado(address indexed quem, uint256 valor);

    constructor(address tokenHts) { token = IERC20Minimo(tokenHts); }

    // TODO: associarToken() (copie do HidraFundo)
    // TODO: depositar(uint256 valor)
    // TODO: sacar(uint256 valor)
}
```

## Dica

Os hashes dos eventos novos em `lib/abi.js` precisam ser os do **seu** contrato. Gere com `cast sig-event "Depositado(address,uint256)"` ou pegue o `topics[0]` de um log no HashScan.

## Entrega

Colocar numa branch desse repositório:

- `Cofrinho.sol` e os 3 scripts
- Um `README` curto com o ID do token, o ID do contrato e como rodar
- Print da saída do `usar-cofrinho.js`, incluindo a tentativa de saque que falhou

## Como saber se tudo funcionou?

| Contrato compila e faz depósito e saque |
| Saque acima do saldo é recusado |
| Eventos lidos pelo Mirror Node |
| Scripts rodam seguindo o README |

**Bônus:** um teste com Foundry (+10).
