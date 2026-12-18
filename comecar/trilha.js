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

  function ir(e, n) {
    return novo(e.feitas.slice(), valida(n) ? n : e.aberta);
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
    ir: ir,
    serializar: serializar
  };
})();

/*
 * Ligação com a página (formato em cards: uma fase por vez + mapa no topo).
 * Roda só no navegador. `storage` pode falhar (Safari privado, cookies
 * desligados): a trilha segue funcionando na sessão, só não lembra.
 */
(function () {
  'use strict';
  if (typeof document === 'undefined') return;

  var CHAVE = 'implementacao-trilha-v3';
  var CHAVE_ANTIGA = 'trilha-implementacao-v2';
  var FINAL = 'final';
  var raiz = document.documentElement;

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
  // Saída de emergência: mostra todos os cards (função definida no <head>).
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
    var cards = [].slice.call(document.querySelectorAll('.card[data-n]'));
    var nos = [].slice.call(document.querySelectorAll('.no'));
    if (cards.length !== Trilha.TOTAL || nos.length !== Trilha.TOTAL + 1) { semJs(); return; }

    var final = document.getElementById('final');
    var fill = document.getElementById('mapa-fill');
    var contador = document.getElementById('contador');
    var wins = document.getElementById('wins');
    var toast = document.getElementById('toast');
    var titulos = cards.map(function (c) { return c.querySelector('h2').textContent; });
    var conquistas = cards.map(function (c) { return c.querySelector('.conquista span').textContent; });
    var estado = Trilha.ler(lerStorage(CHAVE), lerStorage(CHAVE_ANTIGA));
    var tempoToast;

    function completa() { return estado.feitas.length === Trilha.TOTAL; }

    // O que está na tela: uma fase (0..8) ou o cartão final.
    function vista() {
      if (estado.aberta !== null) return estado.aberta;
      var pendente = Trilha.proximaPendente(estado.feitas);
      return pendente === null ? FINAL : pendente;
    }

    function seguidas() {
      var n = 0;
      while (n < Trilha.TOTAL && estado.feitas.indexOf(n) !== -1) n++;
      return n;
    }

    function pintar() {
      var v = vista();
      var feitas = estado.feitas.length;
      cards.forEach(function (c, n) {
        c.classList.toggle('feita', estado.feitas.indexOf(n) !== -1);
        c.classList.toggle('atual', v === n);
      });
      final.hidden = v !== FINAL;
      nos.forEach(function (no, k) {
        var ehFinal = k === Trilha.TOTAL;
        var feito = ehFinal ? completa() : estado.feitas.indexOf(k) !== -1;
        var atual = ehFinal ? v === FINAL : v === k;
        no.classList.toggle('feito', feito);
        if (atual) no.setAttribute('aria-current', 'step'); else no.removeAttribute('aria-current');
        if (ehFinal) no.disabled = !completa();
        var rotulo = no.querySelector('.rotulo');
        var base = ehFinal ? 'Trilha concluída' : 'Fase ' + (k + 1) + ': ' + titulos[k];
        rotulo.textContent = base + (feito && !ehFinal ? ' (concluída)' : '');
      });
      // a linha do mapa avança até onde as fases estão feitas em sequência
      fill.style.transform = 'scaleX(' + seguidas() / Trilha.TOTAL + ')';
      contador.textContent = completa() ? 'Trilha concluída' : feitas + ' de ' + Trilha.TOTAL + ' concluídas';
      wins.innerHTML = '';
      estado.feitas.forEach(function (n) {
        var li = document.createElement('li');
        li.textContent = conquistas[n];
        wins.appendChild(li);
      });
    }

    function avisar(titulo, texto) {
      document.getElementById('toast-t').textContent = titulo;
      document.getElementById('toast-m').textContent = texto;
      toast.classList.add('mostrar');
      window.clearTimeout(tempoToast);
      tempoToast = window.setTimeout(function () { toast.classList.remove('mostrar'); }, 3200);
    }

    // Troca o card na tela, com direção do deslize, foco no título e rolagem
    // só quando o topo do card ficou fora da tela.
    function mostrar(novo) {
      var antes = vista();
      estado = novo;
      gravarStorage(Trilha.serializar(estado));
      var depois = vista();
      var paraTras = antes !== FINAL && (depois === FINAL ? false : depois < antes);
      pintar();
      var alvo = depois === FINAL ? final : cards[depois];
      alvo.style.setProperty('--dx', paraTras ? '-18px' : '18px');
      alvo.querySelector('h2').focus({ preventScroll: true });
      var mapa = document.querySelector('.mapa');
      if (mapa.getBoundingClientRect().top < 0) {
        mapa.scrollIntoView({ behavior: reduzMovimento() ? 'auto' : 'smooth', block: 'start' });
      }
    }

    function irPara(n) {
      if (n === FINAL) {
        if (completa()) mostrar({ feitas: estado.feitas.slice(), aberta: null });
        return;
      }
      mostrar(Trilha.ir(estado, n));
    }

    cards.forEach(function (c, n) {
      c.querySelector('.fase-ok').addEventListener('click', function () {
        mostrar(Trilha.marcar(estado, n));
        registrar({ event: 'trilha_fase_concluida', fase: titulos[n], numero: n + 1 });
        if (!completa()) avisar('Fase ' + (n + 1) + ' concluída', conquistas[n]);
      });
      c.querySelector('.seguir').addEventListener('click', function () {
        irPara(n + 1 < Trilha.TOTAL ? n + 1 : (completa() ? FINAL : Trilha.proximaPendente(estado.feitas)));
      });
      c.querySelector('.voltar').addEventListener('click', function () {
        if (n > 0) irPara(n - 1);
      });
      c.querySelector('.desfazer').addEventListener('click', function () {
        estado = Trilha.desmarcar(estado, n);
        gravarStorage(Trilha.serializar(estado));
        pintar();
        c.querySelector('.fase-ok').focus();
      });
    });

    nos.forEach(function (no) {
      no.addEventListener('click', function () {
        var ir = no.getAttribute('data-ir');
        irPara(ir === FINAL ? FINAL : Number(ir));
      });
    });

    document.getElementById('refazer').addEventListener('click', function () { irPara(0); });

    [].slice.call(document.querySelectorAll('.fase-link')).forEach(function (a) {
      a.addEventListener('click', function () {
        var card = a.closest('.card[data-n]');
        registrar({
          event: 'trilha_link',
          destino: a.href,
          numero: card ? Number(card.getAttribute('data-n')) + 1 : null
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
