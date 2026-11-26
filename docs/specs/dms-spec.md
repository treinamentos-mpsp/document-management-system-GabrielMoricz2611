# Especificação - Document Management System

## 1. Objetivo

Entregar uma aplicação web simples para enviar, listar e baixar documentos, mantendo os arquivos no filesystem local e os metadados em memória nesta fase inicial.

## 2. Escopo

### Dentro do escopo

- Envio de um documento por requisição.
- Listagem dos documentos disponíveis para a instância da aplicação.
- Download de um documento pelo identificador.
- Interface web para envio, visualização da lista e download.
- Registro do dono (`owner`) nos metadados, sujeito à decisão sobre identidade descrita em [Decisões em aberto](#11-decisões-em-aberto).
- Armazenamento dos arquivos em `backend/storage` usando Multer com `diskStorage`.
- Metadados mantidos em memória; reiniciar o processo pode perder os metadados, mas não remove automaticamente os arquivos do disco.

### Fora do escopo

- Armazenamento em nuvem, serviços de upload externos ou banco de dados.
- Versionamento, edição, compartilhamento ou exclusão de documentos pela interface.
- Autenticação, autorização e isolamento seguro entre usuários nesta fase, até que exista uma decisão de identidade.
- Pré-visualização, conversão ou processamento do conteúdo dos arquivos.

### Atores e pressupostos

- **Pessoa usuária:** envia documentos e consulta a lista para baixá-los.
- **Instância DMS:** aplicação Express que recebe requisições e usa o filesystem local.
- A aplicação é tratada como uma instância de uso simples. O campo `owner` é metadado e não deve ser interpretado como mecanismo de autenticação ou controle de acesso enquanto a identidade não estiver definida.

## 3. Requisitos funcionais

| ID | Requisito | Critérios de aceite |
| --- | --- | --- |
| RF-01 | A pessoa usuária pode enviar um documento. | A API aceita um arquivo em `multipart/form-data`; armazena o conteúdo localmente; cria metadados com identificador, nome original, tamanho, data de envio e dono; responde com os metadados do documento criado. Requisição sem arquivo ou inválida retorna erro compreensível e não cria metadados. |
| RF-02 | A pessoa usuária pode listar documentos. | A API retorna os metadados disponíveis em memória, sem expor caminhos internos do filesystem. Lista vazia retorna sucesso com coleção vazia. |
| RF-03 | A pessoa usuária pode baixar um documento pelo identificador. | Para um identificador existente com arquivo disponível, a API retorna o conteúdo binário como anexo usando o nome original seguro. Identificador desconhecido retorna `404`; falha de leitura retorna erro de servidor sem expor detalhes internos. |
| RF-04 | A interface permite realizar os fluxos de envio, listagem e download. | A interface apresenta estados de carregamento, lista vazia, sucesso e erro; após envio bem-sucedido, atualiza a lista; falhas da API são apresentadas em português. |
| RF-05 | Cada documento registra um dono. | O valor de `owner` é armazenado e retornado nos metadados conforme a política de identidade aprovada. Até essa decisão, o campo não concede nem restringe acesso. |

## 4. Requisitos não funcionais

| ID | Requisito |
| --- | --- |
| RNF-01 | Os arquivos são gravados exclusivamente no filesystem local, em `backend/storage`, por Multer configurado com `diskStorage`. Não integrar armazenamento externo. |
| RNF-02 | Os metadados são mantidos em memória nesta fase. Não prometer durabilidade ou recuperação de metadados após reiniciar o processo. |
| RNF-03 | Configurações operacionais, como porta, diretório de armazenamento e limites de upload, devem ser parametrizáveis por variáveis de ambiente quando aplicável; fornecer padrão local seguro para desenvolvimento. |
| RNF-04 | O backend usa Node.js e Express em CommonJS; o frontend usa React e Vite em ESM; o backend permanece em JavaScript sem TypeScript nesta fase. |
| RNF-05 | Preservar Clean Architecture simples: dependências fluem de `routes` para `controllers`, `services` e `repositories`; camadas internas não dependem de Express, React ou Multer. |
| RNF-06 | O frontend chama a API com `fetch` pelo prefixo `/api`; o proxy de desenvolvimento do Vite encaminha a chamada ao backend removendo esse prefixo. |
| RNF-07 | Erros de entrada, Multer e filesystem são tratados nos limites do sistema e retornam respostas HTTP coerentes, sem stack traces, caminhos locais ou detalhes sensíveis ao cliente. |
| RNF-08 | Nomes fornecidos pelo usuário não são usados como caminho físico. O nome físico deve ser gerado de forma segura e não colidir com uploads existentes; o nome original serve apenas para exibição e `Content-Disposition`. |
| RNF-09 | Os testes do backend usam o runner nativo `node:test`. Testes de upload não devem deixar arquivos persistentes fora de diretórios temporários ou do armazenamento isolado de teste. |

## 5. Modelo de dados

### Metadados públicos do documento

| Campo | Tipo | Obrigatório | Descrição |
| --- | --- | --- | --- |
| `id` | string | Sim | Identificador único usado nas operações de listagem e download. Formato a definir antes da implementação. |
| `originalName` | string | Sim | Nome original fornecido no upload; deve ser tratado como dado não confiável ao exibir ou compor o nome de download. |
| `size` | number | Sim | Tamanho do arquivo em bytes, conforme recebido e armazenado. |
| `uploadedAt` | string | Sim | Data e hora do upload em ISO 8601, preferencialmente UTC. |
| `owner` | string | Sim | Identificador do dono. A origem e semântica dependem da decisão de identidade; não é uma credencial. |

O caminho físico, o nome físico gerado e detalhes do Multer são internos e não fazem parte da resposta pública. O repositório deve manter uma associação entre o `id`, os metadados em memória e o arquivo local necessário para recuperar o conteúdo.

## 6. Contratos de API

### Convenções

- URLs consumidas pelo frontend usam o prefixo `/api`; o proxy Vite o remove antes de encaminhar ao backend. Portanto, as rotas do backend correspondem a `/upload`, `/documents` e `/documents/:id/download`.
- Respostas JSON usam `Content-Type: application/json; charset=utf-8` e nomes de propriedades em camelCase.
- A forma exata do envelope de erro deve ser uniforme nos três endpoints. Forma proposta: `{ "error": { "code": "...", "message": "..." } }`.
- Não retornar o caminho local, nome físico interno, stack trace ou objeto bruto de erro.

### `POST /api/upload`

- **Objetivo:** armazenar um documento e registrar seus metadados.
- **Entrada:** `multipart/form-data` com um único campo de arquivo, proposto como `file`.
- **Sucesso:** `201 Created`, corpo JSON com os metadados do documento criado: `id`, `originalName`, `size`, `uploadedAt` e `owner`.
- **Erros esperados:** `400 Bad Request` para arquivo ausente ou requisição multipart inválida; `413 Payload Too Large` se exceder o limite configurado; `415 Unsupported Media Type` caso seja definida uma política de tipos e o arquivo não seja aceito; `500 Internal Server Error` para falha inesperada de gravação ou metadados.
- Se a gravação falhar, não registrar metadados. Se o registro de metadados falhar após a gravação, remover o arquivo recém-gravado quando possível e registrar a falha no servidor.

### `GET /api/documents`

- **Objetivo:** listar os metadados dos documentos conhecidos pela instância atual.
- **Entrada:** sem corpo. Filtros, paginação e autenticação não fazem parte do contrato inicial.
- **Sucesso:** `200 OK`, corpo JSON `{ "documents": [...] }`; cada elemento contém os campos públicos do modelo. Quando não houver documentos, retornar `{ "documents": [] }`.
- **Ordenação:** ainda não definida; escolher e documentar uma ordem determinística antes da implementação.
- A listagem reflete os metadados em memória, não uma varredura/reconstrução do diretório de armazenamento.

### `GET /api/documents/:id/download`

- **Objetivo:** transferir o conteúdo de um documento conhecido pela instância atual.
- **Entrada:** `id` no caminho. Validar o identificador antes de consultar o repositório.
- **Sucesso:** `200 OK`, corpo binário, `Content-Type` apropriado quando conhecido (caso contrário `application/octet-stream`) e `Content-Disposition: attachment` com nome original devidamente sanitizado/codificado.
- **Erros esperados:** `400 Bad Request` para identificador malformado, se houver formato definido; `404 Not Found` para identificador desconhecido ou arquivo indisponível; `500 Internal Server Error` para falha de leitura. Não revelar caminho local.

### Endpoint existente de infraestrutura

`GET /health` existe no seed do backend e serve à verificação básica de saúde. Não substitui os endpoints de documentos nem altera seus contratos.

## 7. Decisões arquiteturais

### Backend

- `routes/`: registra endpoints e conecta middlewares/adaptadores aos controllers. Configuração do Multer fica na borda HTTP, usando `diskStorage` e destino local configurado.
- `controllers/`: interpreta parâmetros e arquivos recebidos, chama os serviços e traduz resultados/erros para status e respostas HTTP.
- `services/`: concentra regras de negócio, como criar metadados, validar operações e coordenar persistência.
- `repositories/`: encapsula o acesso aos metadados em memória e aos arquivos locais necessários para listagem/download. Não conhece Express.
- Fluxo de dependência: `routes -> controllers -> services -> repositories`.
- A configuração física dos uploads permanece estritamente em `backend/storage`; os testes devem poder isolar o destino sem introduzir provedores externos.

### Frontend

- Componentes funcionais React, organizados conforme as pastas existentes para páginas, componentes e serviços.
- A comunicação HTTP fica em um serviço do frontend usando `fetch` e URLs sob `/api`.
- A interface não precisa conhecer caminhos físicos nem detalhes internos do backend.

### Erros e consistência

- Converter erros conhecidos de validação, Multer e ausência de recurso em respostas estáveis; erros inesperados resultam em `500` genérico e registro de diagnóstico somente no servidor.
- Não deixar metadados apontarem para uma gravação que falhou. Arquivos sem metadados podem ocorrer após encerramento abrupto; estratégia de limpeza é pendente e não deve apagar arquivos automaticamente sem política definida.

## 8. Plano de execução

As etapas abaixo descrevem a implementação futura do produto, não tarefas desta entrega. A entrega atual consiste apenas neste documento.

1. **Aprovar contratos e decisões bloqueadoras.** Definir identidade de `owner`, limite e tipos de arquivo, formato do ID, ordenação, política de erros e comportamento de arquivos órfãos. Aceite: decisões registradas e contratos sem campos essenciais indefinidos.
2. **Implementar backend e testes.** Construir upload local via Multer `diskStorage`, metadados em memória, listagem e download respeitando as camadas. Aceite: testes cobrem sucesso, entradas inválidas, limites, ID inexistente e falhas de filesystem; nenhum armazenamento externo é usado.
3. **Implementar frontend e integração.** Criar fluxos de envio, listagem e download usando `fetch` pelo proxy `/api`. Aceite: estados vazio/carregando/sucesso/erro funcionam e os três fluxos integram com a API.
4. **Revisar segurança e consistência.** Avaliar nomes de arquivo, colisões, limites de upload, cabeçalhos, caminhos, mensagens de erro, escopo de `owner` e limpeza de órfãos. Aceite: riscos tratados ou explicitamente documentados e nenhum caminho interno exposto.
5. **Executar validação e automação.** Rodar testes, build e verificações de CI para backend e frontend. Aceite: comandos documentados passam em ambiente limpo e o armazenamento de teste não contamina o repositório.

## 9. Estratégia de testes e aceite do sistema

- Testes unitários dos serviços para regras de criação e consulta de documentos.
- Testes de integração HTTP para os três endpoints, status, formato das respostas e erros.
- Testes de filesystem para sucesso e falhas de gravação/leitura, com diretório isolado.
- Testes de frontend para estados de carregamento, lista vazia, envio, download e erro de API, conforme a infraestrutura já adotada pelo projeto.
- Aceite funcional: uma pessoa consegue enviar um arquivo, vê-lo na lista e baixá-lo; metadados retornados correspondem ao conteúdo armazenado; dados inválidos não geram registros inconsistentes.

## 10. Estado atual conhecido

- O backend é um seed Express com `GET /health`; os endpoints de documento ainda são requisitos planejados.
- O frontend é uma interface estática inicial; os fluxos de documento ainda não estão implementados.
- Existem testes básicos do seed, mas não testes dos fluxos de documentos.
- Multer está previsto nas dependências/instruções do projeto, mas sua configuração de upload ainda faz parte da implementação futura.

## 11. Decisões em aberto

As decisões seguintes devem ser resolvidas antes da implementação da etapa correspondente. Até lá, os pontos são requisitos de decisão, não comportamentos já existentes.

| Tema | Decisão necessária | Recomendação inicial |
| --- | --- | --- |
| Identidade e `owner` | Como obter o dono e se haverá autenticação/isolamento por usuário. | Tratar como aplicação de usuário único na primeira versão; não usar `owner` como controle de acesso sem identidade confiável. |
| Campo multipart | Nome do campo que contém o arquivo. | Adotar `file`, conforme contrato proposto. |
| Limite de upload | Tamanho máximo por arquivo e comportamento para excesso. | Definir limite finito por configuração e responder `413`; valor a aprovar. |
| Tipos de arquivo | Se haverá allowlist de MIME/extensões. | Não confiar apenas no MIME enviado pelo cliente; definir política antes de restringir formatos. |
| Identificador | Formato, fonte e estratégia contra colisões. | Usar identificador opaco gerado no servidor, sem derivar do nome original. |
| Ordenação e volume | Ordem da lista e necessidade de paginação. | Definir ordem estável; manter paginação fora do contrato inicial se o volume esperado for pequeno. |
| Nome de download | Política de sanitização e codificação de nomes Unicode. | Preservar o nome para apresentação, neutralizando separadores e caracteres de cabeçalho. |
| Reinício e órfãos | O que fazer com arquivos no disco sem metadados após reinício/falha. | Não reconstruir nem apagar automaticamente nesta fase; documentar a perda de metadados e rever a durabilidade. |
| Falhas parciais | Retentativa/remoção se gravação e registro divergirem. | Remover o arquivo recém-criado se o registro falhar; documentar falha de limpeza para intervenção operacional. |