export class GameView {
  constructor() {
    this.screens = {
      menu: document.getElementById('screen-menu'),
      sprint: document.getElementById('screen-sprint'),
      result: document.getElementById('screen-result')
    };

    this.phasesContainer = document.getElementById('phases-container');

    this.hudDay = document.getElementById('hud-day');
    this.hudMoralText = document.getElementById('hud-moral-text');
    this.hudMoralBar = document.getElementById('hud-moral-bar');
    this.hudTasks = document.getElementById('hud-tasks');
    this.hudScore = document.getElementById('hud-score');

    this.teamAvatars = document.getElementById('team-avatars');
    this.teamSpeech = document.getElementById('team-speech');
    this.btnPowerShield = document.getElementById('btn-power-shield');
    this.btnPowerCoffee = document.getElementById('btn-power-coffee');
    this.shieldActiveTag = document.getElementById('shield-active-tag');

    this.kanbanTodo = document.getElementById('kanban-todo');
    this.kanbanDoing = document.getElementById('kanban-doing');
    this.kanbanDone = document.getElementById('kanban-done');
    this.burndownContainer = document.getElementById('burndown-chart');

    this.eventCard = document.getElementById('event-card');
    this.eventBadge = document.getElementById('event-day-badge');
    this.eventTitle = document.getElementById('event-title');
    this.eventDescription = document.getElementById('event-description');
    this.optionsContainer = document.getElementById('options-container');

    this.feedbackBox = document.getElementById('feedback-box');
    this.feedbackStatus = document.getElementById('feedback-status');
    this.feedbackDelta = document.getElementById('feedback-delta');
    this.feedbackText = document.getElementById('feedback-text');
    this.btnNextDay = document.getElementById('btn-next-day');

    this.resultBadge = document.getElementById('result-badge');
    this.resultRank = document.getElementById('result-rank');
    this.resultTitle = document.getElementById('result-title');
    this.resultSubtitle = document.getElementById('result-subtitle');
    this.finalScore = document.getElementById('final-score');
    this.finalMoral = document.getElementById('final-moral');
    this.finalTasks = document.getElementById('final-tasks');
    this.badgesContainer = document.getElementById('badges-container');
    this.resultHistory = document.getElementById('result-history');
    this.btnNextPhase = document.getElementById('btn-next-phase');
  }

  playSound(type) {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.connect(gain);
      gain.connect(ctx.destination);

      if (type === 'success') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(523.25, ctx.currentTime);
        osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.08);
      } else if (type === 'power') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(440, ctx.currentTime);
        osc.frequency.setValueAtTime(880, ctx.currentTime + 0.1);
      } else {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(220, ctx.currentTime);
        osc.frequency.setValueAtTime(165, ctx.currentTime + 0.1);
      }

      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);

      osc.start();
      osc.stop(ctx.currentTime + 0.25);
    } catch {
      // Ignora bloqueio de áudio
    }
  }

  spawnFloatingText(text, isPositive, targetElement) {
    if (!targetElement) return;
    const rect = targetElement.getBoundingClientRect();
    const el = document.createElement('div');
    el.className = `floating-delta ${isPositive ? 'pos' : 'neg'}`;
    el.textContent = text;
    el.style.left = `${rect.left + rect.width / 2 - 25}px`;
    el.style.top = `${rect.top}px`;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1100);
  }

  triggerErrorShake() {
    this.eventCard.classList.remove('shake');
    void this.eventCard.offsetWidth; // força reflow para reiniciar animação
    this.eventCard.classList.add('shake');
  }

  showScreen(screenKey) {
    Object.values(this.screens).forEach((screen) => screen.classList.remove('active'));
    this.screens[screenKey].classList.add('active');
  }

  renderMenu(phasesStatus, onSelectPhase) {
    this.phasesContainer.innerHTML = '';

    phasesStatus.forEach((phase) => {
      const card = document.createElement('div');
      card.className = `phase-card ${phase.unlocked ? 'unlocked' : 'locked'}`;

      const statusText = phase.completed
        ? '✅ Concluída'
        : phase.unlocked
          ? '🔓 Liberada'
          : '🔒 Bloqueada';

      card.innerHTML = `
        <div>
          <div class="phase-header">
            <span class="phase-level">FASE ${phase.numero} • ${phase.nivel}</span>
            <span class="phase-status">${statusText}</span>
          </div>
          <h3>${phase.titulo}</h3>
          <p class="phase-goal">${phase.goal}</p>
        </div>
        <button class="btn btn-primary phase-btn" ${phase.unlocked ? '' : 'disabled'}>
          ${phase.unlocked ? `Jogar Fase ${phase.numero}` : 'Vença a anterior'}
        </button>
      `;

      if (phase.unlocked) {
        card.querySelector('button').addEventListener('click', () => onSelectPhase(phase.numero));
      }

      this.phasesContainer.appendChild(card);
    });
  }

  renderTeamAndPowers(model, customSpeech = null) {
    // Atualiza expressão facial dos 3 devs conforme a moral
    let face = '😄';
    if (model.moral === 0) face = '🤯';
    else if (model.moral < 40) face = '😰';
    else if (model.moral < 70) face = '😐';

    this.teamAvatars.querySelectorAll('.dev-face').forEach((el) => {
      el.textContent = face;
    });

    if (customSpeech) {
      this.teamSpeech.innerHTML = `💬 <em>"${customSpeech}"</em>`;
    }

    // Atualiza estado dos botões de habilidade
    this.btnPowerShield.disabled = model.shieldUsed;
    this.btnPowerShield.classList.toggle('active-shield', model.shieldArmed);
    this.shieldActiveTag.classList.toggle('hidden', !model.shieldArmed);

    this.btnPowerCoffee.disabled = model.coffeeUsed || model.moral >= 100;
  }

  getTeamReactionQuote(option) {
    const quotesSuccess = [
      'Ana (Backend): "Boa! Assim conseguimos manter o código limpo e entregar no prazo."',
      'Lucas (Frontend): "Valeu por blindar o time, deu até ânimo para puxar a próxima tarefa!"',
      'Mari (QA): "Excelente decisão! Com qualidade garantida, ninguém precisa virar a noite."'
    ];
    const quotesFail = [
      'Ana (Backend): "Desse jeito o débito técnico vai explodir na sexta-feira..."',
      'Lucas (Frontend): "Ninguém aguenta esse ritmo sem foco, estamos sobrecarregados."',
      'Mari (QA): "Sem alinhamento e sem testes, vai chover bug em produção."'
    ];
    const list = option.acertou ? quotesSuccess : quotesFail;
    return list[Math.floor(Math.random() * list.length)];
  }

  renderHUD(model) {
    const currentDayNumber = Math.min(model.currentDayIndex + 1, model.getTotalDays());
    this.hudDay.textContent = `Dia ${currentDayNumber} / ${model.getTotalDays()}`;
    this.hudMoralText.textContent = `${model.moral}%`;
    this.hudMoralBar.style.width = `${model.moral}%`;

    if (model.moral >= 60) {
      this.hudMoralBar.style.backgroundColor = 'var(--success-green)';
    } else if (model.moral >= 35) {
      this.hudMoralBar.style.backgroundColor = '#f59e0b';
    } else {
      this.hudMoralBar.style.backgroundColor = 'var(--error-red)';
    }

    this.hudTasks.textContent = `${model.tasksDone} / ${model.totalTasks}`;
    this.hudScore.textContent = `${model.score} pts`;
  }

  renderKanban(totalTasks, tasksDone, isSprintOver = false) {
    this.kanbanTodo.innerHTML = '';
    this.kanbanDoing.innerHTML = '';
    this.kanbanDone.innerHTML = '';

    for (let i = 1; i <= totalTasks; i++) {
      const chip = document.createElement('span');
      chip.className = 'task-chip';
      chip.textContent = `US-0${i}`;

      if (i <= tasksDone) {
        chip.classList.add('done');
        this.kanbanDone.appendChild(chip);
      } else if (!isSprintOver && i === tasksDone + 1) {
        this.kanbanDoing.appendChild(chip);
      } else {
        this.kanbanTodo.appendChild(chip);
      }
    }
  }

  renderBurndown(remainingHistory, totalTasks, totalDays) {
    const width = 280;
    const height = 80;
    const padX = 18;
    const padY = 10;
    const chartW = width - padX * 2;
    const chartH = height - padY * 2;

    const getX = (dayIdx) => padX + (dayIdx / totalDays) * chartW;
    const getY = (tasksLeft) => padY + ((totalTasks - tasksLeft) / totalTasks) * chartH;

    const idealStart = `${getX(0)},${getY(totalTasks)}`;
    const idealEnd = `${getX(totalDays)},${getY(0)}`;

    const realPoints = remainingHistory
      .map((val, idx) => `${getX(idx)},${getY(val)}`)
      .join(' ');

    const circles = remainingHistory
      .map(
        (val, idx) =>
          `<circle cx="${getX(idx)}" cy="${getY(val)}" r="3.2" fill="#e62e2d" stroke="#14141a" stroke-width="1" />`
      )
      .join('');

    this.burndownContainer.innerHTML = `
      <svg viewBox="0 0 ${width} ${height}">
        <line x1="${padX}" y1="${padY}" x2="${padX}" y2="${height - padY}" stroke="#2a2a35" stroke-width="1" />
        <line x1="${padX}" y1="${height - padY}" x2="${width - padX}" y2="${height - padY}" stroke="#2a2a35" stroke-width="1" />
        <line x1="${idealStart.split(',')[0]}" y1="${idealStart.split(',')[1]}" x2="${idealEnd.split(',')[0]}" y2="${idealEnd.split(',')[1]}" stroke="#6b7280" stroke-width="1.5" stroke-dasharray="4,3" />
        <polyline fill="none" stroke="#e62e2d" stroke-width="2.2" points="${realPoints}" />
        ${circles}
      </svg>
    `;
  }

  renderDay(phaseNumber, dayData, shuffledOptions, onSelectOption) {
    this.eventBadge.textContent = `FASE ${phaseNumber} • DIA ${dayData.dia} DE 5`;
    this.eventTitle.textContent = dayData.titulo;
    this.eventDescription.textContent = dayData.evento;

    this.feedbackBox.classList.add('hidden');
    this.feedbackBox.classList.remove('correct', 'wrong');

    this.optionsContainer.innerHTML = '';
    shuffledOptions.forEach((opcao, index) => {
      const btn = document.createElement('button');
      btn.className = 'option-btn';
      btn.textContent = opcao.texto;
      btn.addEventListener('click', () => onSelectOption(index));
      this.optionsContainer.appendChild(btn);
    });
  }

  renderFeedback(option, selectedIndex, isEnding, isBurnout) {
    this.playSound(option.acertou ? 'success' : 'error');

    // Efeitos visuais de feedback
    if (option.pontos > 0) {
      this.spawnFloatingText(`+${option.pontos} pts`, true, this.hudScore);
    }
    if (option.impactoMoral !== 0) {
      const sinal = option.impactoMoral > 0 ? `+${option.impactoMoral}%` : `${option.impactoMoral}%`;
      this.spawnFloatingText(`${sinal} Moral`, option.impactoMoral > 0, this.hudMoralText);
    }
    if (!option.acertou && !option.shieldBlockedDamage) {
      this.triggerErrorShake();
    }

    const buttons = this.optionsContainer.querySelectorAll('.option-btn');
    buttons.forEach((btn, idx) => {
      btn.disabled = true;
      if (idx === selectedIndex) {
        btn.classList.add(option.acertou ? 'selected-correct' : 'selected-wrong');
      }
    });

    const sinalMoral = option.impactoMoral >= 0 ? `+${option.impactoMoral}%` : `${option.impactoMoral}%`;
    this.feedbackStatus.textContent = option.acertou ? '✅ DECISÃO ALINHADA AO SCRUM' : '❌ VIOLAÇÃO DE BOAS PRÁTICAS';
    this.feedbackDelta.textContent = option.shieldBlockedDamage
      ? `+${option.pontos} pts | 🛡️ Dano bloqueado pelo Escudo`
      : `+${option.pontos} pts | Moral ${sinalMoral}`;
    this.feedbackText.textContent = option.feedback;

    this.feedbackBox.classList.remove('hidden');
    this.feedbackBox.classList.add(option.acertou ? 'correct' : 'wrong');

    if (isBurnout) {
      this.btnNextDay.textContent = 'Moral Zerada! Ver Relatório de Burnout →';
    } else if (isEnding) {
      this.btnNextDay.textContent = 'Encerrar Sprint e Ver Resultado →';
    } else {
      this.btnNextDay.textContent = 'Avançar para o Próximo Dia →';
    }
  }

  renderResult(summary) {
    this.resultRank.textContent = `Patente: ${summary.patente}`;

    if (summary.burnout) {
      this.resultBadge.textContent = `FASE ${summary.fase} • GAME OVER`;
      this.resultTitle.textContent = '💥 Sprint Cancelada por Burnout';
      this.resultSubtitle.textContent =
        'A moral da equipe chegou a 0% antes do fim da Sprint. Sem sustentabilidade, o time parou.';
    } else if (summary.sucesso) {
      this.resultBadge.textContent = `FASE ${summary.fase} • CONCLUÍDA`;
      this.resultTitle.textContent =
        summary.fase === 3 ? '🏆 Campanha Concluída! Scrum Master Sênior!' : '🎉 Sprint Bem-Sucedida!';
      this.resultSubtitle.textContent = summary.hasNextPhase
        ? `Você desbloqueou a Fase ${summary.fase + 1}! Avance para enfrentar desafios de maior complexidade.`
        : 'Parabéns! Você concluiu toda a jornada de Scrum Master com excelência.';
    } else {
      this.resultBadge.textContent = `FASE ${summary.fase} • INCOMPLETA`;
      this.resultTitle.textContent = '⚠️ Sprint Comprometida';
      this.resultSubtitle.textContent =
        'Você precisa entregar pelo menos 4 tarefas e manter 50% de moral para liberar a próxima fase.';
    }

    // Renderiza Conquistas (Badges)
    if (summary.badges.length > 0) {
      this.badgesContainer.classList.remove('hidden');
      this.badgesContainer.innerHTML = summary.badges
        .map((b) => `<span class="achievement-pill">${b}</span>`)
        .join('');
    } else {
      this.badgesContainer.classList.add('hidden');
      this.badgesContainer.innerHTML = '';
    }

    if (summary.hasNextPhase) {
      this.btnNextPhase.classList.remove('hidden');
      this.btnNextPhase.textContent = `Avançar para a Fase ${summary.fase + 1} →`;
    } else {
      this.btnNextPhase.classList.add('hidden');
    }

    this.finalScore.textContent = `${summary.score} pts`;
    this.finalMoral.textContent = `${summary.moral}%`;
    this.finalTasks.textContent = `${summary.tasksDone} / ${summary.totalTasks}`;

    this.resultHistory.innerHTML = '';
    summary.history.forEach((item) => {
      const li = document.createElement('li');
      li.className = item.acertou ? 'ok' : 'fail';
      li.innerHTML = `<strong>${item.titulo}:</strong> ${item.acertou ? 'Acerto' : 'Erro'} — ${item.escolha}`;
      this.resultHistory.appendChild(li);
    });
  }
}