# Trilha de início (/comecar/) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Publicar a trilha de boas-vindas da Implementação em `/comecar/`, na marca do Instituto, no formato "lista com a fase atual aberta".

**Architecture:** Página estática em `comecar/index.html` (HTML semântico com as 9 fases já visíveis sem JS, CSS inline). O comportamento fica em `comecar/trilha.js`: um núcleo de funções puras de estado (testado com `node --test` via `vm`, padrão de `scripts/testar-pre-checkout.mjs`) e a ligação com o DOM, que só roda quando existe `document`.

**Tech Stack:** HTML/CSS/JS puro, GitHub Pages, `node:test`, Playwright MCP para a conferência no navegador.

**Spec:** `docs/superpowers/specs/2026-12-18-trilha-comecar-design.md`

## Global Constraints

- Paleta: `--black:#1E1E1E; --graphite:#3D3D3A; --g700:#5F5E5A; --g500:#6B6864; --g300:#9F9D94; --g100:#D3D1C7; --offwhite:#F5F4F0; --white:#FFFFFF` (mesmos tokens do `index.html`). Nenhuma outra cor, nenhum gradiente, nenhum glow.
- Fontes: Maven Pro (títulos), Inter (texto), DM Serif Display (no máximo 1 destaque). Mesmo carregamento do `index.html`.
- Proibido: borda lateral colorida, eyebrow em caixa alta acima de cada bloco, travessão na copy, raio > 16px em cartão (pílula ok em botão).
- Corpo de texto ≥ 4.5:1 de contraste; alvo de toque ≥ 44px; `prefers-reduced-motion` em toda animação.
- Copy: textos do time no HTML original, com "Implementação Projeto de Primeira" no cabeçalho. PT-BR com acentuação.
- Chave nova de storage `implementacao-trilha-v3`; chave antiga `trilha-implementacao-v2` (`{ i, max }`) só é lida para migrar.
- `<meta name="robots" content="noindex, follow">`, canonical `https://implementacao.rodrigorosar.com.br/comecar/`, GTM `GTM-TMJSB79`, fora do `sitemap.xml`.
- Branch `feat/trilha-comecar`; nada vai para `main` sem OK do Rodrigo.

## Review Focus

- localStorage bloqueado (Safari privado, cookies desligados): a trilha funciona na sessão, só não lembra. Teste: Task 1 `ler` com entrada nula; Task 2 conferência com `localStorage.setItem` lançando erro.
- Storage corrompido ou com números fora de 0..8: recomeça limpo, sem quebrar. Teste: Task 1 `ler lixo e fora de faixa`.
- Aluno que concluiu a trilha antiga (`max: 9`): abre com tudo marcado e o cartão final. Teste: Task 1 `migra trilha antiga concluída`.
- JS desligado ou `trilha.js` falhando: as 9 fases e todos os links aparecem abertos. Teste: Task 2 conferência com JS desativado.
- Tela de 320px ou zoom 200%: nenhum título ou botão cortado, sem rolagem horizontal. Teste: Task 2 conferência `scrollWidth <= innerWidth` em 320px.

---

### Task 1: Núcleo de estado da trilha

**Files:**
- Create: `comecar/trilha.js` (só o objeto `Trilha` com funções puras nesta task)
- Test: `scripts/testar-trilha.mjs`

**Interfaces:**
- Produces (global `Trilha`, todas imutáveis, `Estado = { feitas: number[] /* ordenado, únicos, 0..total-1 */, aberta: number|null }`):
  - `Trilha.TOTAL = 9`
  - `Trilha.proximaPendente(feitas: number[], depoisDe?: number): number|null` — primeira pendente após `depoisDe`; se não houver, a primeira pendente desde 0; `null` se todas feitas.
  - `Trilha.ler(bruto: string|null, legadoBruto: string|null): Estado` — usa `bruto` se válido; senão migra `legadoBruto`; senão `{ feitas: [], aberta: 0 }`. Nunca lança.
  - `Trilha.marcar(e: Estado, n: number): Estado` — inclui `n`; `aberta = proximaPendente(novasFeitas, n)`.
  - `Trilha.desmarcar(e: Estado, n: number): Estado` — remove `n`; `aberta = n`.
  - `Trilha.alternar(e: Estado, n: number): Estado` — `aberta = (e.aberta === n ? null : n)`.
  - `Trilha.serializar(e: Estado): string` — `JSON.stringify({ v: 3, feitas, aberta })`.

- [ ] **Step 1: Write the failing tests** em `scripts/testar-trilha.mjs` (carregar `comecar/trilha.js` com `vm.runInContext(codigo + ';this.Trilha=Trilha;', vm.createContext({}))`):

```js
test('começa do zero sem nada salvo', () => {
  assert.deepEqual(ler(null, null), { feitas: [], aberta: 0 });
});
test('migra trilha antiga pela metade', () => {
  assert.deepEqual(ler(null, '{"i":4,"max":4}'), { feitas: [0,1,2,3], aberta: 4 });
});
test('migra trilha antiga concluída', () => {
  assert.deepEqual(ler(null, '{"i":9,"max":9}'), { feitas: [0,1,2,3,4,5,6,7,8], aberta: null });
});
test('formato novo tem prioridade sobre o antigo', () => {
  assert.deepEqual(ler('{"v":3,"feitas":[0,2],"aberta":1}', '{"max":9}'), { feitas: [0,2], aberta: 1 });
});
test('ler lixo e fora de faixa', () => {
  assert.deepEqual(ler('{nao é json', 'tambem não'), { feitas: [], aberta: 0 });
  assert.deepEqual(ler('{"v":3,"feitas":[-1,2,2,40,"x"],"aberta":99}', null), { feitas: [2], aberta: 0 });
});
test('marcar abre a próxima pendente depois da marcada', () => {
  assert.deepEqual(marcar({ feitas: [0], aberta: 1 }, 1), { feitas: [0,1], aberta: 2 });
  assert.deepEqual(marcar({ feitas: [0,1,2,3,4,5,6,7], aberta: 3 }, 8), { feitas: [0,1,2,3,4,5,6,7,8], aberta: null });
  assert.deepEqual(marcar({ feitas: [1,2,3,4,5,6,7,8], aberta: 0 }, 8), { feitas: [1,2,3,4,5,6,7,8], aberta: 0 });
});
test('desmarcar reabre a fase', () => {
  assert.deepEqual(desmarcar({ feitas: [0,1,2], aberta: 3 }, 1), { feitas: [0,2], aberta: 1 });
});
test('alternar abre e fecha', () => {
  assert.equal(alternar({ feitas: [], aberta: 0 }, 0).aberta, null);
  assert.equal(alternar({ feitas: [], aberta: 0 }, 5).aberta, 5);
});
test('não muta o estado recebido', () => {
  const e = Object.freeze({ feitas: Object.freeze([0]), aberta: 1 });
  marcar(e, 1); desmarcar(e, 0); alternar(e, 3);
});
test('serializar e ler fecham o ciclo', () => {
  const e = { feitas: [0,3], aberta: 4 };
  assert.deepEqual(ler(serializar(e), null), e);
});
```

- [ ] **Step 2: Run to verify it fails**
Run: `node --test scripts/testar-trilha.mjs`
Expected: FAIL (`ENOENT` em `comecar/trilha.js`).

- [ ] **Step 3: Implement the `Trilha` object** em `comecar/trilha.js` conforme Interfaces (IIFE que expõe `var Trilha`; validação: inteiros únicos em 0..8, ordenados; `aberta` fora de faixa vira `proximaPendente(feitas)`).

- [ ] **Step 4: Run to verify it passes**
Run: `node --test scripts/testar-trilha.mjs`
Expected: todos PASS.

- [ ] **Step 5: Commit**
```bash
git add comecar/trilha.js scripts/testar-trilha.mjs
git commit -m "feat: núcleo de estado da trilha de início (/comecar/)"
```

### Task 2: Página `/comecar/` com ligação ao DOM

**Files:**
- Create: `comecar/index.html`
- Modify: `comecar/trilha.js` (acrescentar `montar(doc, storage, dataLayer)` chamada só quando `typeof document !== 'undefined'`)

**Interfaces:**
- Consumes: `Trilha.*` da Task 1.
- Markup que o JS espera: `<ol class="fases">` com 9 `<li class="fase" data-n="0..8">`, cada um com `<h2><button class="fase-cab" aria-expanded aria-controls="fase-N-corpo">` (marcador, título, `.fase-feito` com a frase de conquista) e `<div class="fase-corpo" id="fase-N-corpo">` com texto, `a.fase-link` (abre em nova aba) e `button.fase-ok` (rótulo do time: "Entendi", "Assisti", "Baixei", "Cadastrei", "Preparado", "Conectei", "Já sei onde está", "Feito", "Comecei o Sprint 1"). Progresso: `.progresso` com `role="progressbar" aria-valuemin=0 aria-valuemax=9 aria-valuenow`. Final: `section.final[hidden]`. Região `aria-live="polite"` para anunciar "Fase N concluída".
- Sem JS: todas as fases abertas (o colapso só existe sob `html.js`).
- `dataLayer`: `{ event: 'trilha_fase_concluida', fase: <título>, numero: n+1 }` e `{ event: 'trilha_link', destino: <href>, numero: n+1 }`.

- [ ] **Step 1: Montar o HTML** com os 9 conteúdos do arquivo do time (fase 1 com os 4 blocos em lista de definição, não cartões; fase 5 e 6 com checklist), cabeçalho com `img/logo-implementacao-black.png` (width/height fixos, sem lazy), regra final "O que fazer está no Painel do Desafio. Como fazer está nas aulas.", head com GTM, noindex, canonical, OG, `theme-color #1E1E1E`.
- [ ] **Step 2: CSS** inline seguindo Global Constraints; abrir/fechar por `grid-template-rows: 0fr → 1fr` (300ms, `cubic-bezier(.25,1,.5,1)`), marcador ✓ desenhado por `stroke-dashoffset`; reduced-motion sem transição.
- [ ] **Step 3: `montar`**: lê estado (`try/catch` no storage), pinta, liga cliques; ao concluir, move o foco para o cabeçalho da fase aberta e rola até ela (`behavior` `auto` com reduced-motion); salva em `implementacao-trilha-v3`.
- [ ] **Step 4: Conferir no navegador** (servidor local `npx http-server -p 8765` na raiz, Playwright MCP):
  - 375, 768, 1440px: capturas; nada cortado.
  - 320px: `document.documentElement.scrollWidth <= innerWidth` é `true`.
  - Marcar 1→3, recarregar: fases 1-3 com ✓ e fase 4 aberta.
  - `localStorage.setItem('trilha-implementacao-v2','{"i":9,"max":9}')` com a chave nova apagada, recarregar: tudo ✓ e final visível.
  - Desmarcar a fase 2: ela reabre e o contador cai.
  - Só teclado (Tab/Enter/Espaço) conclui uma fase e o foco vai para a próxima.
  - JS desativado: 9 fases abertas com links.
  - `localStorage.setItem` sobrescrito para lançar erro: marcar funciona, sem erro no console.
- [ ] **Step 5: Rodar testes** `node --test scripts/testar-trilha.mjs` → PASS.
- [ ] **Step 6: Commit**
```bash
git add comecar/index.html comecar/trilha.js
git commit -m "feat: página da trilha de início na marca do Instituto"
```

### Task 3: Arrumação de publicação e CI

**Files:**
- Modify: `_config.yml` (acrescentar `- docs` ao `exclude`, com comentário do porquê)
- Create: `docs/PRODUCT.md` (contexto impeccable: register product, usuários, propósito, personalidade, anti-referências e princípios combinados no spec)
- Modify: `.github/workflows/build-variantes.yml` (passo `Testar a trilha de início` com `node --test scripts/testar-trilha.mjs`, antes do build)
- Modify: `scripts/README.md` (uma linha sobre `testar-trilha.mjs`)

- [ ] **Step 1: Editar os quatro arquivos.**
- [ ] **Step 2: Validar YAML** `node -e "require('fs').readFileSync('_config.yml','utf8')"` e revisão visual do diff (`git diff`).
- [ ] **Step 3: Commit**
```bash
git add _config.yml docs/PRODUCT.md .github/workflows/build-variantes.yml scripts/README.md
git commit -m "chore: tira docs do site publicado e testa a trilha no CI"
```

### Task 4: Refino e entrega

- [ ] **Step 1:** Passe de refino com `impeccable` (polish/audit) e checagem `ui-ux-pro-max` sobre `comecar/index.html`; corrigir achados P0/P1.
- [ ] **Step 2:** Capturas finais 375/768/1440 para o Rodrigo.
- [ ] **Step 3:** Push da branch e PR (CI roda os testes). **Merge em `main` só com OK do Rodrigo.**
- [ ] **Step 4:** Depois do merge: `curl -sI https://implementacao.rodrigorosar.com.br/comecar/` → 200 e `curl -s .../comecar/ | grep "Sua trilha de início"`; `curl -sI .../docs/superpowers/specs/2026-05-07-fix-depoimentos-aspect-ratio-design.md` → 404.
