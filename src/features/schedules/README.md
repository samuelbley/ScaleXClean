# Geração de escalas

## Regras

- A semana possui 5 dias úteis: segunda até sexta.
- Cada dia possui 9 locais de limpeza.
- Cada semana possui 45 vagas de limpeza.
- Existem 41 alunos ativos.
- Toda escala semanal fica com 41 vagas atribuídas e 4 vagas sem responsável.
- Nenhum aluno pode aparecer mais de uma vez na mesma semana.

## Algoritmo

1. Monta os 45 slots da semana combinando 5 dias úteis com os 9 locais ativos.
2. Embaralha os 45 slots.
3. Seleciona os 4 primeiros slots embaralhados como `unassigned`.
4. Embaralha os 41 alunos ativos.
5. Distribui os 41 alunos nos slots restantes.
6. Persiste a escala em uma transação no banco.

O banco reforça a regra principal com um índice único parcial:
`(schedule_id, student_id) where student_id is not null`.
