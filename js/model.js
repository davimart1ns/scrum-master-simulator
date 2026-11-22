export class GameModel {
  constructor() {
    this.phasesCatalog = [
      {
        numero: 1,
        nivel: 'Júnior',
        titulo: 'Sprint de Adaptação',
        goal: 'Entregar o módulo de checkout e pagamentos protegendo o time e os eventos Scrum.',
        arquivo: './fase1.json'
      },
      {
        numero: 2,
        nivel: 'Pleno',
        titulo: 'Sprint de Crise e Legado',
        goal: 'Estabilizar o módulo legado de autenticação lidando com ausências e débito técnico.',
        arquivo: './fase2.json'
      },
      {
        numero: 3,
        nivel: 'Sênior',
        titulo: 'Sprint de Go-Live',
        goal: 'Concluir a homologação bancária e lançar o portal sob pressão executiva.',
        arquivo: './fase3.json'
      }
    ];

    this.currentPhase = 1;
    this.maxUnlockedPhase = Number(localStorage.getItem('sms_unlocked_phase')) || 1;
    this.sprintData = null;
    this.currentDayIndex = 0;
    this.moral = 100;
    this.tasksDone = 0;
    this.totalTasks = 5;
    this.score = 0;
    this.isBurnout = false;
    this.history = [];
    this.remainingTasksHistory = [];
    this.currentShuffledOptions = [];
    this.sessionStartTime = 0;
    this.dayStartTime = 0;
  }

  getPhasesStatus() {
    return this.phasesCatalog.map((phase) => ({
      ...phase,
      unlocked: phase.numero <= this.maxUnlockedPhase,
      completed: phase.numero < this.maxUnlockedPhase
    }));
  }

  resetProgress() {
    this.maxUnlockedPhase = 1;
    localStorage.setItem('sms_unlocked_phase', '1');
  }

  async loadPhase(phaseNumber) {
    const phaseInfo = this.phasesCatalog.find((p) => p.numero === phaseNumber);
    if (!phaseInfo) {
      throw new Error(`Fase ${phaseNumber} não encontrada.`);
    }

    const response = await fetch(phaseInfo.arquivo);
    if (!response.ok) {
      throw new Error(`Não foi possível carregar ${phaseInfo.arquivo}.`);
    }

    this.currentPhase = phaseNumber;
    this.sprintData = await response.json();
    this.reset();
  }

  reset() {
    this.currentDayIndex = 0;
    this.moral = this.sprintData.moralInicial ?? 100;
    this.totalTasks = this.sprintData.tarefasIniciais ?? 5;
    this.tasksDone = 0;
    this.score = 0;
    this.isBurnout = false;
    this.history = [];
    this.remainingTasksHistory = [this.totalTasks];
    this.sessionStartTime = Date.now();
    this.dayStartTime = Date.now();
    this.prepareCurrentDayOptions();
  }

  prepareCurrentDayOptions() {
    const day = this.getCurrentDay();
    if (!day) {
      this.currentShuffledOptions = [];
      return;
    }

    const cloned = day.opcoes.map((opt) => ({ ...opt }));
    for (let i = cloned.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [cloned[i], cloned[j]] = [cloned[j], cloned[i]];
    }
    this.currentShuffledOptions = cloned;
  }

  getCurrentDay() {
    return this.sprintData.dias[this.currentDayIndex];
  }

  getCurrentOptions() {
    return this.currentShuffledOptions;
  }

  getTotalDays() {
    return this.sprintData.dias.length;
  }

  processDecision(optionIndex) {
    const day = this.getCurrentDay();
    const option = this.currentShuffledOptions[optionIndex];
    const tempoDecisaoSegundos = Number(((Date.now() - this.dayStartTime) / 1000).toFixed(2));

    this.moral = Math.max(0, Math.min(100, this.moral + option.impactoMoral));
    this.tasksDone = Math.min(this.totalTasks, this.tasksDone + option.tarefasConcluidas);
    this.score += option.pontos;

    if (this.moral === 0) {
      this.isBurnout = true;
    }

    const remaining = this.totalTasks - this.tasksDone;
    this.remainingTasksHistory.push(remaining);

    this.history.push({
      dia: day.dia,
      titulo: day.titulo,
      acertou: option.acertou,
      escolha: option.texto,
      tempoSegundos: tempoDecisaoSegundos
    });

    return option;
  }

  nextDay() {
    this.currentDayIndex++;
    if (!this.isSprintFinished()) {
      this.dayStartTime = Date.now();
      this.prepareCurrentDayOptions();
    }
  }

  isSprintFinished() {
    return this.isBurnout || this.currentDayIndex >= this.getTotalDays();
  }

  getFinalSummary() {
    const metaAtingida = !this.isBurnout && this.tasksDone >= 4 && this.moral >= 50;
    const duracaoTotalSegundos = Number(((Date.now() - this.sessionStartTime) / 1000).toFixed(2));
    const totalAcertos = this.history.filter((item) => item.acertou).length;

    // Desbloqueia a próxima fase se venceu
    if (metaAtingida && this.currentPhase < this.phasesCatalog.length) {
      if (this.maxUnlockedPhase < this.currentPhase + 1) {
        this.maxUnlockedPhase = this.currentPhase + 1;
        localStorage.setItem('sms_unlocked_phase', String(this.maxUnlockedPhase));
      }
    }

    return {
      fase: this.currentPhase,
      hasNextPhase: metaAtingida && this.currentPhase < this.phasesCatalog.length,
      sucesso: metaAtingida,
      burnout: this.isBurnout,
      score: this.score,
      moral: this.moral,
      tasksDone: this.tasksDone,
      totalTasks: this.totalTasks,
      totalAcertos,
      rodadasJogadas: this.history.length,
      duracaoTotalSegundos,
      history: this.history
    };
  }

  generateMetricsCSV() {
    const summary = this.getFinalSummary();
    const timestamp = new Date().toISOString();
    const status = summary.burnout
      ? 'Burnout'
      : summary.sucesso
        ? 'Sucesso'
        : 'Incompleta';

    const detalhesDias = summary.history
      .map((h) => `D${h.dia}:${h.acertou ? 'Acerto' : 'Erro'}(${h.tempoSegundos}s)`)
      .join(' | ');

    const header =
      'DataHora;Fase;Status;Pontuacao;MoralFinal_%;TarefasEntregues;Acertos;RodadasJogadas;DuracaoTotal_s;DetalhesPorDia';
    const row = [
      timestamp,
      summary.fase,
      status,
      summary.score,
      summary.moral,
      `${summary.tasksDone}/${summary.totalTasks}`,
      summary.totalAcertos,
      summary.rodadasJogadas,
      summary.duracaoTotalSegundos,
      `"${detalhesDias}"`
    ].join(';');

    return `${header}\n${row}`;
  }
}