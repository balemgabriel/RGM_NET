# Tarefa 01: Estrutura Base, PWA e Shell do Agent OS

Crie a base do projeto Next.js com TypeScript e Tailwind CSS seguindo as diretrizes do `AGENTS.md`.

## Requisitos Funcionais
1. **Configuração Visual & Fontes:**
   - Configure `Rajdhani` (Bold 700 para títulos, Regular 400 para corpo; arquivos locais em `DOCS/Rajdhani_Complete.zip` ou Google Fonts), conforme `DOCS/rgm_net.md`.
   - Crie classes utilitárias CSS para bordas chanfradas (`clip-path`), brilho neon sutil e overlay opcional de scanlines.
2. **Shell do Dispositivo (Agent OS):**
   - **Top Bar (Status):** Exibe relógio in-game editável, saldo em Eddies (`€$`), indicador de conexão (`NET: ONLINE // POA-METRO`) e botão discreto de toggle para **Modo Mestre (GM Mode)** protegido por PIN simples (padrão `2077`).
   - **Viewport Principal:** Área rolável que renderiza o módulo ativo sem recarregar a página.
   - **Bottom Dock (Menu Principal):** Navegação por abas com ícones e labels curtos:
     - `NETNAV` (Mapa & Rotas)
     - `GIGS` (Missões/Contratos)
     - `FICHA` (Personagem)
     - `CODEX` (Facções & Lore)
3. **PWA Básico:**
   - Inclua `manifest.json` configurado para `display: standalone` com tema `#08090d` para que os jogadores possam instalar na tela inicial do celular.

## Entregável
Aplicação rodando localmente com navegação fluida entre as 4 abas (pode usar telas placeholder estilizadas para Ficha, Gigs e Codex nesta etapa) e toggle funcional do Modo Mestre no header.
