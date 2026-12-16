'use strict';

const assert = require('assert');
const calc = require('../assets/js/calculadoras.js');

let passed = 0;
function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log(`PASS: ${name}`);
  } catch (err) {
    console.error(`FAIL: ${name}`);
    console.error(err);
    process.exitCode = 1;
  }
}

// 1. Parser de números brasileiros e decimais
test('parseNumeroBR aceita formatos monetários brasileiros com milhar e vírgula', () => {
  assert.strictEqual(calc.parseNumeroBR('3.200,00', { mode: 'currency' }), 3200);
  assert.strictEqual(calc.parseNumeroBR('R$ 3.200,50', { mode: 'currency' }), 3200.5);
  assert.strictEqual(calc.parseNumeroBR('1.234.567,89', { mode: 'currency' }), 1234567.89);
  assert.strictEqual(calc.parseNumeroBR('3.200', { mode: 'currency' }), 3200);
  assert.strictEqual(calc.parseNumeroBR('3200.50', { mode: 'currency' }), 3200.5);
  assert.strictEqual(calc.parseNumeroBR(' 1500,25 ', { mode: 'currency' }), 1500.25);
});

test('parseNumeroBR aceita percentuais e rejeita entradas inválidas', () => {
  assert.strictEqual(calc.parseNumeroBR('45%', { mode: 'percent' }), 45);
  assert.strictEqual(calc.parseNumeroBR('45,5', { mode: 'percent' }), 45.5);
  assert.strictEqual(calc.parseNumeroBR('12.25', { mode: 'percent' }), 12.25);
  assert.strictEqual(calc.parseNumeroBR('', { mode: 'currency' }), null);
  assert.strictEqual(calc.parseNumeroBR('abc', { mode: 'currency' }), null);
  assert.strictEqual(calc.parseNumeroBR('1.2,50', { mode: 'currency' }), null);
  assert.strictEqual(calc.parseNumeroBR('1.2.3', { mode: 'currency' }), null);
  assert.strictEqual(calc.parseNumeroBR('12,5', { mode: 'integer' }), null);
  assert.strictEqual(calc.parseNumeroBR('12', { mode: 'integer' }), 12);
});

// 2. Calculadora de Desconto à Vista
test('calcularDescontoAVista calcula corretamente com formato BR', () => {
  const r = calc.calcularDescontoAVista({ valorOriginal: 'R$ 3.200,00', percentualDesconto: '45%' });
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.valorOriginal, 3200);
  assert.strictEqual(r.valorDesconto, 1440);
  assert.strictEqual(r.valorFinal, 1760);
});

test('calcularDescontoAVista lida com centavos e percentuais decimais', () => {
  const r = calc.calcularDescontoAVista({ valorOriginal: '1.250,80', percentualDesconto: '33,5' });
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.valorDesconto, 419.02);
  assert.strictEqual(r.valorFinal, 831.78);
});

test('calcularDescontoAVista valida bordas 0% e 100% e bloqueia inválidos', () => {
  const zero = calc.calcularDescontoAVista({ valorOriginal: '500', percentualDesconto: '0' });
  assert.strictEqual(zero.ok, true);
  assert.strictEqual(zero.valorFinal, 500);

  const cem = calc.calcularDescontoAVista({ valorOriginal: '500', percentualDesconto: '100' });
  assert.strictEqual(cem.ok, true);
  assert.strictEqual(cem.valorFinal, 0);

  assert.strictEqual(calc.calcularDescontoAVista({ valorOriginal: '-100', percentualDesconto: '20' }).ok, false);
  assert.strictEqual(calc.calcularDescontoAVista({ valorOriginal: '0', percentualDesconto: '20' }).ok, false);
  assert.strictEqual(calc.calcularDescontoAVista({ valorOriginal: '500', percentualDesconto: '105' }).ok, false);
  assert.strictEqual(calc.calcularDescontoAVista({ valorOriginal: '500', percentualDesconto: '-5' }).ok, false);
  assert.strictEqual(calc.calcularDescontoAVista({ valorOriginal: 'abc', percentualDesconto: '10' }).ok, false);
});

// 3. Comparador À Vista vs. Parcelado
test('compararAVistaVsParcelado reproduz exemplo hipotético do artigo', () => {
  const r = calc.compararAVistaVsParcelado({
    valorAVista: '1.100,00',
    valorEntrada: '0,00',
    numeroParcelas: '12',
    valorParcela: '145,00'
  });
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.totalParcelado, 1740);
  assert.strictEqual(r.diferencaReais, 640);
  assert.strictEqual(r.diferencaPercentual, 58.18);
  assert.strictEqual(r.cenario, 'parcelado_mais_caro');
});

test('compararAVistaVsParcelado considera entrada e valida parcelas inteiras', () => {
  const r = calc.compararAVistaVsParcelado({
    valorAVista: '1.100,00',
    valorEntrada: '200,00',
    numeroParcelas: '6',
    valorParcela: '180,00'
  });
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.totalParcelado, 1280);
  assert.strictEqual(r.diferencaReais, 180);
  assert.strictEqual(r.diferencaPercentual, 16.36);

  assert.strictEqual(calc.compararAVistaVsParcelado({
    valorAVista: '1000',
    valorEntrada: '0',
    numeroParcelas: '0',
    valorParcela: '100'
  }).ok, false);

  assert.strictEqual(calc.compararAVistaVsParcelado({
    valorAVista: '1000',
    valorEntrada: '0',
    numeroParcelas: '3,5',
    valorParcela: '100'
  }).ok, false);
});

// 4. Calculadora de Margem Mensal
test('calcularMargemMensal calcula saldo livre, folga e teto ilustrativo', () => {
  const r = calc.calcularMargemMensal({
    rendaLiquida: '2.800,00',
    despesasEssenciais: '2.150,00',
    reservaPercentual: '30'
  });
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.deficit, false);
  assert.strictEqual(r.saldoAposEssenciais, 650);
  assert.strictEqual(r.reservaSugerida, 195);
  assert.strictEqual(r.margemAcordo, 455);
});

test('calcularMargemMensal alerta defensivamente em cenário de déficit', () => {
  const r = calc.calcularMargemMensal({
    rendaLiquida: '2.000,00',
    despesasEssenciais: '2.200,00',
    reservaPercentual: '20'
  });
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.deficit, true);
  assert.strictEqual(r.margemAcordo, 0);
  assert.ok(r.resumo.includes('14.181/2021'));
});

test('formatarMoedaBR formata no padrão brasileiro', () => {
  assert.strictEqual(calc.formatarMoedaBR(1760), 'R$ 1.760,00');
  assert.strictEqual(calc.formatarMoedaBR(831.78), 'R$ 831,78');
});

console.log(`\nResumo calculadoras: ${passed} testes executados.`);
if (process.exitCode && process.exitCode !== 0) {
  process.exit(process.exitCode);
}
