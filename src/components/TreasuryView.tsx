import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Circle,
  Download,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { CashTransaction, Student, UserRole } from '../types/classroom';
import { getTodayIso } from '../data/seedData';
import { downloadCsv, formatIndonesianDate, formatRupiah } from '../utils/formatters';
import { canManageTreasury } from '../utils/permissions';

interface TreasuryViewProps {
  transactions: CashTransaction[];
  students: Student[];
  weeklyDuesPaidIds: string[];
  weeklyFeeAmount: number;
  classNameLabel: string;
  currentRole: UserRole;
  onAddTransaction: (tx: Omit<CashTransaction, 'id'>) => void;
  onDeleteTransaction: (id: string) => void;
  onToggleWeeklyDue: (studentId: string) => void;
}

export function TreasuryView({
  transactions,
  students,
  weeklyDuesPaidIds,
  weeklyFeeAmount,
  classNameLabel,
  currentRole,
  onAddTransaction,
  onDeleteTransaction,
  onToggleWeeklyDue,
}: TreasuryViewProps) {
  const canEdit = canManageTreasury(currentRole);
  const [subTab, setSubTab] = useState<'mutasi' | 'iuran'>('mutasi');
  const [typeFilter, setTypeFilter] = useState<'Semua' | 'Masuk' | 'Keluar'>('Semua');
  const [modalOpen, setModalOpen] = useState(false);

  const [txType, setTxType] = useState<'Masuk' | 'Keluar'>('Masuk');
  const [txDate, setTxDate] = useState(getTodayIso());
  const [txCategory, setTxCategory] = useState('Iuran Mingguan');
  const [txDescription, setTxDescription] = useState('');
  const [txAmount, setTxAmount] = useState('');

  const activeStudents = useMemo(
    () => students.filter((s) => s.status === 'Aktif'),
    [students]
  );

  const summary = useMemo(() => {
    let totalIn = 0;
    let totalOut = 0;
    transactions.forEach((tx) => {
      if (tx.type === 'Masuk') totalIn += tx.amount;
      else totalOut += tx.amount;
    });
    return {
      totalIn,
      totalOut,
      balance: totalIn - totalOut,
    };
  }, [transactions]);

  const filteredTransactions = useMemo(() => {
    const sorted = [...transactions].sort((a, b) => b.date.localeCompare(a.date));
    if (typeFilter === 'Semua') return sorted;
    return sorted.filter((tx) => tx.type === typeFilter);
  }, [transactions, typeFilter]);

  const handleSubmitTx = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(txAmount);
    if (!txDescription.trim() || !numericAmount || numericAmount <= 0) return;
    onAddTransaction({
      date: txDate,
      type: txType,
      category: txCategory.trim() || 'Lainnya',
      description: txDescription.trim(),
      amount: numericAmount,
    });
    setTxDescription('');
    setTxAmount('');
    setModalOpen(false);
  };

  const handleExportCsv = () => {
    const rows: string[][] = [
      ['Tanggal', 'Tipe', 'Kategori', 'Keterangan', 'Nominal (IDR)'],
      ...filteredTransactions.map((tx) => [
        tx.date,
        tx.type,
        tx.category,
        tx.description,
        String(tx.amount),
      ]),
    ];
    downloadCsv(`kas-kelas-${classNameLabel.replace(/\s+/g, '-').toLowerCase()}.csv`, rows);
  };

  return (
    <div className="space-y-6">
      {/* Financial Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Saldo Kas Saat Ini
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
            {formatRupiah(summary.balance)}
          </div>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Total Pemasukan
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
            +{formatRupiah(summary.totalIn)}
          </div>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Total Pengeluaran
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold text-red-700 dark:text-red-400 tabular-nums">
            -{formatRupiah(summary.totalOut)}
          </div>
        </div>
      </section>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80 self-start">
          <button
            type="button"
            onClick={() => setSubTab('mutasi')}
            className={`px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'mutasi'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            Mutasi Keuangan
          </button>
          <button
            type="button"
            onClick={() => setSubTab('iuran')}
            className={`px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'iuran'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            Checklist Iuran Minggu Ini ({weeklyDuesPaidIds.length}/{activeStudents.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>Ekspor CSV</span>
          </button>
          {canEdit && (
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>Catat Transaksi</span>
            </button>
          )}
        </div>
      </div>

      {!canEdit && (
        <div className="px-4 py-3 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
          Mode Transparansi Kas · Anda hanya dapat melihat saldo, riwayat mutasi, dan status iuran. Hanya Admin Sistem, Bendahara 1 & 2, atau Ketua Kelas yang dapat mencatat transaksi atau mengubah status iuran.
        </div>
      )}

      {/* Sub-view 1: Transactions Ledger */}
      {subTab === 'mutasi' && (
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
            <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
              Riwayat Transaksi Kas
            </span>
            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
              {(['Semua', 'Masuk', 'Keluar'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTypeFilter(t)}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    typeFilter === t
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4">Tanggal</th>
                  <th className="py-3 px-4">Jenis</th>
                  <th className="py-3 px-4">Kategori</th>
                  <th className="py-3 px-4">Keterangan</th>
                  <th className="py-3 px-4 text-right">Nominal</th>
                  {canEdit && <th className="py-3 px-4 text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                {filteredTransactions.length === 0 ? (
                  <tr>
                    <td
                      colSpan={canEdit ? 6 : 5}
                      className="py-10 px-4 text-center text-slate-500 dark:text-slate-400"
                    >
                      Belum ada catatan transaksi kas.
                    </td>
                  </tr>
                ) : (
                  filteredTransactions.map((tx) => {
                    const isIncome = tx.type === 'Masuk';
                    return (
                      <tr
                        key={tx.id}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3 px-4 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400 whitespace-nowrap">
                          {formatIndonesianDate(tx.date)}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-flex items-center gap-1 text-xs font-medium ${
                              isIncome
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-red-700 dark:text-red-400'
                            }`}
                          >
                            {isIncome ? (
                              <ArrowDownLeft className="w-3.5 h-3.5" />
                            ) : (
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            )}
                            {tx.type}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300">
                          {tx.category}
                        </td>
                        <td className="py-3 px-4 text-slate-800 dark:text-slate-200">
                          <div>{tx.description}</div>
                          {tx.recordedBy && (
                            <div className="text-xs text-slate-400">
                              Dicatat oleh {tx.recordedBy}
                            </div>
                          )}
                        </td>
                        <td
                          className={`py-3 px-4 text-right font-mono text-xs sm:text-sm font-medium tabular-nums whitespace-nowrap ${
                            isIncome
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-red-700 dark:text-red-400'
                          }`}
                        >
                          {isIncome ? '+' : '-'}
                          {formatRupiah(tx.amount)}
                        </td>
                        {canEdit && (
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => onDeleteTransaction(tx.id)}
                              className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-slate-100 dark:hover:text-red-400 dark:hover:bg-slate-800"
                              aria-label={`Hapus transaksi ${tx.description}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Sub-view 2: Weekly Dues Checklist */}
      {subTab === 'iuran' && (
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Checklist Iuran Mingguan ({formatRupiah(weeklyFeeAmount)} / siswa)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {canEdit
                  ? 'Klik kartu siswa untuk menandai pembayaran kas minggu ini secara langsung.'
                  : 'Daftar status pembayaran iuran mingguan seluruh siswa.'}
              </p>
            </div>
            <div className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
              Terkumpul: {formatRupiah(weeklyDuesPaidIds.length * weeklyFeeAmount)}
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {activeStudents.map((student) => {
              const paid = weeklyDuesPaidIds.includes(student.id);
              const content = (
                <>
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate">{student.name}</div>
                    <div className="text-xs font-mono tabular-nums opacity-75">
                      Absen {String(student.noAbsen).padStart(2, '0')} · {student.role}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs font-medium shrink-0">
                    {paid ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        <span>Lunas</span>
                      </>
                    ) : (
                      <>
                        <Circle className="w-4 h-4 text-slate-400" />
                        <span>Belum</span>
                      </>
                    )}
                  </div>
                </>
              );

              return canEdit ? (
                <button
                  key={student.id}
                  type="button"
                  onClick={() => onToggleWeeklyDue(student.id)}
                  className={`flex items-center justify-between gap-3 px-4 py-3 rounded-lg border text-left transition-colors ${
                    paid
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-200'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  {content}
                </button>
              ) : (
                <div
                  key={student.id}
                  className={`flex items-center justify-between gap-3 px-4 py-3 rounded-lg border text-left ${
                    paid
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-200'
                      : 'bg-white border-slate-200 text-slate-700 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-300'
                  }`}
                >
                  {content}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Add Transaction Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                Catat Transaksi Kas
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitTx} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Jenis Transaksi
                  </label>
                  <select
                    value={txType}
                    onChange={(e) => setTxType(e.target.value as 'Masuk' | 'Keluar')}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  >
                    <option value="Masuk">Pemasukan</option>
                    <option value="Keluar">Pengeluaran</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Tanggal
                  </label>
                  <input
                    type="date"
                    required
                    value={txDate}
                    onChange={(e) => setTxDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Kategori
                  </label>
                  <input
                    type="text"
                    required
                    value={txCategory}
                    onChange={(e) => setTxCategory(e.target.value)}
                    placeholder="cth: Perlengkapan"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Nominal (Rp)
                  </label>
                  <input
                    type="number"
                    required
                    min={500}
                    step={500}
                    value={txAmount}
                    onChange={(e) => setTxAmount(e.target.value)}
                    placeholder="25000"
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Keterangan
                </label>
                <input
                  type="text"
                  required
                  value={txDescription}
                  onChange={(e) => setTxDescription(e.target.value)}
                  placeholder="cth: Beli spidol papan tulis 2 pak"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white"
                >
                  Simpan Transaksi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
