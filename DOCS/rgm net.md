# AGENTS.md — POA//NET (Agent OS)

## Visão Geral
Aplicação web mobile-first (PWA) que simula um terminal portátil ("Agent" / Cyberdeck) de RPG de mesa Cyberpunk ambientado na Região Metropolitana de Porto Alegre (RS, Brasil). Deploy direcionado para Vercel.

## Stack Tecnológica
- **Framework:** Next.js (App Router) + TypeScript
- **Estilização:** Tailwind CSS + CSS customizado (efeitos scanline, clip-path chanfrado, estética Cyberpunk RED / 2077)
- **Mapa:** MapLibre GL JS + estilos vetoriais escuros customizados (OpenFreeMap / Protomaps) + OSRM API para rotas
- **Desenho/Edição no Mapa:** `@mapbox/mapbox-gl-draw` (adaptado para MapLibre) ou editor customizado de GeoJSON/Markers
- **Estado & Persistência:** LocalStorage com importação/exportação de JSON (fase 1) preparado para sincronização futura via Supabase.
- **Ícones:** Lucide React

## Diretrizes Visuais (Cyberpunk RED / 2077)
- **Paleta:**
  - Fundo principal: `#08090d`
  - Superfície HUD/Cards: `#11131c` com borda `1px solid rgba(255, 0, 60, 0.35)`
  - Primária (Ação/Alerta): `#ff003c` (Vermelho Elétrico)
  - Secundária (Dados/Rotas): `#00f0ff` (Ciano Neon)
  - Destaque (Eddies/Aviso): `#fcee0a` (Amarelo Cyberpunk)
- **Tipografia:** `Rajdhani` **Bold (700) para títulos** e `Rajdhani` **Regular (400) para corpo/dados**, conforme `DOCS/rgm_net.md`.
- **Layout:** Shell responsivo simulando dispositivo portátil (largura máxima centrada no desktop, tela cheia no mobile) com header fixo de status e dock de navegação inferior.

## Regras de Código
- Separe rigorosamente os dados/schemas (`/src/types`, `/src/data`) da camada de visualização (`/src/components`, `/src/modules`).
- Todo dado editável pelo Mestre (territórios, POIs, missões) deve ser serializável em JSON limpo para permitir backup, edição manual e futura migração para banco de dados.
- Nunca deixe placeholders ou `TODO` em funções críticas de cálculo de rota ou exportação de JSON.
