# RM_NET // Agent OS

Terminal portátil (PWA) de RPG de mesa Cyberpunk ambientado na Região Metropolitana de Porto Alegre.

## Stack
- Next.js 16 (App Router) + TypeScript + Tailwind CSS v4
- MapLibre GL JS com **estilo vetorial próprio em código** (MapLibre Style Spec em preto puro, cinzas/branco e vermelho `#eb0037`, sem estilo remoto e sem API key) sobre tiles vetoriais OpenFreeMap/OpenMapTiles + OSRM (rotas) + Nominatim (busca restrita ao RS)
- Pegadas de edificações (contornos das casas): `public/metro-buildings.pmtiles` (~17,6 MB, PMTiles servido localmente via protocolo PMTiles) gerado a partir do **Overture Maps 2026-12-16.0** (CDLA-Permissive 2.0), cobrindo toda a região metropolitana mesmo onde o OSM é incompleto (ex.: bairros de Viamão)
- Persistência do estado em `localStorage` com exportação/importação de JSON
- Sessões do Canal em `localStorage` + identidade por aba em `sessionStorage` + sincronização via `BroadcastChannel`
- Tipografia: **VT323** (peso único, arquivos locais em `public/fonts/`) — identidade visual definida em `DOCS/novaidentidade.zip` (terminal hacker brutalista/bitmap: preto puro, bordas brancas de 2–3px, cantos retos, sombra dura vermelha, botões chapados verde/vermelho/amarelo e dither bitmap Bayer 4×4)

## Rodar localmente
```bash
npm install
npm run dev
```
Acesse `http://localhost:3000`.

## Produção / Vercel
O projeto é detectado automaticamente pela Vercel como Next.js (`vercel.json` incluído):
```bash
npm run build
npm run start
```
- Script `postinstall` copia o worker ESM do MapLibre para `public/maplibre-gl-worker.mjs`.
- Sem variáveis de ambiente obrigatórias; mapa vetorial (OpenFreeMap/OpenMapTiles), rotas (OSRM) e busca (Nominatim) usam serviços públicos sem chave de API. As edificações vêm do PMTiles local em `public/` (o servidor precisa aceitar HTTP Range).
- O estilo é definido localmente em `src/modules/Netnav.tsx` (`RED_MAP_STYLE`) e carregado como blob URL, sem depender do estilo remoto do provedor.

## Identidade Visual
Segue o manual `DOCS/novaidentidade.zip` (`identidade.md`, `cores.md`, `componentes.md`):
- **Fonte:** `VT323` (peso único), hierarquia por tamanho e cor — título 48px, subtítulo 32px, texto 22px, mínimo 18px.
- **Cores:** preto `#000000` de fundo, branco `#e8eaf0` de texto, verde `#00a650` (ok/online/executar), vermelho `#eb0037` (marca/alerta/cancelar), amarelo `#ffe600` (dinheiro/aviso/seleção) e cinza `#333333`/linha `#2e2e2e`; secundárias (azul, laranja, rosa, roxo, ciano) apenas em facções, categorias e mapa.
- **Geometria:** cantos retos (`border-radius: 0`), bordas de 2–3px, sem blur/degradê liso, sombra dura (`8px 8px 0 var(--vermelho)`).
- **Janelas:** `HudPanel` usa barra de título branca com texto preto e nome de arquivo (`canal_sessao.exe [RM.LINK]`), borda branca e sombra dura.
- **Botões:** caixa alta 26px, borda branca 3px e fundo chapado — `.hud-btn-primary` verde (executar), `.hud-btn-danger` vermelho (cancelar/excluir), `.hud-btn` preto/amarelo no hover.
- **Dither bitmap:** componente `BitmapDither` (Bayer 4×4, pixels de 8px) usado como decoração de canto no menu principal — nunca atrás de texto.
- **Ícone:** `DOCS/chimarrao.gif` (cuia de chimarrão pixel-art animada) é o ícone oficial — usado no header, no menu principal, no favicon (`public/icons/chimarrao.gif`) e nos ícones PNG do PWA/apple gerados a partir dele (`public/icons/icon-192.png`, `icon-512.png`, `apple-touch-icon.png`).
- **Acessibilidade:** foco visível em amarelo e animações desligadas com `prefers-reduced-motion`.

## Layout
- **Menu principal** ao abrir o app (e pelo botão `☰` no canto superior esquerdo do header): `ABRIR NETNAV // MAPA`, `CRIAR PERSONAGEM` (abre o criador direto na aba `FICHA`), `CANAL // CRIAR SESSÃO` e `ENTRAR EM SESSÃO`. Mostra o agente ativo e a sessão do Canal atual.
- O mapa ocupa a tela inteira e permanece montado no fundo (estado de câmera/zoom preservado ao alternar módulos).
- Topo flutuante: menu, relógio in-game, Eddies, `CANAL` e `GM_OVERRIDE` à direita.
- Rodapé flutuante: botões `NETNAV`, `TRAMPOS`, `FICHA` e `CODEX`; os demais módulos abrem como painéis translúcidos sobre o mapa.

## Módulos
- `NETNAV`: abre com o mapa em destaque (sem painel sobreposto); botão `ROTA` (clicável com o mapa aberto) abre o painel de rotas (A pé / Carro-Moto / Transporte Corp) e busca de endereço no RS. Mapa vetorial nativo (nítido em qualquer zoom) restrito aos 5 municípios do range (POA, Viamão, Canoas, Alvorada e Guaíba), com estilo próprio em tons de vermelho: água escura, construções em vinho, malha viária hierárquica vermelha, rótulos de bairro e de vias (sem POIs/ícones do provedor), camada de territórios com a divisão de bairros de toda a região — 94 bairros oficiais de Porto Alegre (Lei 12.112/2016) + 18 de Canoas, 23 de Viamão, 11 de Alvorada e 17 de Guaíba (OSM `admin_level=10`) + Zona Rural complementar em Viamão/Guaíba, contornos simplificados ~22 m — todos divididos entre as facções, com hover que destaca apenas a borda na cor da facção dominante e exibe um card lateral com nome do bairro, cidade, ícone e nome da facção; toggle em `TERRITÓRIOS`, alerta de zonas com ameaça ≥ 4, missões do Canal marcadas no mapa, **POIs do Canal** (marcadores com ícone/símbolo colorido, nome e card com descrição e trampos vinculados), **trampos do Canal** sem POI marcados no mapa, **rotas do Canal** (polícia em azul, vigilantes em amarelo, caravanas em verde) desenhadas clique a clique com preview tracejado e rótulo clicável, e ferramenta do Mestre para desenhar territórios.
- `CANAL`: sessão narrada pelo host via código de 6 caracteres, entrada de jogadores pelo código, com abas `TRAMPOS`, `POIs`, `ROTAS` e `MISSÕES` — apenas flavor e posicionamento, sem rolagem de dados. O Canal cria trampos disponíveis (título, briefing, €$, ameaça 1–5, status e vínculo opcional a um POI ou coordenadas), cadastra POIs no mapa (nome, descrição, ícone entre 11 opções, coordenadas por clique no mapa ou texto), vincula trampos a POIs e desenha rotas de polícia, vigilantes ou caravanas com múltiplos pontos. Jogadores visualizam tudo em modo leitura e podem aceitar trampos disponíveis.
- `TRAMPOS` (antigo `GIGS`): contratos com status, ameaça, Eddies, coordenadas de destino (lng, lat) e integração "LOCALIZAR NO NETNAV", além da seção **TRAMPOS DO CANAL** quando há sessão ativa (briefing, pagamento, ameaça, status, POI vinculado, `VER NO MAPA` e `ACEITAR TRAMPO`).
- `FICHA`: ficha Cyberpunk RED (10 atributos, 66 perícias, recursos segmentados, estatísticas derivadas, rolador d10, cibernéticos com HL, inventário e lifepath) + **Criador de Personagem** com os 3 métodos oficiais — **Complete Package**, **Edgerunner** e **Streetrat**: 10 Roles com Role Ability Rank 4, Lifepath (origem cultural/idioma nativo +4 grátis + tabelas 1d10 e perguntas do papel), tabelas de STATS por papel (1d10 único no Streetrat, 10 rolagens no Edgerunner, 62 pontos livres 2–8 no Complete Package), 86 pontos de perícia no Complete Package (66 perícias; 13 básicas ≥2, máx. 6, 7 perícias x2) ou nas 20 perícias do papel no Edgerunner (2–6) ou pacote fixo do Streetrat, estatísticas derivadas (HP, Seriously Wounded, Death Save, Humanidade/EMP, Iniciativa, Movimento), **loja completa** na etapa de equipamento (catálogo por categoria com busca, preço, SP/dano/HL, carrinho, total gasto e saldo) — €$ 2.550 gerais + €$ 800 de moda/fashionware no Complete Package, ou kit fixo do papel + €$ 500 extras compráveis na loja no Streetrat/Edgerunner — cálculo de Humanity Loss/Max Humanity, penalidade de armadura e SP.
- `CODEX`: facções e lore com filtro.

## Canal & Sessões
- O host (`CANAL`) cria a sessão pelo menu principal, pelo botão `CANAL` do header ou pelo formulário do painel do Canal e recebe um código de 6 caracteres.
- Jogadores entram com o código e um nome de agente. Cada aba guarda sua própria identidade (`sessionStorage`), permitindo testar Canal e jogador em abas separadas do mesmo navegador.
- **Conteúdo da sessão** (persistido junto à sessão; sessões antigas são normalizadas com listas vazias):
  - `trampos`: título, briefing, `pagamentoEddies`, `nivelAmeaca` (1–5), status (`disponivel`, `ativa`, `concluida`, `falha`), `poiId` opcional, coordenadas opcionais e `aceitoPor`. Aceitar um trampo disponível muda o status para `ativa` e registra o agente.
  - `pois`: nome, descrição, ícone (fixer, ripperdoc, bar, safehouse, perigo, mercado, oficina, entrega, polícia, caravana, vigilante), coordenadas validadas no range e autor. Excluir um POI desvincula os trampos ligados a ele.
  - `routes`: nome, tipo (`policia`, `vigilante`, `caravana`), pontos `[lng, lat]` (mínimo 2), descrição, `ativa` e autor. O traçado acontece no `NETNAV` com banner de pontos, `DESFAZER`, `FINALIZAR` e `CANCELAR`; rotas inativas ficam esmaecidas e sem rótulo.
- Alterações de sessão, trampos, POIs, rotas e missões sincronizam entre abas via `BroadcastChannel` e evento `storage`.
- A persistência é local ao dispositivo: para sincronizar entre dispositivos diferentes será necessário um backend (ex.: Supabase).

## Range Geográfico
O NETNAV opera apenas dentro dos limites de Porto Alegre, Viamão, Canoas, Alvorada e Guaíba:
- Fora desses municípios, uma máscara escura oculta o mapa e o sinal é interrompido. O Lago Guaíba entre Porto Alegre e Guaíba faz parte do corredor visível (sem vão vazio entre as cidades).
- **Zoom progressivo:** abaixo de `11.5` aparecem apenas os contornos das 5 cidades; a partir de `11.5` surgem as divisões dos bairros, rótulos de bairro e o hover/edição GM.
- Rotas, busca de endereço, coordenadas de missões e cliques de posicionamento são validados contra os polígonos das 5 cidades.

## Modo Mestre
Botão `GM_OVERRIDE` no header → PIN padrão `2077`. Habilita edição de mapa, gigs, ficha, Eddies e exportação/importação de JSON. É independente da sessão do Canal. No `NETNAV`, clicar em um bairro fixa o card lateral; clicar em `FACÇÃO · GM` abre a lista das facções disponíveis para trocar quem domina o bairro.

## Documentação
Todos os documentos do projeto estão em `DOCS/`, com convenções em `DOCS/rgm_net.md` e detalhes de sessão/range em `DOCS/canal e range.md`.
