# Canal, Sessões e Range Geográfico

> Documenta o sistema implementado de sessões do Canal, missões de flavor e a restrição geográfica do `NETNAV` aos 5 municípios da Região Metropolitana de Porto Alegre.

## 1. Sessão do Canal

### Papéis
- **Canal (host):** cria a sessão, recebe o código, gerencia missões e altera status.
- **Agente (jogador):** entra na sessão usando o código do Canal e recebe as missões publicadas.

### Fluxo
1. O Canal abre o painel `CANAL` no header, informa o nome do Canal e o nome do agente host e gera um código de 6 caracteres (alfabeto sem caracteres ambíguos, ex.: `ABCDEFGHJKLMNPQRSTUVWXYZ23456789`).
2. O código é copiado ou compartilhado com os jogadores.
3. Cada jogador escolhe **ENTRAR COM CÓDIGO**, informa o código e seu nome de agente.
4. O painel exibe o código da sessão, os agentes conectados e as missões pertinentes ao papel.

### Persistência e sincronização
| Dado | Onde fica | Chave |
| --- | --- | --- |
| Sessões (jogadores, missões, status) | `localStorage` | `rgm_net_canal_sessions_v1` |
| Identidade ativa da aba (código + id do jogador) | `sessionStorage` | `rgm_net_canal_active_v1` |

- A identidade por aba permite testar Canal e jogador na mesma máquina em abas diferentes.
- A sincronização entre abas usa `BroadcastChannel` (`rgm_net_canal_sync`), o evento `storage` e um evento local (`rgm_net_canal_updated`).
- O armazenamento é local ao navegador/dispositivo. Sincronização entre dispositivos exige backend futuro.

### Missões (flavor only)
Sem rolagem de dados; apenas narrativa e posicionamento.

| Tipo | Visibilidade | Coordenadas |
| --- | --- | --- |
| `mapa` | Todos os membros da sessão; aparece como marcador no `NETNAV` | Obrigatórias e validadas dentro do range |
| `para_outros` | Apenas o agente destinatário (`destinatarioId`) | Opcionais |
| `propria` | Apenas o Canal (destinatário é o próprio host) | Opcionais |

- Status possíveis: `disponivel`, `ativa`, `concluida`.
- Missões de mapa concluídas deixam de aparecer no mapa.
- O Canal pode posicionar a missão clicando no mapa (`SELECIONAR NO MAPA`) ou digitando `lng, lat`.
- Missões com coordenadas fora do range são rejeitadas com aviso.

## 2. Range Geográfico (5 cidades)

O `NETNAV` cobre exclusivamente os limites simplificados do IBGE para:
- Porto Alegre (`4314902`)
- Viamão (`4323002`)
- Canoas (`4304606`)
- Alvorada (`4300604`)
- Guaíba (`4309308`)

Arquivo de dados: `src/data/metro-range.ts`.

### Regras aplicadas
- **Máscara de mundo invertido:** `METRO_OUTSIDE_MASK` cobre o mundo com furos nos 5 polígonos; a camada `metro-outside-mask` oculta tudo fora do range.
- **Limite de câmera:** `maxBounds` usa `METRO_BOUNDS` com pequena margem.
- **Rotas:** origem e destino precisam estar dentro do range.
- **Busca:** resultados do Nominatim só aparecem se estiverem dentro do range.
- **Cliques no mapa:** posicionamento de origem/destino, territórios e missões do Canal valida o ponto e exibe `FORA DE RANGE // SINAL PERDIDO` quando necessário.
- **Missões do Canal:** coordenadas de missões do tipo `mapa` só são aceitas dentro do range.

## 3. Inicialização do mapa
- O `NETNAV` usa **MapLibre GL JS** com um **estilo vetorial próprio** (`RED_MAP_STYLE`, MapLibre Style Spec) desenhado em código em tons de vermelho — sem estilo remoto, sem filtro CSS e sem API key.
- Fonte vetorial: OpenFreeMap (`https://tiles.openfreemap.org/planet`, schema OpenMapTiles). O estilo define fundo, água, parques, construções, malha viária hierárquica com casings, rótulos de bairro/via, máscara de range, contornos das 5 cidades, territórios, rota e rascunho.
- O JSON do estilo é carregado via blob URL local, e o setup roda em `style.load` (independente de `requestAnimationFrame`/tiles), com `ResizeObserver` e `visibilitychange` mantendo o tamanho sincronizado.
- O worker ESM do MapLibre é copiado pelo `postinstall` para `public/maplibre-gl-worker.mjs`; `maxBounds` limita a câmera à Região Metropolitana.
