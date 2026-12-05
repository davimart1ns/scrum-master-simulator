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

    this.heroStage = document.getElementById('hero-stage');
    this.heroAvatarBox = document.getElementById('hero-avatar-box');
    this.heroMoodPill = document.getElementById('hero-mood-pill');
    this.heroTitle = document.getElementById('hero-title');
    this.heroMonologue = document.getElementById('hero-monologue');

    this.kanbanTodo = document.getElementById('kanban-todo');
    this.kanbanDoing = document.getElementById('kanban-doing');
    this.kanbanDone = document.getElementById('kanban-done');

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
    this.resultBurndownChart = document.getElementById('result-burndown-chart');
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
    if (!this.eventCard) return;
    this.eventCard.classList.remove('shake');
    void this.eventCard.offsetWidth;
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

    this.btnPowerShield.disabled = model.shieldUsed;
    this.btnPowerShield.textContent = model.shieldUsed ? '🛡️ Escudo (Usado)' : '🛡️ Escudo Ágil';
    this.btnPowerShield.classList.toggle('active-shield', model.shieldArmed);
    this.shieldActiveTag.classList.toggle('hidden', !model.shieldArmed);

    this.btnPowerCoffee.disabled = model.coffeeUsed || model.moral >= 100;
    this.btnPowerCoffee.textContent = model.coffeeUsed ? '☕ Café (Usado)' : '☕ Café & Alinhamento';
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

  renderHeroCharacter(model, customQuote = null) {
    if (!this.heroStage) return;

    this.heroStage.classList.remove('state-confident', 'state-alert', 'state-danger');
    this.heroMoodPill.classList.remove('ok', 'warn', 'danger');

    let mood = 'confident';
    let pillText = '🔥 No Controle';
    let titleText = 'Liderança Servidora em Ação';
    let defaultQuote = 'Time alinhado e focado na Sprint Goal. Vamos manter o ritmo sustentável!';
    let auraColor = '#10b981';
    let mouthPath = 'M 38 62 Q 50 72 62 62';
    let browLeft = 'M 33 42 Q 39 39 44 42';
    let browRight = 'M 56 42 Q 61 39 67 42';
    let sweatDrop = '';

    if (model.moral === 0) {
      mood = 'danger';
      pillText = '💥 Burnout';
      titleText = 'Colapso da Equipe';
      defaultQuote = 'A sobrecarga destruiu a moral do time. A Sprint precisou ser interrompida.';
      auraColor = '#ef4444';
      mouthPath = 'M 40 68 Q 50 58 60 68';
      browLeft = 'M 33 39 L 44 44';
      browRight = 'M 67 39 L 56 44';
      sweatDrop = '<path d="M 74 36 Q 78 44 74 48 Q 70 44 74 36 Z" fill="#38bdf8" />';
    } else if (model.moral < 45) {
      mood = 'danger';
      pillText = '😰 Sob Pressão';
      titleText = 'Alerta Crítico de Moral';
      defaultQuote = 'O time está exausto! Precisamos blindar o escopo ou usar o Café & Alinhamento.';
      auraColor = '#ef4444';
      mouthPath = 'M 39 66 Q 50 60 61 66';
      browLeft = 'M 33 40 L 44 44';
      browRight = 'M 67 40 L 56 44';
      sweatDrop = '<path d="M 74 34 Q 78 42 74 46 Q 70 42 74 34 Z" fill="#38bdf8" />';
    } else if (model.moral < 75) {
      mood = 'alert';
      pillText = '⚠️ Atenção';
      titleText = 'Facilitando Impedimentos';
      defaultQuote = 'Alguns desvios aconteceram, mas ainda podemos recuperar o ritmo da Sprint.';
      auraColor = '#f59e0b';
      mouthPath = 'M 40 64 L 60 64';
    }

    this.heroStage.classList.add(`state-${mood}`);
    this.heroMoodPill.classList.add(
      mood === 'confident' ? 'ok' : mood === 'alert' ? 'warn' : 'danger'
    );
    this.heroMoodPill.textContent = pillText;
    this.heroTitle.textContent = titleText;
    this.heroMonologue.textContent = `"${customQuote || defaultQuote}"`;

    this.heroAvatarBox.innerHTML = `
      <svg viewBox="0 0 100 100" width="92" height="92">
        <circle cx="50" cy="52" r="42" fill="${auraColor}" fill-opacity="0.14" />
        <path d="M 22 94 C 22 76, 78 76, 78 94 Z" fill="#e62e2d" />
        <path d="M 42 76 L 50 86 L 58 76 Z" fill="#f4f4f6" />
        <rect x="44" y="66" width="12" height="12" rx="4" fill="#f1c27d" />
        <rect x="30" y="28" width="40" height="44" rx="18" fill="#ffdbac" />
        <path d="M 28 42 C 28 20, 72 20, 72 42 C 68 32, 32 32, 28 42 Z" fill="#1f2937" />
        <path d="M 27 46 C 27 22, 73 22, 73 46" fill="none" stroke="#9ca3af" stroke-width="3.5" />
        <rect x="23" y="42" width="6" height="14" rx="3" fill="#e62e2d" />
        <path d="M 26 54 Q 32 64 42 64" fill="none" stroke="#9ca3af" stroke-width="2" />
        <path d="${browLeft}" stroke="#1f2937" stroke-width="2.5" stroke-linecap="round" fill="none" />
        <path d="${browRight}" stroke="#1f2937" stroke-width="2.5" stroke-linecap="round" fill="none" />
        <circle cx="39" cy="49" r="3" fill="#111827" />
        <circle cx="61" cy="49" r="3" fill="#111827" />
        <path d="${mouthPath}" stroke="#111827" stroke-width="2.8" stroke-linecap="round" fill="none" />
        ${sweatDrop}
      </svg>
    `;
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

  renderReviewBurndown(remainingHistory, totalTasks, totalDays) {
    if (!this.resultBurndownChart || !remainingHistory) return;

    const width = 620;
    const height = 145;
    const padLeft = 34;
    const padRight = 22;
    const padTop = 14;
    const padBottom = 24;
    const chartW = width - padLeft - padRight;
    const chartH = height - padTop - padBottom;

    const getX = (dayIdx) => padLeft + (dayIdx / totalDays) * chartW;
    const getY = (tasksLeft) => padTop + ((totalTasks - tasksLeft) / totalTasks) * chartH;

    let gridLines = '';
    for (let t = 0; t <= totalTasks; t++) {
      const y = getY(t);
      gridLines += `
        <line x1="${padLeft}" y1="${y}" x2="${width - padRight}" y2="${y}" stroke="#262633" stroke-width="1" />
        <text x="${padLeft - 8}" y="${y + 4}" fill="#9ca3af" font-size="11" text-anchor="end">${t}</text>
      `;
    }

    let xLabels = '';
    for (let d = 0; d <= totalDays; d++) {
      const x = getX(d);
      const label = d === 0 ? 'Início' : `Dia ${d}`;
      xLabels += `
        <text x="${x}" y="${height - 5}" fill="#9ca3af" font-size="11" text-anchor="middle">${label}</text>
      `;
    }

    const idealStart = `${getX(0)},${getY(totalTasks)}`;
    const idealEnd = `${getX(totalDays)},${getY(0)}`;

    const realCoords = remainingHistory.map((val, idx) => ({
      x: getX(idx),
      y: getY(val)
    }));
    const realPoints = realCoords.map((p) => `${p.x},${p.y}`).join(' ');

    const firstPt = realCoords[0];
    const lastPt = realCoords[realCoords.length - 1];
    const baseY = getY(0);
    const areaPoints = `${firstPt.x},${baseY} ${realPoints} ${lastPt.x},${baseY}`;

    const circles = realCoords
      .map(
        (p) =>
          `<circle cx="${p.x}" cy="${p.y}" r="4.2" fill="#e62e2d" stroke="#14141a" stroke-width="1.5" />`
      )
      .join('');

    this.resultBurndownChart.innerHTML = `
      <svg viewBox="0 0 ${width} ${height}">
        <defs>
          <linearGradient id="reviewBurndownGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#e62e2d" stop-opacity="0.28" />
            <stop offset="100%" stop-color="#e62e2d" stop-opacity="0.0" />
          </linearGradient>
        </defs>
        ${gridLines}
        ${xLabels}
        <polygon points="${areaPoints}" fill="url(#reviewBurndownGrad)" />
        <line x1="${idealStart.split(',')[0]}" y1="${idealStart.split(',')[1]}" x2="${idealEnd.split(',')[0]}" y2="${idealEnd.split(',')[1]}" stroke="#6b7280" stroke-width="2" stroke-dasharray="6,4" />
        <polyline fill="none" stroke="#e62e2d" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" points="${realPoints}" />
        ${circles}
      </svg>
    `;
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

    this.renderReviewBurndown(
      summary.remainingTasksHistory,
      summary.totalTasks,
      summary.totalDays
    );

    this.resultHistory.innerHTML = '';
    summary.history.forEach((item) => {
      const li = document.createElement('li');
      li.className = item.acertou ? 'ok' : 'fail';
      li.innerHTML = `<strong>${item.titulo}:</strong> ${item.acertou ? 'Acerto' : 'Erro'} — ${item.escolha}`;
      this.resultHistory.appendChild(li);
    });
  }
}