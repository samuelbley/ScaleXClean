# ScaleXClean 

"Iniciei esse projeto com a proposta de solucionar um problema do meu cotidiano e de meus colegas, moramos em uma casa do estudante (república) e enfrentamos problemas com o sistema de escala de limpeza e seu funcionamento -  com isso pensei em uma forma de automatizá-lo e melhorá-lo. O projeto está em desenvolvimento, apesar de estar funcional e bonito, têm alguns pequenos detalhes de funcionamento."

Batizei-o de ScaleXClean (Escala Limpa) ele é um sistema web desenvolvido como projeto acadêmico para a minha 
faculdade, com foco na Casa do Estudante. Ele foi baseado em um problema
real encontrado no local: a necessidade de organizar melhor as escalas de
limpeza, o acompanhamento das tarefas, as faltas, as justificativas, etc.

O projeto atende dois perfis principais: administrador e aluno. O administrador
acompanha a escala semanal, valida limpezas, gerencia alunos, analisa
justificativas e visualiza faltas, advertencias e voluntariados. O aluno
acompanha suas tarefas, envia comprovantes de limpeza, consulta seu historico e
participa de oportunidades de voluntariado.

## Sobre o Projeto

O sistema foi pensado para apoiar a organizacao da Casa Masculina da AMF a partir
de uma dificuldade observada na rotina da casa: controlar de forma clara quem e
responsavel por cada limpeza, registrar comprovantes, acompanhar faltas e manter
as regras da escala de forma mais organizada. Ele organiza automaticamente as
limpezas semanais, distribuindo os alunos entre os locais cadastrados e criando
oportunidades de voluntariado quando algum local fica sem responsavel. Tambem
controla faltas, justificativas e advertencias de acordo com as regras definidas
para o funcionamento da escala.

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

## Funcionalidades

### Administrador

- Dashboard com estatisticas.
- Visualizacao da escala semanal.
- Geracao manual de escala.
- Visualizacao, validacao e reprovacao de limpezas.
- Analise de justificativas.
- Cadastro, edicao e remocao logica de alunos.
- Visualizacao de faltas, advertencias e voluntariados.

### Aluno

- Visualizacao da propria escala.
- Contador ate o vencimento da limpeza.
- Envio de limpeza com descricao e imagens.
- Upload com preview e barra de progresso.
- Historico de envios.
- Visualizacao de faltas e advertencias.
- Visualizacao e aceite de voluntariados.
- Envio e acompanhamento de justificativas.

### Regras Principais

- A escala semanal possui 45 limpezas, distribuidas em 9 locais por dia, de
  segunda a sexta.
- Nenhum aluno repete limpeza na mesma semana.
- Locais sem responsavel viram oportunidades de voluntariado.
- Um aluno que aceita voluntariado tem 24 horas para concluir a tarefa.
- A cada 3 voluntariados concluidos, uma falta valida e removida
  automaticamente.
- A cada 3 faltas validas, o sistema registra uma advertencia automatica.

## Estrutura do Projeto

```txt
src/
  app/                 Configuracao principal da aplicacao e providers.
  components/          Componentes compartilhados, layout e UI base.
  features/            Modulos por dominio: auth, admin, student e schedules.
  hooks/               Hooks reutilizaveis globais.
  lib/                 Utilitarios, datas, constantes e helpers.
  pages/               Paginas usadas pelas rotas.
  routes/              Rotas protegidas e roteador principal.
  schemas/             Schemas compartilhados.
  services/            Clientes e servicos externos, incluindo Supabase.
  styles/              CSS global e tokens do Tailwind.
  types/               Tipos compartilhados.

supabase/
  migrations/          Migrations SQL versionadas.
  seed.sql             Seed inicial com locais e alunos.
  config.toml          Configuracao local do projeto Supabase.

database/
  schema.sql           Schema consolidado para consulta ou aplicacao manual.
```
