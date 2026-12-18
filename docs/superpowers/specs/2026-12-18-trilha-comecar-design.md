# Trilha de início da Implementação (/comecar/)

Data: 18/12/2026 · Tamanho: mudança pequena (uma página nova, sem tocar no resto do site)

## Intenção

O time fez uma trilha de boas-vindas (HTML avulso, 9 fases) para quem acabou de entrar na
Implementação Projeto de Primeira. Ela funciona, mas tem visual de outro produto (escuro com
verde-água e brilho), foi feita para caber num quadro de altura fixa (corta texto no celular) e
não tem endereço oficial. O aluno chega por **link** (WhatsApp de boas-vindas, grupo, e-mail).

Sucesso: o aluno abre no celular, entende em segundos onde está e o que fazer agora, conclui as
9 fases e volta ao longo das semanas para pegar os links (Painel, Semana 0, Sprint 1, Mapa).

## Objetivos

- Marca do Instituto, igual ao site da Implementação: preto `#1E1E1E`, branco, off-white
  `#F5F4F0`, cinzas quentes; títulos Maven Pro, texto Inter, destaque pontual DM Serif; botão
  principal preto.
- Formato C (escolhido): lista vertical das 9 fases, só a atual aberta; "feito" fecha com ✓ e
  abre a próxima; qualquer fase reabre; dá para desmarcar.
- Celular primeiro, rolagem livre, sem nada cortado (375 px até desktop).
- Acessível: teclado, leitor de tela (lista ordenada, `aria-expanded`, botões nomeados),
  contraste AA, `prefers-reduced-motion`.
- Progresso salvo no navegador (localStorage), com migração do formato antigo do time
  (`trilha-implementacao-v2`, campo `max`) para não zerar quem já começou.

## Fora do escopo (non-goals)

- Login ou progresso que acompanha o aluno entre aparelhos (precisaria de backend).
- Mudar automações de WhatsApp/Clint para divulgar o link novo (fica com o time; nada dispara).
- Reescrever o conteúdo das fases. Textos do time ficam; só clareza e nomes oficiais.

## Anti-objetivos (falha mesmo que funcione)

- Verde-água, brilho, gradiente, confete exagerado, cara de joguinho.
- Faixa colorida na lateral dos cartões, "eyebrow" em caixa alta acima de tudo.
- Texto cortado ou botão fora da tela em qualquer celular.

## Abordagens consideradas

- **A. Um passo por vez (como hoje).** Foco máximo, mas o aluno não vê o todo e precisa
  clicar fase a fase para reencontrar um link.
- **B. Lista toda aberta.** Ótima de consultar, mas vira lista de tarefas sem sensação de avanço.
- **C. Lista com a fase atual aberta. ESCOLHIDA pelo Rodrigo (18/12/2026).** Mantém foco e
  avanço e serve de mapa de links para voltar depois.

## Decisões do Rodrigo

- Acesso por link (página inteira, não embutida na Hotmart).
- Formato C.

## Decisões minhas (podem ser corrigidas)

- **Endereço:** `implementacao.rodrigorosar.com.br/comecar/` (repo `METRIK-GROUP/implementacao-2026`,
  pasta `comecar/index.html`, CSS e JS dentro do arquivo, como as outras páginas do site).
- **Fundo claro** (off-white), cabeçalho com logo da Implementação em preto.
- **Indexação:** `noindex, follow` e fora do sitemap; é página de aluno, igual a `/upgrade/`.
  Ainda assim nasce no padrão AI-ready no que cabe: HTML semântico, meta/OG/canonical, CLS zero.
- **GTM** igual ao resto do site (`GTM-TMJSB79`) e eventos no `dataLayer`:
  `trilha_fase_concluida` (fase, número) e `trilha_link` (destino), para o time ver onde o
  aluno trava.
- **Fim da trilha:** cartão de conclusão sóbrio (troféu em linha, lista do que o aluno já fez,
  links rápidos: Painel e Sprint 1), em vez de explosão de confete.
- **Nomes:** "Implementação Projeto de Primeira" no cabeçalho (nome do site oficial).
- **`docs/` fora do site publicado:** hoje os specs ficam acessíveis pela web; incluo `docs` e
  `PRODUCT.md` no `exclude` do `_config.yml`.
- **PRODUCT.md** em `docs/` (contexto da skill impeccable), com o que foi combinado aqui.

## O que fica para quem constrói

Ícones (traço fino, monocromático), microinterações (abrir/fechar com altura animada via
`grid-template-rows`, easing exponencial), espaçamentos e ritmo, texto exato dos botões.

## Verificação

- Testes de navegador (Playwright) cobrindo: abrir, marcar, avançar, reabrir, desmarcar,
  persistência ao recarregar, migração do formato antigo, teclado e ausência de corte em 375 px.
- Capturas de tela em 375, 768 e 1440 px.
- Publicação só depois do OK: push em `main`, conferência por `curl` (HTTP 200 + marcador).
