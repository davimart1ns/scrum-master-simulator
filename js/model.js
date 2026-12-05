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

    // Habilidades Táticas (1x por campanha)
    this.shieldUsed = localStorage.getItem('sms_shield_used') === 'true';
    this.shieldArmed = false;
    this.coffeeUsed = localStorage.getItem('sms_coffee_used') === 'true';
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
    this.shieldUsed = false;
    this.shieldArmed = false;
    this.coffeeUsed = false;
    localStorage.setItem('sms_unlocked_phase', '1');
    localStorage.removeItem('sms_shield_used');
    localStorage.removeItem('sms_coffee_used');
  }

  async loadPhase(phaseNumber) {
    const phaseInfo = this.phasesCatalog.find((p) => p.numero === phaseNumber);
    if (!phaseInfo) throw new Error(`Fase ${phaseNumber} não encontrada.`);

    const response = await fetch(phaseInfo.arquivo);
    if (!response.ok) throw new Error(`Não foi possível carregar ${phaseInfo.arquivo}.`);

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
    this.shieldArmed = false;
    this.prepareCurrentDayOptions();
  }

  useShield() {
    if (this.shieldUsed) return false;
    this.shieldUsed = true;
    this.shieldArmed = true;
    localStorage.setItem('sms_shield_used', 'true');
    return true;
  }

  useCoffee() {
    if (this.coffeeUsed) return false;
    this.coffeeUsed = true;
    this.moral = Math.min(100, this.moral + 15);
    localStorage.setItem('sms_coffee_used', 'true');
    return true;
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
    const rawOption = this.currentShuffledOptions[optionIndex];
    const tempoDecisaoSegundos = Number(((Date.now() - this.dayStartTime) / 1000).toFixed(2));

    let impactoMoralFinal = rawOption.impactoMoral;
    let shieldBlockedDamage = false;

    if (this.shieldArmed && impactoMoralFinal < 0) {
      impactoMoralFinal = 0;
      shieldBlockedDamage = true;
    }
    this.shieldArmed = false;

    this.moral = Math.max(0, Math.min(100, this.moral + impactoMoralFinal));
    this.tasksDone = Math.min(this.totalTasks, this.tasksDone + rawOption.tarefasConcluidas);
    this.score += rawOption.pontos;

    if (this.moral === 0) {
      this.isBurnout = true;
    }

    const remaining = this.totalTasks - this.tasksDone;
    this.remainingTasksHistory.push(remaining);

    this.history.push({
      dia: day.dia,
      titulo: day.titulo,
      acertou: rawOption.acertou,
      escolha: rawOption.texto,
      tempoSegundos: tempoDecisaoSegundos
    });

    return {
      ...rawOption,
      impactoMoral: impactoMoralFinal,
      shieldBlockedDamage
    };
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

    if (metaAtingida && this.currentPhase < this.phasesCatalog.length) {
      if (this.maxUnlockedPhase < this.currentPhase + 1) {
        this.maxUnlockedPhase = this.currentPhase + 1;
        localStorage.setItem('sms_unlocked_phase', String(this.maxUnlockedPhase));
      }
    }

    let patente = 'Scrum Master Aprendiz';
    if (this.isBurnout) {
      patente = 'Gerente Sob Pressão';
    } else if (metaAtingida && totalAcertos === 5 && this.moral >= 90) {
      patente = 'Lenda do Scrum';
    } else if (metaAtingida && this.moral >= 75) {
      patente = 'Guardião do Time';
    } else if (metaAtingida) {
      patente = 'Facilitador Ágil';
    }

    const badges = [];
    if (totalAcertos === 5) badges.push('🏆 Gabarito Ágil (5/5 Acertos)');
    if (!this.isBurnout && this.moral >= 85) badges.push('💚 Ritmo Sustentável (Moral ≥ 85%)');
    if (metaAtingida && !this.shieldUsed && !this.coffeeUsed) badges.push('🎯 Sem Ajuda Extra');
    if (metaAtingida && this.moral === 50) badges.push('🔥 Vitória no Limite');

    return {
      fase: this.currentPhase,
      hasNextPhase: metaAtingida && this.currentPhase < this.phasesCatalog.length,
      sucesso: metaAtingida,
      burnout: this.isBurnout,
      patente,
      badges,
      score: this.score,
      moral: this.moral,
      tasksDone: this.tasksDone,
      totalTasks: this.totalTasks,
      totalAcertos,
      rodadasJogadas: this.history.length,
      duracaoTotalSegundos,
      totalDays: this.getTotalDays(),
      remainingTasksHistory: this.remainingTasksHistory,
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
      'DataHora;Fase;Status;Patente;Pontuacao;MoralFinal_%;TarefasEntregues;Acertos;RodadasJogadas;DuracaoTotal_s;DetalhesPorDia';
    const row = [
      timestamp,
      summary.fase,
      status,
      `"${summary.patente}"`,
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