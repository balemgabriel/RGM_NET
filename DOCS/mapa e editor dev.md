# Tarefa 02: Mapa Tematizado de POA, Rotas e Editor do Mestre

Implemente o módulo `NETNAV` focado na Região Metropolitana de Porto Alegre (centro inicial: `[-51.2177, -30.0346]`, zoom `11`).

## 1. Estilização do Mapa (MapLibre GL JS)
- Utilize um estilo vetorial base escuro (ex: OpenFreeMap `dark` ou estilo customizado) e sobrescreva as camadas via código no evento `load` do mapa:
  - Água (Rio Guaíba, Delta do Jacuí): `#04121c`
  - Fundo terrestre: `#08090d`
  - Rodovias principais (BR-116, BR-290/Freeway, Ponte do Guaíba): `#ff003c` ou `#fcee0a` com opacidade controlada
  - Ruas secundárias: `#1a2234`
  - Rótulos de bairros/cidades: Rajdhani Regular em `#00f0ff`

## 2. Camadas de Dados (Territórios e POIs)
Crie a tipagem em `src/types/map.ts` e dados iniciais de exemplo para POA (ex: Centro Histórico, 4º Distrito, Restinga, Canoas Centro):
- **Territórios (Polígonos GeoJSON):**
  - `id`, `nome` (ex: "4º Distrito — Zona Industrial"), `faccao`, `corHex`, `nivelPerigo` (1 a 5), `controlePercentual`, `descricao`, `geometry`.
  - Renderizar preenchimento translúcido (`fill-opacity: 0.25`) e borda brilhante (`line-width: 2`).
  - Ao clicar no território, abrir um **Drawer/Bottom Sheet** estilo HUD com os detalhes da facção dominante.
- **Locais de Interesse / POIs (Marcadores):**
  - `id`, `nome`, `categoria` (`fixer` | `ripperdoc` | `bar` | `gig` | `perigo` | `safehouse`), `faccaoId`, `descricao`, `coordenadas: [lng, lat]`, `visivelParaJogadores: boolean`.

## 3. Sistema de Rotas e Tempo de Viagem
- Adicione um painel "Traçar Rota" no mapa:
  - Permite escolher Origem e Destino clicando em qualquer POI do mapa, clicando livremente no mapa ou usando busca de endereço (Nominatim OSM restrito ao RS).
  - Consulta a API pública do **OSRM** (`router.project-osrm.org/route/v1/driving/...`) para desenhar a linha da rota em ciano neon (`#00f0ff`) sobre as ruas reais de POA.
  - Exibe distância (`km`), tempo estimado (`min`) e um seletor de modo de transporte (`A pé`, `Carro/Moto`, `Transporte Corp`) que ajusta o tempo exibido, além de alertar se a rota atravessa territórios com `nivelPerigo >= 4`.

## 4. Modo Editor do Mestre (Ativo apenas quando GM Mode = ON)
Quando o Modo Mestre estiver ativado no header, exibir uma barra de ferramentas flutuante no mapa:
- **Ferramenta "Novo POI":** Ativa modo de clique no mapa; ao clicar em qualquer rua/local, abre formulário rápido para definir nome, categoria, ícone, descrição e se está oculto dos jogadores. Permite editar ou deletar POIs existentes.
- **Ferramenta "Desenhar Território":** Permite clicar pontos no mapa para fechar um polígono sobre um bairro/região (com opção de editar vértices) e atribuir Nome, Facção dominante, Cor e Nível de Perigo.
- **Gerenciador de Dados (JSON):** Botões para **Exportar Mapa JSON** (baixa o arquivo atualizado com todos os polígonos e POIs para commitar no repositório) e **Importar JSON**, além de salvar automaticamente no `localStorage` durante a edição.
