// Testes das regras de Receita — executar com `npm test` (node --test).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  calcularTotalReceita,
  calcularSaldoFinanceiro,
  validarReceita,
  formatarCompetencia,
  opcoesCompetencia,
} from './revenue.ts';

const fmt = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

test('Cenário 1 — nenhuma receita: Total da Receita = 0', () => {
  assert.equal(calcularTotalReceita([]), 0);
});

test('Cenário 2 — uma receita: R$ 100.000,00', () => {
  assert.equal(calcularTotalReceita([{ amount: 100000 }]), 100000);
});

test('Cenário 3 — múltiplas receitas: R$ 175.500,50', () => {
  const total = calcularTotalReceita([{ amount: 100000 }, { amount: 50000 }, { amount: 25500.5 }]);
  assert.equal(total, 175500.5);
  assert.equal(fmt.format(total).replace(/ /g, ' '), 'R$ 175.500,50');
});

test('Cenário 4 — saldo positivo: R$ 50.000,00', () => {
  assert.equal(calcularSaldoFinanceiro(200000, 150000), 50000);
});

test('Cenário 5 — saldo zero: R$ 0,00', () => {
  const saldo = calcularSaldoFinanceiro(200000, 200000);
  assert.equal(saldo, 0);
  assert.ok(!Object.is(saldo, -0));
});

test('Cenário 6 — saldo negativo: -R$ 20.000,00 (não limitado a zero)', () => {
  const saldo = calcularSaldoFinanceiro(200000, 220000);
  assert.equal(saldo, -20000);
  assert.equal(fmt.format(saldo).replace(/ /g, ' '), '-R$ 20.000,00');
});

test('várias receitas na mesma competência somam normalmente', () => {
  assert.equal(calcularTotalReceita([
    { amount: 100000 }, { amount: 50000 },
  ]), 150000);
});

test('registros inválidos não entram no total (string, NaN, zero, negativo)', () => {
  const total = calcularTotalReceita([
    { amount: 1000 }, { amount: '500' }, { amount: Number.NaN }, { amount: 0 },
    { amount: -300 }, { amount: undefined }, { amount: Number.POSITIVE_INFINITY },
  ]);
  assert.equal(total, 1000);
});

test('precisão monetária: 0,10 + 0,20 = 0,30 exatos', () => {
  assert.equal(calcularTotalReceita([{ amount: 0.1 }, { amount: 0.2 }]), 0.3);
  assert.equal(calcularSaldoFinanceiro(0.3, 0.1), 0.2);
});

test('validação: mês e valor obrigatórios, valor > 0, centavos permitidos', () => {
  assert.deepEqual(validarReceita({ referenceMonth: '2026-12', amount: 0.01 }), {});
  assert.ok(validarReceita({ referenceMonth: '', amount: 100 }).referenceMonth);
  assert.ok(validarReceita({ referenceMonth: '2026-13', amount: 100 }).referenceMonth);
  assert.ok(validarReceita({ referenceMonth: '2026-12', amount: null }).amount);
  assert.ok(validarReceita({ referenceMonth: '2026-12', amount: 0 }).amount);
  assert.ok(validarReceita({ referenceMonth: '2026-12', amount: -5 }).amount);
  assert.ok(validarReceita({ referenceMonth: '2026-12', amount: Number.NaN }).amount);
  assert.ok(validarReceita({ referenceMonth: '2026-12', amount: '100' }).amount);
});

test('competência: formato estável AAAA-MM e exibição Mês/Ano', () => {
  assert.equal(formatarCompetencia('2026-12'), 'Dezembro/2026');
  assert.equal(formatarCompetencia('2027-01'), 'Janeiro/2027');
  const opcoes = opcoesCompetencia([2026, 2027]);
  assert.equal(opcoes.length, 24);
  assert.deepEqual(opcoes[0], { valor: '2026-01', label: 'Janeiro/2026' });
  assert.deepEqual(opcoes[23], { valor: '2027-12', label: 'Dezembro/2027' });
});
