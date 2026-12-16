# Life Tracker

Aplicativo web pessoal (PWA) para organizar metas, hábitos, agenda, saúde, estudos e finanças, com funcionamento offline e dados armazenados apenas no dispositivo.

## Destaques

- **Offline first:** instalável como aplicativo (PWA) e utilizável sem internet, via service worker.
- **Privacidade por padrão:** sem servidor, sem contas e sem coleta de dados. Tudo fica no IndexedDB do navegador, com exportação e importação de backup em JSON.
- **Sem dependências:** HTML, CSS e JavaScript puros, sem frameworks nem etapa de build.
- **Gráficos próprios:** linhas e barras em SVG, responsivos e com tooltip.
- **Tema claro e escuro**, com interface pensada primeiro para o celular.
- **Personalizável:** nome do app e ano de foco definidos por quem usa.

## Módulos

- Painel do dia, vision board e revisão semanal
- Metas com etapas e planejamento trimestral
- Hábitos com sequências e consistência
- Agenda semanal com distribuição de tempo por área
- Saúde: alimentação, hidratação, medidas e atividade física
- Desenvolvimento profissional e trilhas de estudo
- Finanças: entradas, despesas e metas de economia
- Idiomas com repetição espaçada (cartões, tons e gramática)
- Níveis, conquistas e histórico de consistência
- Modo para dias de pouca energia
- Retrospectivas mensais e anuais

## Executar localmente

```bash
python -m http.server 5173 --bind 127.0.0.1
```

Acesse http://127.0.0.1:5173.

## Estrutura

```
index.html          ponto de entrada
css/styles.css      estilos e temas
js/store.js         persistência (IndexedDB), backup e migrações
js/ui.js            componentes: formulários, modais, datas, ícones
js/charts.js        gráficos SVG
js/logic.js         regras compartilhadas
js/pages/           uma tela por arquivo
sw.js               cache offline
```
