# Tarefa 03: Ficha de Personagem Modular e Integração de Gigs

Implemente os módulos `FICHA` e `GIGS` integrados ao estado global do Agent OS.

## 1. Módulo `GIGS` (Contratos & Missões)
- Estrutura de dados (`src/types/gig.ts`): `id`, `titulo`, `fixer`, `pagamentoEddies`, `nivelAmeaca`, `status` (`disponivel` | `ativa` | `concluida` | `falha`), `briefing`, `poiDestinoId` (vinculado a um marcador no mapa).
- **Integração com Mapa:** Cada missão tem um botão **"LOCALIZAR NO NETNAV"** que muda automaticamente para a aba `NETNAV`, centraliza a câmera no POI da missão e já prepara o destino para cálculo de rota.
- **Edição no Modo Mestre:** Permite criar, editar ou alterar o status das missões direto pela interface e exportar o `gigs.json`.

## 2. Módulo `FICHA` (Arquitetura Extensível)
Como o sistema de regras é proprietário e será refinado pelo criador, construa a ficha orientada a um schema configurável (`src/data/system-schema.ts`):
- **Seções da Ficha:**
  1. **Identidade & Recursos:** Nome, Vulgo, Role/Arquétipo, barras interativas (`+` / `-`) para HP, Estresse/Humanidade e Armadura.
  2. **Atributos & Perícias:** Lista renderizada a partir do `system-schema.ts`. Ao clicar em qualquer atributo ou perícia, abre um **Rolador de Dados HUD** na base da tela que executa a rolagem, aplica modificadores e exibe o histórico recente.
  3. **Cibernéticos & Equipamentos:** Slots equipáveis organizados por região do corpo (Neural, Óptico, Braços, Torso, Pernas) + lista de inventário com peso/slots e munição.
- **Persistência:** Salva múltiplas fichas por código de acesso/slot local e permite exportar/importar a ficha em `.json`.
