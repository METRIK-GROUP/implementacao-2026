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
