import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import axiosInstance from '@/api/axiosInstance';
import { 
  TrendingUp, 
  ClipboardList, 
  Pencil, 
  Trash2, 
  AlertTriangle, 
  X, 
  Plus, 
  Search 
} from 'lucide-react';

const Income = () => {
  const [incomes, setIncomes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [totalIncome, setTotalIncome] = useState(0);

  // Search & Filtering States
  const [search, setSearch] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Pagination States
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);

  // Refresh trigger
  const [refreshKey, setRefreshKey] = useState(0);

  // Modals States
  const [addEditModalOpen, setAddEditModalOpen] = useState(false);
  const [editingIncome, setEditingIncome] = useState(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deletingIncomeId, setDeletingIncomeId] = useState(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm();

  // Single useEffect with inline async — avoids set-state-in-effect lint rule
  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const qp = new URLSearchParams({ page, limit: 8 });
        if (searchQuery) qp.append('search', searchQuery);
        if (startDate) qp.append('startDate', startDate);
        if (endDate) qp.append('endDate', endDate);

        const [incomesRes, summaryRes] = await Promise.all([
          axiosInstance.get(`/v1/incomes?${qp.toString()}`),
          axiosInstance.get('/v1/incomes/summary'),
        ]);

        if (!cancelled) {
          setIncomes(incomesRes.data.data.incomes);
          setTotalPages(incomesRes.data.pagination.pages || 1);
          setTotalRecords(incomesRes.data.pagination.total || 0);
          setTotalIncome(summaryRes.data.data.totalIncome || 0);
        }
      } catch {
        if (!cancelled) toast.error('Failed to fetch income data');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [page, searchQuery, startDate, endDate, refreshKey]);

  const handleSearchTrigger = (e) => {
    e.preventDefault();
    setPage(1);
    setSearchQuery(search);
  };

  const handleClearFilters = () => {
    setSearch('');
    setSearchQuery('');
    setStartDate('');
    setEndDate('');
    setPage(1);
  };

  const openAddModal = () => {
    setEditingIncome(null);
    reset({
      amount: '',
      source: '',
      description: '',
      date: new Date().toISOString().substring(0, 10),
    });
    setAddEditModalOpen(true);
  };

  const openEditModal = (income) => {
    setEditingIncome(income);
    reset({
      amount: income.amount,
      source: income.source,
      description: income.description || '',
      date: new Date(income.date).toISOString().substring(0, 10),
    });
    setAddEditModalOpen(true);
  };

  const onSubmitForm = async (data) => {
    try {
      if (editingIncome) {
        await axiosInstance.put(`/v1/incomes/${editingIncome._id}`, data);
        toast.success('Income transaction updated successfully!');
      } else {
        await axiosInstance.post('/v1/incomes', data);
        toast.success('Income transaction added successfully!');
      }
      setAddEditModalOpen(false);
      setRefreshKey((k) => k + 1);
    } catch (error) {
      const msg = error.response?.data?.message || 'Operation failed. Try again.';
      toast.error(msg);
    }
  };

  const openDeleteModal = (id) => {
    setDeletingIncomeId(id);
    setDeleteModalOpen(true);
  };

  const handleDeleteIncome = async () => {
    try {
      await axiosInstance.delete(`/v1/incomes/${deletingIncomeId}`);
      toast.success('Income transaction deleted successfully!');
      setDeleteModalOpen(false);
      setRefreshKey((k) => k + 1);
    } catch {
      toast.error('Failed to delete transaction.');
    }
  };

  return (
    <div className="space-y-6">
      {/* SUMMARY STAT CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl flex items-center gap-4">
          <div className="w-12 h-12 bg-sky-500/10 text-sky-400 rounded-xl flex items-center justify-center">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <p className="text-slate-500 text-xs font-medium uppercase tracking-wider">Total Income Generated</p>
            <h3 className="text-2xl font-bold text-white mt-1">₹{totalIncome.toLocaleString()}</h3>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl flex items-center gap-4">
          <div className="w-12 h-12 bg-indigo-500/10 text-indigo-400 rounded-xl flex items-center justify-center">
            <ClipboardList className="w-5 h-5" />
          </div>
          <div>
            <p className="text-slate-500 text-xs font-medium uppercase tracking-wider">Total Transactions</p>
            <h3 className="text-2xl font-bold text-white mt-1">{totalRecords} records</h3>
          </div>
        </div>
      </div>

      {/* FILTER & TOOLBAR */}
      <div className="bg-slate-900 border border-slate-800 p-4 md:p-6 rounded-2xl space-y-4">
        <form onSubmit={handleSearchTrigger} className="flex flex-col md:flex-row gap-3">
          <div className="flex-1 relative">
            <input
              type="text"
              placeholder="Search by source or description..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-800/40 border border-slate-800 rounded-xl px-4 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500 text-sm"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="bg-slate-800/40 border border-slate-800 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
              title="Start Date"
            />
            <span className="text-slate-600 text-xs">to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="bg-slate-800/40 border border-slate-800 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
              title="End Date"
            />
          </div>

          <div className="flex gap-2 shrink-0">
            <button
              type="submit"
              className="px-4 py-2.5 bg-sky-600 hover:bg-sky-500 transition-colors rounded-xl font-semibold text-sm text-white flex items-center gap-1.5"
            >
              <Search className="w-4 h-4" /> Search
            </button>
            {(search || startDate || endDate) && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="px-3 py-2.5 bg-slate-800 hover:bg-slate-700 transition-colors rounded-xl font-semibold text-sm text-slate-300"
              >
                Reset
              </button>
            )}
            <button
              type="button"
              onClick={openAddModal}
              className="ml-auto md:ml-0 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 transition-colors rounded-xl font-semibold text-sm text-white flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Add Income
            </button>
          </div>
        </form>
      </div>

      {/* INCOMES TABLE */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-950 border-b border-slate-800 text-slate-400 text-xs font-semibold uppercase tracking-wider">
                <th className="px-6 py-4">Source</th>
                <th className="px-6 py-4">Description</th>
                <th className="px-6 py-4">Date</th>
                <th className="px-6 py-4 text-right">Amount</th>
                <th className="px-6 py-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {loading ? (
                <tr>
                  <td colSpan="5" className="px-6 py-12 text-center text-slate-500">
                    <div className="w-8 h-8 border-2 border-slate-700 border-t-sky-500 rounded-full animate-spin mx-auto mb-2"></div>
                    Loading transactions...
                  </td>
                </tr>
              ) : incomes.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-6 py-12 text-center text-slate-500">
                    No income records found. Add some to get started!
                  </td>
                </tr>
              ) : (
                incomes.map((item) => (
                  <tr key={item._id} className="hover:bg-slate-800/30 transition-colors text-sm">
                    <td className="px-6 py-4 font-semibold text-slate-200">{item.source}</td>
                    <td className="px-6 py-4 text-slate-400 max-w-xs truncate">{item.description || '—'}</td>
                    <td className="px-6 py-4 text-slate-400">
                      {new Date(item.date).toLocaleDateString(undefined, {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </td>
                    <td className="px-6 py-4 text-emerald-400 font-bold text-right">
                      +₹{item.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <div className="flex justify-center gap-2">
                        <button
                          onClick={() => openEditModal(item)}
                          className="p-1.5 hover:bg-sky-500/10 text-sky-400 rounded-lg transition-colors"
                          title="Edit"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => openDeleteModal(item._id)}
                          className="p-1.5 hover:bg-rose-500/10 text-rose-400 rounded-lg transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* PAGINATION */}
        {totalPages > 1 && (
          <div className="bg-slate-950 px-6 py-4 border-t border-slate-800 flex items-center justify-between">
            <span className="text-xs text-slate-500">
              Page {page} of {totalPages}
            </span>
            <div className="flex gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
                className="px-3 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-xs font-semibold text-slate-300 hover:text-white disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage(page + 1)}
                className="px-3 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-xs font-semibold text-slate-300 hover:text-white disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ADD / EDIT MODAL */}
      {addEditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-6">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <h3 className="text-lg font-bold">{editingIncome ? 'Edit Income Record' : 'Add Income Record'}</h3>
              <button onClick={() => setAddEditModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmitForm)} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-400">Amount (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  {...register('amount', {
                    required: 'Amount is required',
                    min: { value: 0.01, message: 'Amount must be greater than 0' },
                  })}
                  className="w-full px-4 py-2.5 bg-slate-800/40 border border-slate-800 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-sm"
                />
                {errors.amount && <p className="text-rose-500 text-xs">{errors.amount.message}</p>}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-400">Source</label>
                <input
                  type="text"
                  placeholder="Salary, Freelance, etc."
                  {...register('source', { required: 'Source is required' })}
                  className="w-full px-4 py-2.5 bg-slate-800/40 border border-slate-800 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-sm"
                />
                {errors.source && <p className="text-rose-500 text-xs">{errors.source.message}</p>}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-400">Transaction Date</label>
                <input
                  type="date"
                  {...register('date', { required: 'Date is required' })}
                  className="w-full px-4 py-2.5 bg-slate-800/40 border border-slate-800 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-sm"
                />
                {errors.date && <p className="text-rose-500 text-xs">{errors.date.message}</p>}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-400">Description (Optional)</label>
                <textarea
                  placeholder="Brief notes about the income source..."
                  rows="3"
                  {...register('description')}
                  className="w-full px-4 py-2.5 bg-slate-800/40 border border-slate-800 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-sm resize-none"
                />
              </div>

              <div className="flex gap-3 justify-end pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setAddEditModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-800 rounded-xl text-sm font-semibold text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-sky-600 hover:bg-sky-500 rounded-xl text-sm font-semibold text-white shadow-lg"
                >
                  Save Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="max-w-sm w-full bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4 text-center flex flex-col items-center">
            <AlertTriangle className="w-12 h-12 text-rose-500" />
            <h3 className="text-lg font-bold text-white">Delete Transaction?</h3>
            <p className="text-slate-400 text-sm">
              Are you sure you want to delete this income record? This action cannot be undone.
            </p>
            <div className="flex gap-3 justify-center pt-2">
              <button
                onClick={() => setDeleteModalOpen(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded-xl text-sm font-semibold text-slate-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteIncome}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-500 rounded-xl text-sm font-semibold text-white"
              >
                Delete Record
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Income;
