# RM_NET — Convenções do Projeto

> Nome oficial do projeto: `RM_NET` (também usado como identidade `RM` no HUD).

## Projeto e Documentação
- **Nome do projeto:** `RM_NET`
- **Documentos:** todos os documentos do projeto ficam na pasta `DOCS/` (raiz do repositório).
- **Deploy:** Vercel (Next.js App Router).

## Identidade Visual (manual oficial)
Fonte e paleta seguem `DOCS/novaidentidade.zip` (`identidade.md`, `cores.md`, `componentes.md`):

- **Fonte exclusiva:** `VT323` (Google Fonts, peso único 400; arquivos locais em `public/fonts/VT323-Regular.woff2` e `VT323-LatinExt.woff2`).
- **Hierarquia:** título 48px, subtítulo 32px, texto 22px, mínimo 18px — a hierarquia vem do tamanho e da cor, sem negrito sintético.
- **Cores principais:** preto `#000000` (fundo), branco `#e8eaf0` (texto), verde `#00a650` (ok/online), vermelho `#eb0037` (marca/alerta), amarelo `#ffe600` (dinheiro/aviso), cinza `#333333` (dithering), linha `#2e2e2e`.
- **Cores secundárias (uso eventual):** azul `#2f6bff`, laranja `#ff7a00`, rosa `#ff4fa3`, roxo `#a855f7`, ciano `#01d7e6` — facções, categorias e mapa.
- **Regras:** preto puro no fundo sem tons azulados; uma cor dominante por bloco; texto sobre verde/amarelo/secundárias é preto; sobre vermelho é branco.
- **Base:** cantos retos (`border-radius: 0`), bordas de 2 ou 3px, sombra dura sem desfoque (`8px 8px 0 var(--vermelho)`), sem degradê liso e sem blur.
- **Botões:** fundo chapado (verde = executar, vermelho = cancelar, amarelo = aviso), borda branca de 3px, texto caixa alta 26px.
- **Janelas:** barra de título branca com texto preto e nome de arquivo (`canal_privado.exe [X]`), borda branca e sombra dura.
- **Dither bitmap:** pixels quadrados de 8px em matriz Bayer 4×4 saindo de um canto; nunca atrás de texto (`src/components/BitmapDither.tsx`).
- **Acessibilidade:** foco visível no teclado e animações desligadas com `prefers-reduced-motion`.
- **Ícone oficial:** `DOCS/chimarrao.gif` (cuia de chimarrão pixel-art animada), usado no header/menu (`public/icons/chimarrao.gif`), no favicon e nos ícones PNG do manifest/apple (`icon-192.png`, `icon-512.png`, `apple-touch-icon.png`).

### Tokens implementados
```css
:root {
  --preto:#000000; --branco:#e8eaf0; --verde:#00a650;
  --vermelho:#eb0037; --amarelo:#ffe600; --cinza:#333333; --linha:#2e2e2e;
  --azul:#2f6bff; --laranja:#ff7a00; --rosa:#ff4fa3; --roxo:#a855f7; --ciano:#01d7e6;
  --fonte:"VT323", monospace;
}
```
Os aliases legados (`--cp-bg`, `--cp-surface`, `--cp-red`, `--cp-cyan`, `--cp-yellow`, `--cp-text`, `--cp-dim`, `--cp-line`) continuam disponíveis em `src/app/globals.css`, mapeados para a nova paleta (`--cp-cyan` → verde `#00a650`).

> Prevalência: em caso de conflito com os documentos de tarefa existentes, as regras deste arquivo e do `novaidentidade.zip` têm prioridade.
