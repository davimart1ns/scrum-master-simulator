# Scrum Master Simulator

Jogo sério web desenvolvido para o ensino prático do framework Scrum por meio da simulação de Sprints de 5 dias úteis com tomada de decisão, gestão de moral da equipe e acompanhamento de entregas.

## Arquitetura e Engenharia de Software

- **Padrão MVC:** Separação entre regras de negócio (`js/model.js`), renderização e gráficos (`js/view.js`) e fluxo de controle (`js/controller.js`).
- **State Pattern:** Gerenciamento explícito dos estados da aplicação (`MenuState`, `SprintState` e `ResultState`).
- **Dados Desacoplados:** Cenários das 3 fases (Júnior, Pleno e Sênior) estruturados em `fase1.json`, `fase2.json` e `fase3.json`.
- **Telemetria:** Exportação automática de métricas da partida em `.CSV` (tempo por decisão, acertos, moral final e status) para validação empírica.