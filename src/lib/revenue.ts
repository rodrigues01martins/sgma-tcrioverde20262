// ============================================================
// RECEITA (repasses) — regras de domínio do Acompanhamento Financeiro
// ============================================================
// Fonte única de: validação da receita, competência (mês do repasse),
// Total da Receita e Saldo Financeiro. Funções puras, sem React/Firebase,
// testadas em revenue.test.ts. A tela de cadastro e o Painel importam
// daqui — nenhuma fórmula é repetida em componente.

/** Somente os campos que o cálculo precisa (aceita Revenue e dados crus do Firestore). */
export interface RevenueAmount {
  amount: unknown;
}

const MESES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

const REGEX_COMPETENCIA = /^(\d{4})-(0[1-9]|1[0-2])$/;

/** Valor monetário válido de receita: número finito e maior que zero. */
export function valorReceitaValido(valor: unknown): valor is number {
  return typeof valor === 'number' && Number.isFinite(valor) && valor > 0;
}

export function competenciaValida(competencia: unknown): competencia is string {
  return typeof competencia === 'string' && REGEX_COMPETENCIA.test(competencia);
}

/** "2026-12" → "Dezembro/2026". Valor inválido volta como veio. */
export function formatarCompetencia(competencia: string): string {
  const m = REGEX_COMPETENCIA.exec(competencia);
  if (!m) return competencia;
  return `${MESES[Number(m[2]) - 1]}/${m[1]}`;
}

/** Opções do campo Mês do Repasse: todos os meses de `anos`, em ordem cronológica. */
export function opcoesCompetencia(anos: number[]): { valor: string; label: string }[] {
  return anos.flatMap(ano =>
    MESES.map((_, i) => {
      const valor = `${ano}-${String(i + 1).padStart(2, '0')}`;
      return { valor, label: formatarCompetencia(valor) };
    }),
  );
}

export interface ErrosReceita {
  referenceMonth?: string;
  amount?: string;
}

/** Validação do formulário (repetida nas regras do Firestore). Vazio = válido. */
export function validarReceita({ referenceMonth, amount }: { referenceMonth: unknown; amount: unknown }): ErrosReceita {
  const erros: ErrosReceita = {};
  if (!competenciaValida(referenceMonth)) erros.referenceMonth = 'Selecione o mês do repasse.';
  if (amount === null || amount === undefined || amount === '') {
    erros.amount = 'Informe o valor do repasse.';
  } else if (!valorReceitaValido(amount)) {
    erros.amount = 'O valor do repasse deve ser maior que zero.';
  }
  return erros;
}

// Soma em centavos inteiros para não acumular erro de ponto flutuante
// (0,1 + 0,2 ≠ 0,3 em número decimal binário).
const paraCentavos = (valor: number) => Math.round(valor * 100);

/**
 * Total da Receita = Σ receita.amount — só registros com valor válido
 * (> 0, finito, numérico); string, NaN, zero ou negativo são ignorados.
 */
export function calcularTotalReceita(receitas: RevenueAmount[]): number {
  const centavos = receitas.reduce(
    (acc, r) => (valorReceitaValido(r.amount) ? acc + paraCentavos(r.amount) : acc),
    0,
  );
  return centavos / 100;
}

/**
 * Saldo Financeiro = Total da Receita − Total Executado (subtração; pode
 * ser negativo — não é limitado a zero).
 */
export function calcularSaldoFinanceiro(totalReceita: number, totalExecutado: number): number {
  return (paraCentavos(totalReceita) - paraCentavos(totalExecutado)) / 100;
}
