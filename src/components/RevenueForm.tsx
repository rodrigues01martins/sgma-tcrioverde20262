import React, { useMemo, useState } from 'react';
import { addDoc, collection } from 'firebase/firestore';
import { HandCoins, Plus } from 'lucide-react';
import { db, auth } from '../firebase';
import { Revenue } from '../types';
import { fmt } from '../lib/utils';
import { useCurrencyInput } from '../hooks/useCurrencyInput';
import {
  calcularTotalReceita,
  formatarCompetencia,
  opcoesCompetencia,
  validarReceita,
  type ErrosReceita,
} from '../lib/revenue';
import { PageHeader } from './ui/PageHeader';
import { KpiCard } from './ui/Card';
import { TextInput, Select } from './ui/FormField';
import { Button } from './ui/Button';
import { EmptyState } from './ui/EmptyState';

interface RevenueFormProps {
  revenues: Revenue[];
  showToast: (message: string) => void;
}

// "Cadastrar Receita" — registra repasses (competência + valor) na coleção
// `revenues`. Vários registros na mesma competência são permitidos. O
// Total da Receita mostrado aqui e no Painel vem da mesma função
// (calcularTotalReceita, em lib/revenue.ts).
export const RevenueForm: React.FC<RevenueFormProps> = ({ revenues, showToast }) => {
  const [referenceMonth, setReferenceMonth] = useState('');
  const [amount, setAmount] = useState<number | null>(null);
  const amountField = useCurrencyInput({ value: amount, onValueChange: setAmount });
  const [erros, setErros] = useState<ErrosReceita>({});
  const [salvando, setSalvando] = useState(false);

  const anoAtual = new Date().getFullYear();
  const opcoes = useMemo(() => opcoesCompetencia([anoAtual - 1, anoAtual, anoAtual + 1]), [anoAtual]);
  const totalReceita = calcularTotalReceita(revenues);
  const ordenadas = useMemo(
    () => [...revenues].sort((a, b) =>
      b.referenceMonth.localeCompare(a.referenceMonth) || (b.createdAt || '').localeCompare(a.createdAt || '')),
    [revenues],
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (salvando) return;
    const encontrados = validarReceita({ referenceMonth, amount });
    setErros(encontrados);
    if (Object.keys(encontrados).length > 0) {
      showToast('Corrija os campos destacados.');
      return;
    }
    const uid = auth.currentUser?.uid;
    if (!uid) {
      showToast('Sessão expirada. Entre novamente.');
      return;
    }
    setSalvando(true);
    try {
      await addDoc(collection(db, 'revenues'), {
        referenceMonth,
        amount,
        createdAt: new Date().toISOString(),
        authorUid: uid,
      });
      showToast(`Receita de ${formatarCompetencia(referenceMonth)} cadastrada.`);
      setReferenceMonth('');
      amountField.reset(null);
      setErros({});
    } catch (err) {
      console.error('Erro ao cadastrar receita:', err);
      showToast('Erro ao cadastrar receita. Verifique sua permissão e tente novamente.');
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon={<HandCoins size={28} />}
        title="Cadastrar Receita"
        description="Registre os repasses recebidos. Mais de um repasse pode ser cadastrado na mesma competência."
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <KpiCard compact label="Receitas cadastradas" value={revenues.length} />
        <KpiCard compact label="Total da Receita" value={fmt.format(totalReceita)} tone="primary" />
      </div>

      <form onSubmit={handleSubmit} noValidate className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
        <h3 className="font-bold text-slate-800 mb-4">Nova receita</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Select
            id="receita-mes"
            label="Mês do Repasse"
            variant="filled"
            required
            value={referenceMonth}
            error={erros.referenceMonth}
            onChange={(e: React.ChangeEvent<HTMLSelectElement>) => {
              setReferenceMonth(e.target.value);
              setErros(p => ({ ...p, referenceMonth: undefined }));
            }}
          >
            <option value="">Selecione…</option>
            {opcoes.map(o => <option key={o.valor} value={o.valor}>{o.label}</option>)}
          </Select>
          <TextInput
            id="receita-valor"
            label="Valor do Repasse (R$)"
            variant="filled"
            required
            className="font-bold text-[var(--native-primary)]"
            type="text" placeholder="0,00"
            error={erros.amount}
            {...amountField.fieldProps}
            onInput={() => setErros(p => ({ ...p, amount: undefined }))}
          />
        </div>
        <Button type="submit" className="mt-6" loading={salvando} disabled={salvando}>
          {!salvando && <Plus size={16} />}
          {salvando ? 'Salvando…' : 'Cadastrar receita'}
        </Button>
      </form>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        {ordenadas.length === 0 ? (
          <EmptyState
            icon={<HandCoins size={32} />}
            title="Nenhuma receita cadastrada"
            description="Os repasses cadastrados aparecerão aqui e passarão a compor o Total da Receita do Painel."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="bg-slate-50/70">
                  <th className="p-4 text-xs font-bold text-slate-500 uppercase">Mês do Repasse</th>
                  <th className="p-4 text-xs font-bold text-slate-500 uppercase text-right">Valor do Repasse</th>
                  <th className="p-4 text-xs font-bold text-slate-500 uppercase">Cadastrado em</th>
                </tr>
              </thead>
              <tbody>
                {ordenadas.map(r => (
                  <tr key={r.id} className="border-t border-slate-100">
                    <td className="p-4 font-semibold text-slate-700">{formatarCompetencia(r.referenceMonth)}</td>
                    <td className="p-4 text-right font-bold text-[var(--native-primary)]">{fmt.format(r.amount)}</td>
                    <td className="p-4 text-slate-500">
                      {r.createdAt ? new Date(r.createdAt).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
