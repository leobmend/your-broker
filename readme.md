# Your Broker

Simulador de corretora que desenvolvi em julho de 2022 para o processo seletivo da XP Inc., na turma XP/Trybe. Foi meu primeiro projeto usando **TypeScript com Sequelize** e minha primeira experiência documentando uma API com **Swagger**.

A API em Node.js e Express permite abrir uma conta, depositar dinheiro fictício, negociar ações e consultar a carteira. O modelo de dados distingue **quanto o cliente tem agora** de **quanto pagou em cada compra**.

[Diagrama do banco](./images/der.png) · [Contrato OpenAPI](./src/docs/swagger.json) · [Interface React](https://github.com/leobmend/your-broker-front) · [Entrega de 2022](https://github.com/leobmend/your-broker/tree/8bcbb0a06768d1e18587a11bdcbde106af97d0a3)

## O que acontece em uma compra?

Um cliente já tem 20 ações de uma empresa e compra mais 20 por R$ 15,00 cada. A API verifica saldo e disponibilidade antes de registrar a compra de R$ 300,00.

| Dado | Antes | Depois |
| --- | ---: | ---: |
| Saldo do cliente | R$ 1.000,00 | R$ 700,00 |
| Ações na carteira | 20 | 40 |
| Ações disponíveis na corretora | 100 | 80 |

Se a cotação subir para R$ 16,00, a posição passa a valer R$ 640,00. O histórico continua mostrando o preço de R$ 15,00 daquela compra. Por isso, `investimentos` guarda uma posição por cliente e ativo, enquanto `operacoes` registra cada negociação com seu preço unitário. Depósitos e saques ficam em `transacoes`.

Os valores da compra aparecem nos [testes de compra e venda](./tests/unit/services/operacoes.service.test.ts). Para acompanhar a requisição no código, comece pelas [rotas do cliente](./src/routers/clientes.router.ts), passe pelo [controller](./src/controllers/operacoes.controller.ts) e veja as [regras de negociação](./src/services/operacoes.service.ts).

## Como experimentar

O ambiente original usa Node.js 16. Para conferir as regras sem configurar um banco, rode os testes na raiz do repositório.

```sh
npm ci
npm test
```

<details>
<summary>Executar a API localmente com PostgreSQL ou MySQL</summary>

Crie um arquivo `.env` a partir de [`.env.example`](./.env.example). Preencha a conexão com o servidor local, informe um **banco novo e exclusivo para a demonstração**, defina `DATABASE_DIALECT` como `postgres` ou `mysql`, use `PORT=3001` e gere um valor local para `JWT_SECRET`.

Com as dependências instaladas, prepare o banco uma única vez. Se ele já tiver sido criado vazio, pule o comando `db:create`.

```sh
npx tsc
npx sequelize db:create
npx sequelize db:migrate
npx sequelize db:seed:all
npm start
```

Abra o [Swagger local](http://localhost:3001/docs/). Cadastre um cliente fictício em `POST /credenciais/cadastrar` e cole o token em **Authorize**. Em um banco recém-criado, o primeiro cliente tem código `1`.

1. Deposite com `POST /clientes/1/transacoes` e `{"tipo":"deposito","valor":1000}`.
2. Consulte `GET /ativos` e escolha um ticker disponível.
3. Compre com `POST /clientes/1/operacoes` e `{"tipo":"compra","codAtivo":"MGLU3","qtdeAtivo":1}`, substituindo o ticker pelo escolhido.
4. Compare `GET /clientes/1/investimentos` com `GET /clientes/1/operacoes`.

</details>

## Limites da simulação

Se o serviço de cotações falhar, a API gera um preço aleatório a cada consulta. A compra pode sair por um valor diferente do exibido na prévia. Use apenas dados fictícios.

Uma melhoria futura seria gravar saldo, estoque, posição e histórico em uma única transação de banco. Hoje uma falha entre essas gravações pode deixar uma compra parcialmente registrada.

## Detalhes do projeto

<details>
<summary>Modelagem e cotações</summary>

![Diagrama de Entidade-Relacionamento](./images/der.png)

As tabelas principais são `clientes` e `ativos`. A chave composta de `investimentos` garante uma única posição para cada par de cliente e ativo. No diagrama original, o campo `name` corresponde a `nome` na migração.

O catálogo inicial vem do serviço de cotações ou, em caso de falha, de uma [lista local](./src/external/ativos.backup.ts). O estoque é fictício. A consulta de preço usa o fechamento do pregão disponível no serviço externo, com limite de 7,5 segundos por requisição. O código da [integração](./src/external/b3.API.model.ts) mostra como a simulação continua quando o serviço fica indisponível.

A tabela `movimentos` reúne os quatro tipos de movimentação. A API aceita `deposito` e `saque` em transações, e `compra` e `venda` em operações.

</details>

<details>
<summary>Decisões de API em relação ao enunciado da XP</summary>

Ao ler o enunciado, adaptei algumas rotas para representar as telas que queria construir. Por exemplo, `GET /ativos/{codAtivo}` consulta um papel e `GET /clientes/{codCliente}/investimentos` consulta a carteira. Assim, o mesmo caminho não precisa identificar ora um ativo, ora um cliente.

| Pedido do case | Escolha na API |
| --- | --- |
| Consultar uma conta | `GET /clientes/{codCliente}` reúne perfil e saldo. |
| Identificar um ativo | `GET /ativos/{codAtivo}` usa o ticker como identificador e retorna também a empresa. |
| Depositar e sacar | `POST /clientes/{codCliente}/transacoes` recebe o tipo e o valor. |
| Comprar e vender | `POST /clientes/{codCliente}/operacoes` recebe o tipo, o ticker e a quantidade. |
| Consultar a carteira | `GET /clientes/{codCliente}/investimentos` retorna a posição com o preço consultado. |

A [entrega original](https://github.com/leobmend/your-broker/blob/8bcbb0a06768d1e18587a11bdcbde106af97d0a3/readme.md) registra a comparação completa com o enunciado.

</details>

<details>
<summary>Referência das 11 rotas</summary>

| Método e caminho | Função |
| --- | --- |
| `POST /credenciais/cadastrar` | Cria a conta com saldo zero e devolve o token JWT. |
| `POST /credenciais/entrar` | Autentica o cliente por e-mail e senha. |
| `GET /ativos` | Busca por ticker ou empresa com `termo` e `pag`, até dez ativos por página. |
| `GET /ativos/{codAtivo}` | Consulta a cotação e a quantidade disponível. |
| `GET /clientes/{codCliente}` | Exibe o perfil e o saldo. |
| `PATCH /clientes/{codCliente}` | Altera nome, e-mail ou senha. |
| `POST /clientes/{codCliente}/transacoes` | Deposita ou saca dinheiro. |
| `GET /clientes/{codCliente}/transacoes` | Lista o histórico de depósitos e saques. |
| `POST /clientes/{codCliente}/operacoes` | Compra ou vende ações. |
| `GET /clientes/{codCliente}/operacoes` | Lista negociações com quantidade e preço de execução. |
| `GET /clientes/{codCliente}/investimentos` | Consulta a carteira. |

Nas rotas de cliente, envie `Authorization: Bearer <token>`. A [autenticação](./src/middlewares/authentication.middleware.ts) valida o token e a [autorização](./src/middlewares/authorization.middleware.ts) compara o código do cliente com o da URL.

</details>

<details>
<summary>Testes, cobertura e ambiente original</summary>

A suíte usa Mocha, Chai e Sinon. A imagem de 2022 mostra **95,2% das linhas dos arquivos carregados pelos testes**. Os testes exercitam principalmente controllers, serviços e modelos. A medição original não inclui os middlewares nem comprova o comportamento de requisições concorrentes.

![Relatório de cobertura de 2022](./images/coverage.png)

- `npm run test:coverage` executa os testes com o nyc.
- `npm run lint` verifica o código com ESLint.
- `npm run dev` inicia a API em modo de desenvolvimento.

Em 2022, usei Docker e MySQL no desenvolvimento, PostgreSQL no Supabase e um container no Heroku para a demonstração. Configurei o [GitHub Actions](./.github/workflows/main.yml) para rodar lint e testes em pull requests. O deploy original saiu do ar.

</details>

[Leonardo Barros Mendonça](https://github.com/leobmend) · [LinkedIn](https://www.linkedin.com/in/leobmend/)
