# Tarefa 04: Design System & HUD Refinado (Estética Cyberpunk 2077)

Refatore e eleve a camada visual do projeto (`src/styles`, componentes de shell, cards, drawers e modais) para replicar a linguagem visual do HUD de **Cyberpunk 2077** (menu de pausa, scanner Kiroshi, mapa da cidade e abas de inventário/diário).

## 1. Tokens de Cor e Hierarquia (2077)
- **Amarelo Identidade (Foco / Seleção / Active Tab):** `#fcee0a` (usar com texto `#050608` em botões primários e abas ativas).
- **Ciano Kiroshi (Dados / Telemetria / Rotas / Scans):** `#00f0ff` (com `rgba(0, 240, 255, 0.14)` para fills de foco).
- **Vermelho Arasaka / Alerta (HP crítico / Perigo / Hostil):** `#ff003c` ou `#e61938`.
- **Fundos Profundos (Sem preto chapado puro):**
  - Canvas base: `#06070b`
  - Painel: `#0d1017`
  - Painel elevado / Scanner: `#141923`
- **Bordas:** Linhas finas `1px` em `#2a3446` (repouso) e `#fcee0a` ou `#00f0ff` (selecionado/ativo).

## 2. Geometria e Cortes (Zero Cantos Arredondados)
- Proibido `border-radius` em cards, botões, abas e drawers (exceto indicadores circulares minúsculos de LED).
- Use `clip-path: polygon(...)` assimétrico:
  - **Cards/Containers:** corte chanfrado no canto superior esquerdo e inferior direito (ex: `polygon(14px 0, 100% 0, 100% calc(100% - 14px), calc(100% - 14px) 100%, 0 100%, 0 14px)`).
  - **Abas/Botões:** corte diagonal à direita (`skewX` contido em wrapper interno para não distorcer o texto, ou `clip-path` trapezoidal).
- Adicione **brackets de mira** nos 4 cantos de modais, fichas e drawers (pseudoelementos `::before`/`::after` curtos em ciano ou amarelo).

## 3. Tipografia e Micro-Telemetria
- Carregue `Rajdhani` **Bold (700) para títulos** e `Rajdhani` **Regular (400) para corpo**, conforme `DOCS/rgm_net.md` (sem Chakra Petch / Share Tech Mono).
- **Rótulos de canto (obrigatórios em painéis principais):** micro-códigos técnicos no topo/rodapé de cada bloco, ex: `SYS//POA-051`, `SEC.04`, `LAT -30.03`, `CRC: OK`.
- **Números tabulares:** `font-variant-numeric: tabular-nums` em relógio, HP, distância e `€$`.

## 4. Texturas e Micro-Interações (HUD Vivo)
- **Grid de Fundo:** malha sutil de pontos/linhas (`radial-gradient` ou `linear-gradient` 24px, opacidade baixa) + vinheta radial escura.
- **Scanlines / Noise:** camada `pointer-events: none` com `opacity: 0.04` a `0.07` (com toggle de redução de efeitos no menu).
- **Barras Segmentadas:** substitua barras lisas de HP/Humanidade/Controle de Território por barras com divisórias verticais (estilo segmentos de armadura/cibernético).
- **Estados de Hover / Ativo:**
  - Barra lateral indicadora (`3px-4px`) acendendo em `#fcee0a` ou `#00f0ff`.
  - Transição curta de `120ms-180ms` com flash de borda e efeito de decodificação de texto (scramble/glitch curto de caracteres ao trocar de aba, respeitando `prefers-reduced-motion`).

## 5. Adaptação dos Módulos Existentes
- **Top Bar (Agent OS):** visual de faixa de telemetria com divisor diagonal amarelo/vermelho, ID da sessão, `€$` em destaque, sinal da rede e botão `GM_OVERRIDE` em estilo aviso.
- **Bottom Dock:** abas com recorte angular, indicador superior de foco e ícone + código curto (`01:MAP`, `02:GIG`, `03:CHR`, `04:COD`).
- **Drawer do Mapa / POI / Território:** parece um **Scan Kiroshi** — cabeçalho com barra de ameaça segmentada, tags de facção em caixa alta e rodapé com ação primária amarela (`TRAÇAR ROTA`).
- **Ficha & Rolador:** layout em colunas densas estilo aba de Personagem/Cyberware do 2077, com slots hexagonais/angulares e log de rolagem com destaque de crítico em `#fcee0a` e falha crítica em `#ff003c`.

## Entregável
Design system centralizado em `src/styles/cp2077-hud.css` (ou equivalente Tailwind v4 `@theme`), componentes reutilizáveis (`HudPanel`, `BracketFrame`, `SegmentedBar`, `GlitchText`) e aplicação completa nos módulos sem quebrar funcionalidade existente.
