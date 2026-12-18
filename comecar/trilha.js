/*
 * Trilha de início da Implementação (/comecar/).
 *
 * Duas partes:
 *   1. `Trilha`: funções puras de estado, sem DOM. Testadas por
 *      scripts/testar-trilha.mjs (node --test).
 *   2. A ligação com a página, que só roda quando existe `document`.
 *
 * Estado = { feitas: número[] (ordenado, sem repetição, 0..8), aberta: número|null }
 * Nada aqui muta o estado recebido: toda função devolve um objeto novo.
 */
var Trilha = (function () {
  'use strict';

  var TOTAL = 9;

  function valida(n) {
    return typeof n === 'number' && n % 1 === 0 && n >= 0 && n < TOTAL;
  }

  function limpar(lista) {
    if (!Array.isArray(lista)) return [];
    return lista
      .filter(valida)
      .filter(function (n, k, arr) { return arr.indexOf(n) === k; })
      .sort(function (a, b) { return a - b; });
  }

  function proximaPendente(feitas, depoisDe) {
    var inicio = valida(depoisDe) ? depoisDe + 1 : 0;
    for (var k = 0; k < TOTAL; k++) {
      var n = (inicio + k) % TOTAL;
      if (feitas.indexOf(n) === -1) return n;
    }
    return null;
  }

  function novo(feitas, aberta) {
    return { feitas: feitas, aberta: aberta };
  }

  function parse(texto) {
    if (typeof texto !== 'string') return null;
    try {
      var v = JSON.parse(texto);
      return v && typeof v === 'object' && !Array.isArray(v) ? v : null;
    } catch (e) {
      return null;
    }
  }

  function doNovo(v) {
    if (!v || v.v !== 3) return null;
    var feitas = limpar(v.feitas);
    var aberta = v.aberta === null && feitas.length === TOTAL ? null
      : valida(v.aberta) ? v.aberta
      : proximaPendente(feitas);
    return novo(feitas, aberta);
  }

  // Formato do HTML avulso do time: { i: fase na tela, max: fases concluídas }.
  function doLegado(v) {
    if (!v || typeof v.max !== 'number') return null;
    var max = Math.max(0, Math.min(TOTAL, Math.floor(v.max)));
    var feitas = [];
    for (var n = 0; n < max; n++) feitas.push(n);
    return novo(feitas, proximaPendente(feitas));
  }

  function ler(bruto, legadoBruto) {
    return doNovo(parse(bruto)) || doLegado(parse(legadoBruto)) || novo([], 0);
  }

  function marcar(e, n) {
    var feitas = limpar(e.feitas.concat([n]));
    return novo(feitas, proximaPendente(feitas, n));
  }

  function desmarcar(e, n) {
    var feitas = e.feitas.filter(function (f) { return f !== n; });
    return novo(feitas, n);
  }

  function alternar(e, n) {
    return novo(e.feitas.slice(), e.aberta === n ? null : n);
  }

  function serializar(e) {
    return JSON.stringify({ v: 3, feitas: e.feitas, aberta: e.aberta });
  }

  return {
    TOTAL: TOTAL,
    proximaPendente: proximaPendente,
    ler: ler,
    marcar: marcar,
    desmarcar: desmarcar,
    alternar: alternar,
    serializar: serializar
  };
})();

/*
 * Ligação com a página. Roda só no navegador.
 * `storage` pode falhar (Safari privado, cookies desligados): a trilha segue
 * funcionando na sessão, só não lembra o progresso.
 */
(function () {
  'use strict';
  if (typeof document === 'undefined') return;

  var CHAVE = 'implementacao-trilha-v3';
  var CHAVE_ANTIGA = 'trilha-implementacao-v2';

  function lerStorage(chave) {
    try { return window.localStorage.getItem(chave); } catch (e) { return null; }
  }
  function gravarStorage(valor) {
    try { window.localStorage.setItem(CHAVE, valor); } catch (e) { /* sem storage: só não lembra */ }
  }
  function registrar(evento) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(evento);
  }
  function reduzMovimento() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  var raiz = document.documentElement;

  // Saída de emergência: reabre todas as fases (função definida no <head>).
  function semJs() {
    if (typeof window.trilhaSemJs === 'function') window.trilhaSemJs();
    else raiz.classList.remove('js');
  }

  try {
    montar();
  } catch (e) {
    semJs();
  }

  function montar() {
  var fases = [].slice.call(document.querySelectorAll('.fase'));
  if (fases.length !== Trilha.TOTAL) { semJs(); return; } // HTML inesperado: deixa tudo aberto

  var final = document.getElementById('final');
  var barra = document.getElementById('barra');
  var contador = document.getElementById('contador');
  var proxima = document.getElementById('proxima');
  var progresso = document.querySelector('.progresso');
  var aviso = document.getElementById('aviso');
  var titulos = fases.map(function (f) { return f.querySelector('.titulo').textContent; });

  var estado = Trilha.ler(lerStorage(CHAVE), lerStorage(CHAVE_ANTIGA));

  function pintar() {
    var feitas = estado.feitas.length;
    fases.forEach(function (f, n) {
      var feita = estado.feitas.indexOf(n) !== -1;
      var aberta = estado.aberta === n;
      f.classList.toggle('feita', feita);
      f.classList.toggle('aberta', aberta);
      f.querySelector('.fase-cab').setAttribute('aria-expanded', String(aberta));
      var corpo = f.querySelector('.fase-corpo');
      if (aberta) corpo.removeAttribute('inert'); else corpo.setAttribute('inert', '');
      f.querySelector('.estado').textContent = feita ? ' (concluída)' : '';
    });
    barra.style.transform = 'scaleX(' + feitas / Trilha.TOTAL + ')';
    contador.textContent = feitas + ' de ' + Trilha.TOTAL;
    progresso.setAttribute('aria-valuenow', String(feitas));
    progresso.setAttribute('aria-valuetext', feitas + ' de ' + Trilha.TOTAL + ' fases concluídas');
    var pendente = Trilha.proximaPendente(estado.feitas);
    proxima.textContent = pendente === null ? 'Trilha concluída' : 'Agora: ' + titulos[pendente];
    final.hidden = feitas < Trilha.TOTAL;
  }

  function levarAte(el, foco) {
    var comportamento = reduzMovimento() ? 'auto' : 'smooth';
    // foco já, para o teclado e o leitor de tela não caírem no topo da página
    if (foco) foco.focus({ preventScroll: true });
    // a rolagem espera a fase anterior fechar, para não mirar um ponto que ainda se move
    window.setTimeout(function () {
      // só rola se o destino (já aberto) não couber inteiro na tela
      var caixa = el.getBoundingClientRect();
      if (caixa.top < 0 || caixa.bottom > window.innerHeight) {
        el.scrollIntoView({ behavior: comportamento, block: 'start' });
      }
    }, reduzMovimento() ? 0 : 300);
  }

  function mudar(novo) {
    estado = novo;
    gravarStorage(Trilha.serializar(estado));
    pintar();
  }

  fases.forEach(function (f, n) {
    f.querySelector('.fase-cab').addEventListener('click', function () {
      mudar(Trilha.alternar(estado, n));
    });
    f.querySelector('.fase-ok').addEventListener('click', function () {
      mudar(Trilha.marcar(estado, n));
      registrar({ event: 'trilha_fase_concluida', fase: titulos[n], numero: n + 1 });
      var completa = estado.feitas.length === Trilha.TOTAL;
      aviso.textContent = 'Fase ' + (n + 1) + ' concluída.' + (completa ? ' Trilha concluída.' : '');
      if (completa) {
        levarAte(final, document.getElementById('final-titulo'));
      } else if (estado.aberta !== null) {
        var prox = fases[estado.aberta];
        levarAte(prox, prox.querySelector('.fase-cab'));
      }
    });
    f.querySelector('.desfazer').addEventListener('click', function () {
      mudar(Trilha.desmarcar(estado, n));
      aviso.textContent = 'Fase ' + (n + 1) + ' marcada como não feita.';
      f.querySelector('.fase-ok').focus();
    });
  });

  [].slice.call(document.querySelectorAll('.fase-link')).forEach(function (a) {
    a.addEventListener('click', function () {
      var fase = a.closest('.fase');
      registrar({
        event: 'trilha_link',
        destino: a.href,
        numero: fase ? Number(fase.getAttribute('data-n')) + 1 : null
      });
    });
  });

  // aplica o progresso salvo sem animar (a classe js já veio do <head>)
  raiz.classList.add('js', 'sem-anim');
  pintar();
  window.requestAnimationFrame(function () {
    window.requestAnimationFrame(function () { raiz.classList.remove('sem-anim'); });
  });
  }
})();
