import { GameModel } from './model.js';
import { GameView } from './view.js';

class MenuState {
  constructor(controller) {
    this.controller = controller;
  }

  enter() {
    const phasesStatus = this.controller.model.getPhasesStatus();
    this.controller.view.renderMenu(phasesStatus, (phaseNumber) => {
      this.controller.startPhase(phaseNumber);
    });
    this.controller.view.showScreen('menu');
  }
}

class SprintState {
  constructor(controller) {
    this.controller = controller;
  }

  enter() {
    this.controller.view.showScreen('sprint');
    this.controller.view.renderTeamAndPowers(
      this.controller.model,
      'Time pronto para iniciar a Sprint! Contamos com você.'
    );
    this.loadCurrentDay();
  }

  loadCurrentDay() {
    const { model, view } = this.controller;
    const dayData = model.getCurrentDay();
    const shuffledOptions = model.getCurrentOptions();

    view.renderHUD(model);
    view.renderTeamAndPowers(model);
    view.renderHeroCharacter(model);
    view.renderKanban(model.totalTasks, model.tasksDone, false);
    view.renderDay(model.currentPhase, dayData, shuffledOptions, (optionIndex) =>
      this.handleDecision(optionIndex)
    );
  }

  handleDecision(optionIndex) {
    const { model, view } = this.controller;
    const chosenOption = model.processDecision(optionIndex);
    const isEnding = model.isBurnout || model.currentDayIndex === model.getTotalDays() - 1;
    const reactionQuote = view.getTeamReactionQuote(chosenOption);

    view.renderHUD(model);
    view.renderTeamAndPowers(model, reactionQuote);
    view.renderHeroCharacter(
      model,
      chosenOption.acertou
        ? 'Excelente escolha! Seguimos no ritmo certo.'
        : 'Cuidado, essa decisão impactou o fluxo do time.'
    );
    view.renderKanban(model.totalTasks, model.tasksDone, isEnding);
    view.renderFeedback(chosenOption, optionIndex, isEnding, model.isBurnout);
  }

  advance() {
    const { model } = this.controller;
    model.nextDay();

    if (model.isSprintFinished()) {
      this.controller.setState('result');
    } else {
      this.loadCurrentDay();
    }
  }
}

class ResultState {
  constructor(controller) {
    this.controller = controller;
  }

  enter() {
    const summary = this.controller.model.getFinalSummary();
    this.controller.view.renderResult(summary);
    this.controller.view.showScreen('result');
  }
}

class GameController {
  constructor() {
    this.model = new GameModel();
    this.view = new GameView();

    this.states = {
      menu: new MenuState(this),
      sprint: new SprintState(this),
      result: new ResultState(this)
    };

    this.currentState = null;
    this.bindEvents();
  }

  bindEvents() {
    document.getElementById('btn-next-day').addEventListener('click', () => {
      if (this.currentState instanceof SprintState) {
        this.currentState.advance();
      }
    });

    document.getElementById('btn-power-shield').addEventListener('click', () => {
      if (this.model.useShield()) {
        this.view.playSound('power');
        this.view.renderTeamAndPowers(
          this.model,
          '🛡️ Escudo Ágil ativado! O time está protegido contra perda de moral nesta rodada.'
        );
      }
    });

    document.getElementById('btn-power-coffee').addEventListener('click', () => {
      if (this.model.useCoffee()) {
        this.view.playSound('power');
        this.view.renderHUD(this.model);
        this.view.renderHeroCharacter(this.model, 'Pausa estratégica! A energia do time subiu.');
        this.view.spawnFloatingText('+15% Moral', true, this.view.hudMoralText);
        this.view.renderTeamAndPowers(
          this.model,
          '☕ Pausa para o café e alinhamento! A energia da equipe subiu (+15% Moral).'
        );
      }
    });

    document.getElementById('btn-next-phase').addEventListener('click', () => {
      this.startPhase(this.model.currentPhase + 1);
    });

    document.getElementById('btn-restart').addEventListener('click', () => {
      this.startPhase(this.model.currentPhase);
    });

    document.getElementById('btn-menu').addEventListener('click', () => {
      this.setState('menu');
    });

    document.getElementById('btn-reset-progress').addEventListener('click', () => {
      this.model.resetProgress();
      this.setState('menu');
    });

    document.getElementById('btn-export-csv').addEventListener('click', () => {
      const csvContent = this.model.generateMetricsCSV();
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);

      const link = document.createElement('a');
      link.href = url;
      link.download = `metricas_fase${this.model.currentPhase}_${Date.now()}.csv`;
      link.click();

      URL.revokeObjectURL(url);
    });
  }

  async startPhase(phaseNumber) {
    try {
      await this.model.loadPhase(phaseNumber);
      this.setState('sprint');
    } catch (error) {
      alert(`Erro ao carregar a Fase ${phaseNumber}. Verifique se o arquivo fase${phaseNumber}.json existe.`);
      console.error(error);
    }
  }

  setState(stateName) {
    this.currentState = this.states[stateName];
    this.currentState.enter();
  }

  init() {
    this.setState('menu');
  }
}

const app = new GameController();
app.init();