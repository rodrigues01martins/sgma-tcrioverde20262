export interface BudgetItem {
  id: string;
  stage: string;
  group: string;
  category: string;
  desc: string;
  value: number;
}

export interface LedgerEntry {
  id: string;
  itemCode: string;
  nf: string;
  supplier: string;
  category: string;
  documentName: string;
  documentData: string;
  approvalStatus: 'Em analise' | 'Pendente' | 'Aprovado' | 'Desaprovado';
  stage: string;
  group: string;
  description: string;
  amount: number;
  date: string;
  referenceMonth: string;
  createdAt: string;
  updatedAt: string;
  authorUid: string;
  auditComment?: string;
}

// Receita (repasse) do Acompanhamento Financeiro — coleção `revenues`.
// Separada das despesas (`ledger`) e dos itens do plano (`budgetItems`):
// receita nunca é gravada como despesa negativa.
export interface Revenue {
  id: string;
  /** Competência do repasse, "AAAA-MM" (ordenável; exibida como "Dezembro/2026"). */
  referenceMonth: string;
  /** Valor em reais, número (nunca string formatada). Sempre > 0. */
  amount: number;
  createdAt: string;
  authorUid: string;
}

export interface AuditLogEntry {
  timestamp: string;
  action: string;
  itemCode: string;
  nf: string;
  amount: number;
  detail: string;
  authorUid: string;
}

export interface PartnershipSettings {
  instrumento: string;
  processoSei: string;
  administracao: string;
  osc: string;
  objeto: string;
  valorGlobal: string;
  periodoIni: string;
  periodoFim: string;
  despesasPrevisto: {
    material: string;
    servicos: string;
    diarias: string;
    vencimentos: string;
    encargos: string;
  };
}
