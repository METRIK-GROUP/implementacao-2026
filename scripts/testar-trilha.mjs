#!/usr/bin/env node
/**
 * Testes do núcleo de estado da trilha de início (comecar/trilha.js).
 *
 * Uso:  node --test scripts/testar-trilha.mjs
 *
 * Carrega o arquivo num contexto isolado, sem navegador (sem `document` ele
 * não tenta montar a página), e testa só as funções puras de estado. A página
 * em si é conferida no navegador (ver scripts/README.md).
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const codigo = readFileSync(join(ROOT, 'comecar', 'trilha.js'), 'utf8');
const contexto = vm.createContext({});
vm.runInContext(`${codigo};this.Trilha=Trilha;`, contexto);
const { ler, marcar, desmarcar, alternar, ir, serializar, proximaPendente, TOTAL } = contexto.Trilha;

// Objetos criados dentro do vm têm outro Object.prototype; deepEqual estrito
// compara protótipos, então normalizamos pelo JSON.
const puro = (v) => JSON.parse(JSON.stringify(v));

test('a trilha tem 9 fases', () => {
  assert.equal(TOTAL, 9);
});

test('começa do zero sem nada salvo', () => {
  assert.deepEqual(puro(ler(null, null)), { feitas: [], aberta: 0 });
});

test('migra trilha antiga pela metade', () => {
  assert.deepEqual(puro(ler(null, '{"i":4,"max":4}')), { feitas: [0, 1, 2, 3], aberta: 4 });
});

test('migra trilha antiga concluída', () => {
  assert.deepEqual(puro(ler(null, '{"i":9,"max":9}')), { feitas: [0, 1, 2, 3, 4, 5, 6, 7, 8], aberta: null });
});

test('formato novo tem prioridade sobre o antigo', () => {
  assert.deepEqual(puro(ler('{"v":3,"feitas":[0,2],"aberta":1}', '{"max":9}')), { feitas: [0, 2], aberta: 1 });
});

test('ler lixo e fora de faixa', () => {
  assert.deepEqual(puro(ler('{nao é json', 'tambem não')), { feitas: [], aberta: 0 });
  assert.deepEqual(puro(ler('{"v":3,"feitas":[-1,2,2,40,"x"],"aberta":99}', null)), { feitas: [2], aberta: 0 });
  assert.deepEqual(puro(ler('null', '[]')), { feitas: [], aberta: 0 });
});

test('proximaPendente procura depois da fase e volta ao começo', () => {
  assert.equal(proximaPendente([0, 1], 1), 2);
  assert.equal(proximaPendente([1, 2, 3, 4, 5, 6, 7, 8], 8), 0);
  assert.equal(proximaPendente([0, 1, 2, 3, 4, 5, 6, 7, 8], 4), null);
  assert.equal(proximaPendente([]), 0);
});

test('marcar abre a próxima pendente depois da marcada', () => {
  assert.deepEqual(puro(marcar({ feitas: [0], aberta: 1 }, 1)), { feitas: [0, 1], aberta: 2 });
  assert.deepEqual(puro(marcar({ feitas: [0, 1, 2, 3, 4, 5, 6, 7], aberta: 3 }, 8)), { feitas: [0, 1, 2, 3, 4, 5, 6, 7, 8], aberta: null });
  assert.deepEqual(puro(marcar({ feitas: [1, 2, 3, 4, 5, 6, 7, 8], aberta: 0 }, 8)), { feitas: [1, 2, 3, 4, 5, 6, 7, 8], aberta: 0 });
});

test('desmarcar reabre a fase', () => {
  assert.deepEqual(puro(desmarcar({ feitas: [0, 1, 2], aberta: 3 }, 1)), { feitas: [0, 2], aberta: 1 });
});

test('alternar abre e fecha', () => {
  assert.equal(alternar({ feitas: [], aberta: 0 }, 0).aberta, null);
  assert.equal(alternar({ feitas: [], aberta: 0 }, 5).aberta, 5);
});

test('não muta o estado recebido', () => {
  const e = Object.freeze({ feitas: Object.freeze([0]), aberta: 1 });
  assert.doesNotThrow(() => { marcar(e, 1); desmarcar(e, 0); alternar(e, 3); });
  assert.deepEqual(puro(e), { feitas: [0], aberta: 1 });
});

test('serializar e ler fecham o ciclo', () => {
  const e = { feitas: [0, 3], aberta: 4 };
  assert.deepEqual(puro(ler(serializar(e), null)), e);
  assert.deepEqual(JSON.parse(serializar(e)).v, 3);
});

// O atalho rodrigorosar.com.br/suporte dá 404 quando o GTM do site acrescenta
// ?utm_source=…&xcod=…&sck=… ao link (18/12/2026). A trilha aponta direto para
// o WhatsApp do Suporte (+55 47 98916-3007), que aceita parâmetros extras.
test('link de suporte da trilha vai direto ao WhatsApp do Suporte', () => {
  const html = readFileSync(join(ROOT, 'comecar', 'index.html'), 'utf8');
  assert.doesNotMatch(html, /rodrigorosar\.com\.br\/suporte/);
  assert.match(html, /href="https:\/\/api\.whatsapp\.com\/send\?phone=5547989163007&amp;text=[^"]+"/);
});

test('ir mostra a fase pedida sem mexer nas concluídas', () => {
  assert.deepEqual(puro(ir({ feitas: [0, 1], aberta: 2 }, 5)), { feitas: [0, 1], aberta: 5 });
  assert.deepEqual(puro(ir({ feitas: [0, 1], aberta: 2 }, 0)), { feitas: [0, 1], aberta: 0 });
});

test('ir ignora fase fora de 0..8', () => {
  assert.deepEqual(puro(ir({ feitas: [0], aberta: 1 }, 9)), { feitas: [0], aberta: 1 });
  assert.deepEqual(puro(ir({ feitas: [0], aberta: 1 }, -1)), { feitas: [0], aberta: 1 });
});
