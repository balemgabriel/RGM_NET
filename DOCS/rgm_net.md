# RGM_NET — Convenções do Projeto

> Nome oficial do projeto: `RGM_NET` (também usado como identidade `RGM` no HUD).

## Projeto e Documentação
- **Nome do projeto:** `RGM_NET`
- **Documentos:** todos os documentos do projeto ficam na pasta `DOCS/` (raiz do repositório).
- **Deploy:** Vercel (Next.js App Router).

## Tipografia (Padrão Oficial)
Fonte exclusiva: **Rajdhani**.

| Uso | Peso | CSS |
| --- | --- | --- |
| Títulos (headings, labels de seção, nomes de módulos) | **Bold** | `font-family: 'Rajdhani', sans-serif; font-weight: 700;` |
| Corpo (texto corrido, descrições, botões, valores) | **Regular** | `font-family: 'Rajdhani', sans-serif; font-weight: 400;` |

### Regras de uso
- Não usar `Chakra Petch`, `Share Tech Mono` nem outras famílias para títulos ou corpo.
- Valores numéricos (Eddies, HP, coordenadas, distância, relógio) permanecem em Rajdhani com `font-variant-numeric: tabular-nums`.
- Rótulos HUD em caixa alta com `letter-spacing: 0.08em` continuam válidos, usando Rajdhani Bold para títulos e Rajdhani Regular para demais textos.

### Assets disponíveis
- `DOCS/Rajdhani_Complete.zip` contém os arquivos Web (`woff2`, `woff`, `ttf`) de `Rajdhani-Regular` (400) e `Rajdhani-Bold` (700), além da versão variável e licença OFL.
- Alternativa online: Google Fonts `Rajdhani:wght@400;700`.

```css
@font-face {
  font-family: 'Rajdhani';
  src: url('/fonts/Rajdhani-Regular.woff2') format('woff2');
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}

@font-face {
  font-family: 'Rajdhani';
  src: url('/fonts/Rajdhani-Bold.woff2') format('woff2');
  font-weight: 700;
  font-style: normal;
  font-display: swap;
}

:root {
  --font-title: 'Rajdhani', sans-serif; /* 700 */
  --font-body: 'Rajdhani', sans-serif;  /* 400 */
}

h1, h2, h3, h4, h5, h6 { font-family: var(--font-title); font-weight: 700; }
body { font-family: var(--font-body); font-weight: 400; }
```

> Prevalência: em caso de conflito com os documentos de tarefa existentes, as regras deste arquivo têm prioridade.
