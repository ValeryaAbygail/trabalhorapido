# StudyFlow

Aplicação full stack para organizar tarefas de estudo. Cada pessoa gerencia apenas as próprias tarefas; uma tarefa principal não pode ser concluída enquanto tiver etapas vinculadas em aberto.

## Tecnologias e versões

- Node.js e Express 5; arquitetura MVC por rotas, controllers e services.
- MariaDB/MySQL (compatível com XAMPP) com Prisma ORM e `@prisma/client` **7.10.0** (fixados sem faixa de versão).
- JWT para autenticação, bcryptjs para hash de senha e Zod para validação.
- React 19, Vite e Tailwind CSS **4.3.0**, com integração oficial `@tailwindcss/vite` **4.3.0**.

## Requisitos

Node.js compatível com Vite 7 (20.19+ ou 22.12+) e XAMPP com o serviço MySQL/MariaDB iniciado.

## Executar localmente

1. Instale as dependências na raiz e nos dois pacotes: `npm install`, `npm install --prefix backend` e `npm install --prefix frontend`.
2. No XAMPP, inicie MySQL; em phpMyAdmin crie um banco chamado `studyflow` (collation `utf8mb4_unicode_ci`). Copie `backend/.env.example` para `backend/.env` e ajuste `DATABASE_URL` com usuário/senha do MySQL; defina também um `JWT_SECRET` longo e aleatório. No XAMPP padrão, normalmente o usuário é `root`, sem senha.
3. Copie `frontend/.env.example` para `frontend/.env` se a API não estiver em `http://localhost:3000/api`.
4. Gere o cliente e aplique as migrations: `npm run db:generate --prefix backend` e `npm run db:migrate --prefix backend`.
5. Inicie API e interface pela raiz com `npm run dev`. API: `http://localhost:3000`; interface: `http://localhost:5173`.
6. Verifique a API em `GET /api/health`. Para validar a compilação do frontend, use `npm run build` na raiz.

Nunca publique `.env`. Os arquivos `.env.example` contêm apenas valores de exemplo; altere o segredo e as credenciais em cada ambiente.

## Modelo e regra de negócio

- `User`: nome, e-mail único e hash da senha.
- `Task`: título, descrição, disciplina, prazo, prioridade, situação, proprietário e vínculo opcional a uma tarefa principal.
- Uma tarefa só pode ser concluída quando todas as etapas diretamente vinculadas estiverem concluídas. Uma etapa não pode ser vinculada a tarefa concluída. A API também confere a propriedade do registro antes de ler, editar ou excluir.

## Rotas principais

| Método | Rota | Acesso | Descrição |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Público | Cadastro; recebe `name`, `email`, `password`. |
| `POST` | `/api/auth/login` | Público | Login; retorna usuário e JWT. |
| `GET` | `/api/health` | Público | Verificação de disponibilidade. |
| `GET` | `/api/tasks` | JWT | Lista tarefas principais do usuário autenticado. |
| `POST` | `/api/tasks` | JWT | Cria tarefa; aceita os campos da tarefa e `parentId` opcional. |
| `GET` | `/api/tasks/:id` | JWT | Consulta tarefa própria. |
| `PATCH` | `/api/tasks/:id` | JWT | Atualiza campos permitidos ou situação. |
| `DELETE` | `/api/tasks/:id` | JWT | Exclui tarefa própria. |

Envie o token no cabeçalho `Authorization: Bearer <token>`. Prioridades aceitas: `LOW`, `MEDIUM`, `HIGH`; situações: `PENDING`, `IN_PROGRESS`, `COMPLETED`. Erros retornam JSON com `message` e, para validação, `errors`.

## Demonstração da regra

1. Cadastre uma tarefa principal e uma etapa vinculada usando seu `parentId`.
2. Tente alterar a tarefa principal para `COMPLETED`: a API responde `409` enquanto a etapa estiver aberta.
3. Conclua a etapa e tente novamente: a operação passa.
4. Tente consultar/alterar tarefa com token ausente (401) ou com ID pertencente a outro usuário (404).

## Publicação

- Backend: hospede `backend` em Render ou serviço equivalente, configure `DATABASE_URL`, `JWT_SECRET`, `PORT` e `CLIENT_ORIGIN`, instale dependências e execute `npm run db:deploy --prefix backend` no deploy. O banco do XAMPP local não é acessível publicamente; para produção, use MariaDB/MySQL hospedado ou outro banco acessível pelo backend.
- Frontend: publique `frontend` na Vercel ou equivalente; configure `VITE_API_URL` com a URL HTTPS pública da API acrescida de `/api`; comando de build `npm run build` e diretório de saída `dist`.
- Use MariaDB/MySQL acessível pelo backend publicado e confira CORS para a origem pública do frontend. Não inclua segredos no bundle do frontend.

## Referências de interface

A interface foi escrita para este projeto com React e classes utilitárias Tailwind; não foram copiados componentes externos. O projeto usa Lucide React para ícones. A fonte DM Sans é carregada do Google Fonts; se necessário, substitua-a por fonte local para ambientes sem acesso externo.
