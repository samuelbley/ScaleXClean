# ScaleXClean

ScaleXClean é um sistema web para gerenciar escalas de limpeza, envios com fotos,
faltas, justificativas, advertências e voluntariados.

O projeto usa React + Vite no frontend e Supabase como backend, banco
PostgreSQL, autenticação, storage, RLS e rotinas automáticas.

## Stack

- React + Vite
- TypeScript
- Tailwind CSS
- Shadcn/UI
- Supabase Auth
- Supabase PostgreSQL
- Supabase Storage
- React Router
- React Hook Form
- Zod
- TanStack Query

## Funcionalidades Implementadas

### Administrador

- Dashboard com estatísticas.
- Visualização da escala semanal.
- Geração manual de escala.
- Visualização de limpezas.
- Validação e reprovação de limpezas.
- Visualização, aprovação e negação de justificativas.
- Cadastro, edição e remoção lógica de alunos.
- Visualização de faltas.
- Visualização de advertências.
- Visualização de voluntariados.

### Aluno

- Visualização da própria escala.
- Contador até o vencimento da limpeza.
- Envio de limpeza com descrição e múltiplas imagens.
- Upload com preview e barra de progresso.
- Histórico de envios.
- Visualização de faltas.
- Visualização de advertências.
- Visualização e aceite de voluntariados.
- Envio e acompanhamento de justificativas.

### Regras Automáticas

- Existem 9 locais por dia, de segunda a sexta.
- Cada semana possui 45 limpezas.
- Existem 41 alunos cadastrados inicialmente.
- A cada semana, 4 locais ficam sem responsável automaticamente.
- Nenhum aluno repete limpeza na mesma semana.
- A escala semanal é gerada automaticamente aos domingos às 00:00 no horário de São Paulo.
- O administrador também pode gerar escala manualmente.
- Locais sem responsável viram oportunidades de voluntariado.
- Um aluno que aceita voluntariado tem 24 horas para concluir.
- A cada 3 voluntariados concluídos, uma falta válida é removida automaticamente.
- Faltas possuem três estados disciplinares:
  - `missed`: falta válida.
  - `excused`: falta justificada.
  - `justification_denied`: falta recusada.
- A cada 3 faltas válidas, o banco cria uma advertência automática permanente.

## Estrutura do Projeto

```txt
src/
  app/                 Configuração principal da aplicação e providers.
  components/          Componentes compartilhados, layout e UI base.
  features/            Módulos por domínio: auth, admin, student e schedules.
  hooks/               Hooks reutilizáveis globais.
  lib/                 Utilitários, datas, constantes e helpers.
  pages/               Páginas usadas pelas rotas.
  routes/              Rotas protegidas e roteador principal.
  schemas/             Espaço reservado para schemas Zod compartilhados.
  services/            Clientes e serviços externos, incluindo Supabase.
  styles/              CSS global e tokens do Tailwind.
  types/               Tipos compartilhados, incluindo tipos do banco.

supabase/
  migrations/          Migrations SQL versionadas.
  seed.sql             Seed inicial com locais e alunos.
  config.toml          Configuração local do projeto Supabase.

database/
  schema.sql           Schema consolidado para consulta/aplicação manual.
```

## Pré-Requisitos

- Node.js 20 ou superior.
- npm.
- Conta no Supabase.
- Supabase CLI, recomendado para ambiente local.
- Conta na Vercel, para deploy.

## Instalação

```bash
npm install
```

Crie o arquivo `.env` a partir do exemplo:

```bash
cp .env.example .env
```

No Windows PowerShell, se preferir:

```powershell
Copy-Item .env.example .env
```

Preencha:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key
```

## Configuração do Supabase

### 1. Criar o Projeto

1. Acesse o painel do Supabase.
2. Crie um novo projeto.
3. Copie a `Project URL` e a chave `anon public`.
4. Configure esses valores no arquivo `.env`.

### 2. Aplicar Migrations

Com Supabase CLI:

```bash
supabase login
supabase link --project-ref SEU_PROJECT_REF
supabase db push
```

Para ambiente local:

```bash
supabase start
supabase db reset
```

As migrations criam:

- Tabelas principais.
- Constraints.
- Foreign keys.
- Índices.
- Funções RPC.
- Triggers.
- RLS policies.
- Bucket privado `cleaning-submissions`.
- Políticas de storage.
- Rotinas com `pg_cron`.

### 3. Extensões Necessárias

As migrations usam:

- `pgcrypto`, para UUIDs.
- `pg_cron`, para rotinas automáticas.

No Supabase hospedado, confirme se `pg_cron` está habilitado no projeto antes de
depender das rotinas automáticas. Caso o plano/projeto não permita `pg_cron`, use
um cron externo chamando as RPCs equivalentes.

### 4. Seed Inicial

O seed está em:

```txt
supabase/seed.sql
```

Ele cadastra:

- Os 9 locais oficiais de limpeza.
- Os 41 alunos iniciais.

Em ambiente local, `supabase db reset` aplica migrations e seed.

### 5. Criar Usuários

Os usuários são criados no Supabase Auth. Depois, cada usuário precisa ter um
registro em `user_profiles`.

Administrador:

```sql
insert into public.user_profiles (auth_user_id, full_name, role)
values ('AUTH_USER_ID_DO_ADMIN', 'Administrador', 'admin');
```

Aluno:

```sql
insert into public.user_profiles (auth_user_id, full_name, role, student_id)
values (
  'AUTH_USER_ID_DO_ALUNO',
  'Nome do Aluno',
  'student',
  'STUDENT_ID_CORRESPONDENTE'
);
```

## Rodar Localmente

```bash
npm run dev
```

O Vite exibirá a URL local, normalmente:

```txt
http://localhost:5173
```

Outros comandos úteis:

```bash
npm run lint
npm run build
npm run preview
```

## Deploy na Vercel

### 1. Enviar o Projeto para um Repositório

Suba o projeto para GitHub, GitLab ou Bitbucket.

### 2. Importar na Vercel

1. Acesse a Vercel.
2. Clique em `Add New Project`.
3. Importe o repositório.
4. Framework preset: `Vite`.

### 3. Configurar Variáveis de Ambiente

Em `Project Settings > Environment Variables`, adicione:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key
```

Configure para os ambientes desejados:

- Production
- Preview
- Development

### 4. Build Settings

Use os padrões:

```txt
Install Command: npm install
Build Command: npm run build
Output Directory: dist
```

### 5. Configurar URLs no Supabase Auth

No painel do Supabase:

1. Vá em `Authentication > URL Configuration`.
2. Configure `Site URL` com a URL de produção da Vercel.
3. Adicione URLs de preview/local em `Redirect URLs`, se necessário.

Exemplos:

```txt
https://seu-projeto.vercel.app
http://localhost:5173
```

## Segurança

- Rotas protegidas por perfil: administrador e aluno.
- Regras de acesso também protegidas no banco via RLS.
- Upload restrito a imagens `jpg`, `jpeg`, `png` e `webp`.
- Limite de 20 MB por imagem no frontend, banco e bucket.
- Bucket de imagens privado.
- Chave `anon` usada no frontend; nunca use service role no cliente.
- Advertências automáticas por faltas são protegidas contra exclusão.
- Dados sensíveis devem ficar somente em variáveis de ambiente.

## Revisão Técnica Realizada

Foram verificados:

- Build TypeScript.
- Lint.
- Tipagem do cliente Supabase.
- Organização de pastas.
- Componentes repetidos.
- Regras de RLS/storage.
- Fluxos principais de faltas, justificativas, voluntariado e upload.

Correções feitas nesta revisão:

- Configuração do alias `@/*` no `tsconfig.app.json`.
- Complemento dos tipos Supabase com `Relationships`.
- Separação do contexto de auth para eliminar warning de Fast Refresh.
- Correção do hook de justificativas para evitar dependência instável.
- Consolidação de componentes repetidos:
  - `ErrorState`
  - `StatCard`
  - uso comum de `EmptyState`
- Correção do `supabase/seed.sql` para manter acentuação correta.
- Build e lint validados com sucesso.

Resultado:

```txt
npm run lint  -> sem erros
npm run build -> sucesso
```

Observação: o build ainda avisa que o bundle principal passa de 500 kB após
minificação. Isso não quebra a aplicação, mas entra como melhoria futura.

## Melhorias Futuras

- Aplicar code splitting por rota com `lazy()` e `Suspense`.
- Separar chunks manuais no Vite para reduzir o bundle inicial.
- Criar testes unitários para services e helpers.
- Criar testes de integração para regras de escala, faltas e voluntariado.
- Criar testes end-to-end com Playwright.
- Adicionar tela administrativa para vincular usuários Auth a alunos.
- Adicionar auditoria detalhada de ações administrativas.
- Adicionar notificações por e-mail ou push para prazos de limpeza.
- Adicionar painel de configurações para alterar prazos e regras sem migration.
- Melhorar observabilidade com logs estruturados para RPCs e triggers.
- Gerar tipos Supabase automaticamente via CLI em vez de manter manualmente.
- Adicionar paginação e filtros avançados nas listagens administrativas.
- Adicionar confirmação modal para ações críticas.
- Adicionar políticas de retenção e limpeza para imagens antigas no Storage.
- Adicionar CI com lint, build e testes a cada pull request.
