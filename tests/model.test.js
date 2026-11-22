import assert from 'node:assert/strict';
import { GameModel } from '../js/model.js';

const mockSprintData = {
  sprintGoal: 'Meta de Teste',
  tarefasIniciais: 5,
  moralInicial: 100,
  dias: [
    {
      dia: 1,
      titulo: 'Dia 1',
      evento: 'Evento 1',
      opcoes: [
        { texto: 'Certa', acertou: true, impactoMoral: 10, tarefasConcluidas: 1, pontos: 100, feedback: 'Ok' },
        { texto: 'Errada Fatal', acertou: false, impactoMoral: -100, tarefasConcluidas: 0, pontos: 0, feedback: 'Falha' }
      ]
    },
    {
      dia: 2,
      titulo: 'Dia 2',
      evento: 'Evento 2',
      opcoes: [
        { texto: 'Certa 2', acertou: true, impactoMoral: 5, tarefasConcluidas: 1, pontos: 100, feedback: 'Ok' },
        { texto: 'Errada 2', acertou: false, impactoMoral: -20, tarefasConcluidas: 0, pontos: 0, feedback: 'Falha' }
      ]
    }
  ]
};

function createTestModel() {
  const model = new GameModel();
  model.sprintData = mockSprintData;
  model.reset();
  return model;
}

console.log('Iniciando testes unitários do GameModel...\n');

// Teste 1: Estado inicial
{
  const model = createTestModel();
  assert.equal(model.moral, 100, 'Moral inicial deve ser 100');
  assert.equal(model.tasksDone, 0, 'Tarefas concluídas iniciais devem ser 0');
  assert.equal(model.score, 0, 'Pontuação inicial deve ser 0');
  assert.equal(model.isBurnout, false, 'Burnout inicial deve ser falso');
  console.log('✅ Teste 1 passou: Estado inicial validado.');
}

// Teste 2: Teto máximo da moral (não deve ultrapassar 100%)
{
  const model = createTestModel();
  const idxCerta = model.getCurrentOptions().findIndex((o) => o.acertou);
  model.processDecision(idxCerta);

  assert.equal(model.moral, 100, 'Moral não deve ultrapassar 100%');
  assert.equal(model.tasksDone, 1, 'Deve concluir 1 tarefa');
  assert.equal(model.score, 100, 'Deve somar 100 pontos');
  console.log('✅ Teste 2 passou: Limite superior de moral (100%) e pontuação validados.');
}

// Teste 3: Condição de Burnout (moral chega a 0% e encerra a Sprint imediatamente)
{
  const model = createTestModel();
  const idxFatal = model.getCurrentOptions().findIndex((o) => !o.acertou);
  model.processDecision(idxFatal);

  assert.equal(model.moral, 0, 'Moral deve zerar');
  assert.equal(model.isBurnout, true, 'Deve ativar estado de burnout');
  assert.equal(model.isSprintFinished(), true, 'Sprint deve encerrar imediatamente em caso de burnout');

  const summary = model.getFinalSummary();
  assert.equal(summary.sucesso, false, 'Sprint com burnout não pode ser marcada como sucesso');
  console.log('✅ Teste 3 passou: Encerramento antecipado por Burnout validado.');
}

// Teste 4: Geração de relatório CSV para pesquisa
{
  const model = createTestModel();
  const idxCerta = model.getCurrentOptions().findIndex((o) => o.acertou);
  model.processDecision(idxCerta);

  const csv = model.generateMetricsCSV();
  assert.ok(csv.includes('DataHora;Status;Pontuacao'), 'Cabeçalho CSV deve estar presente');
  assert.ok(csv.includes('100;100%;1/5'), 'Métricas da partida devem constar na linha do CSV');
  console.log('✅ Teste 4 passou: Exportação de métricas CSV validada.');
}

console.log('\n🎉 Todos os 4 testes unitários passaram com sucesso!');