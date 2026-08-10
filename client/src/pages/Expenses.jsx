import { useState, useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import axiosInstance from '@/api/axiosInstance';
import { 
  TrendingDown, 
  ClipboardList, 
  Pencil, 
  Trash2, 
  AlertTriangle, 
  X, 
  Plus, 
  Search, 
  Box,
  Eye,
  Paperclip,
  FileText,
  Utensils, 
  ShoppingBag, 
  Plane, 
  Home, 
  Fuel, 
  HeartPulse, 
  Film, 
  GraduationCap, 
  Coins
} from 'lucide-react';

const CATEGORIES = [
  'Food', 'Shopping', 'Travel', 'Rent', 'Bills',
  'Fuel', 'Medical', 'Entertainment', 'Education', 'Investment', 'Others',
];

const CATEGORY_ICONS = {
  Food: Utensils,
  Shopping: ShoppingBag,
  Travel: Plane,
  Rent: Home,
  Bills: FileText,
  Fuel: Fuel,
  Medical: HeartPulse,
  Entertainment: Film,
  Education: GraduationCap,
  Investment: Coins,
  Others: Box,
};

const ACCEPTED_FILE_TYPES = '.jpg,.jpeg,.png,.pdf';

const Expenses = () => {
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [totalExpense, setTotalExpense] = useState(0);

  const [search, setSearch] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);

  const [refreshKey, setRefreshKey] = useState(0);

  const [addEditModalOpen, setAddEditModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deletingExpenseId, setDeletingExpenseId] = useState(null);
  const [receiptViewerUrl, setReceiptViewerUrl] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Receipt file state
  const [receiptFile, setReceiptFile] = useState(null);
  const [receiptPreview, setReceiptPreview] = useState(null);
  const [removeExistingReceipt, setRemoveExistingReceipt] = useState(false);
  const fileInputRef = useRef(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm();

  // Fetch data
  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const qp = new URLSearchParams({ page, limit: 8 });
        if (searchQuery) qp.append('search', searchQuery);
        if (categoryFilter) qp.append('category', categoryFilter);
        if (startDate) qp.append('startDate', startDate);
        if (endDate) qp.append('endDate', endDate);

        const [expensesRes, summaryRes] = await Promise.all([
          axiosInstance.get(`/v1/expenses?${qp.toString()}`),
          axiosInstance.get('/v1/expenses/summary'),
        ]);

        if (!cancelled) {
          setExpenses(expensesRes.data.data.expenses);
          setTotalPages(expensesRes.data.pagination.pages || 1);
          setTotalRecords(expensesRes.data.pagination.total || 0);
          setTotalExpense(summaryRes.data.data.totalExpense || 0);
        }
      } catch {
        if (!cancelled) toast.error('Failed to fetch expense data');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [page, searchQuery, categoryFilter, startDate, endDate, refreshKey]);

  const handleSearchTrigger = (e) => {
    e.preventDefault();
    setPage(1);
    setSearchQuery(search);
  };

  const handleClearFilters = () => {
    setSearch('');
    setSearchQuery('');
    setCategoryFilter('');
    setStartDate('');
    setEndDate('');
    setPage(1);
  };

  // Reset file-related state
  const resetFileState = () => {
    setReceiptFile(null);
    setReceiptPreview(null);
    setRemoveExistingReceipt(false);
  };

  const openAddModal = () => {
    setEditingExpense(null);
    resetFileState();
    reset({
      amount: '',
      category: '',
      paymentMethod: '',
      description: '',
      date: new Date().toISOString().substring(0, 10),
    });
    setAddEditModalOpen(true);
  };

  const openEditModal = (expense) => {
    setEditingExpense(expense);
    resetFileState();
    if (expense.receiptUrl) {
      setReceiptPreview(expense.receiptUrl);
    }
    reset({
      amount: expense.amount,
      category: expense.category,
      paymentMethod: expense.paymentMethod,
      description: expense.description || '',
      date: new Date(expense.date).toISOString().substring(0, 10),
    });
    setAddEditModalOpen(true);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Client-side validation
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];
    if (!allowedTypes.includes(file.type)) {
      toast.error('Only JPG, PNG, and PDF files are allowed.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('File too large. Maximum size is 5 MB.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setReceiptFile(file);
    setRemoveExistingReceipt(false);

    // Generate preview for images
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onloadend = () => setReceiptPreview(reader.result);
      reader.readAsDataURL(file);
    } else {
      setReceiptPreview('pdf');
    }
  };

  const handleRemoveReceipt = () => {
    setReceiptFile(null);
    setReceiptPreview(null);
    setRemoveExistingReceipt(true);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const onSubmitForm = async (data) => {
    setSubmitting(true);
    try {
      // Use FormData since we have a file
      const formData = new FormData();
      formData.append('amount', data.amount);
      formData.append('category', data.category);
      formData.append('paymentMethod', data.paymentMethod);
      formData.append('date', data.date);
      if (data.description) formData.append('description', data.description);

      if (receiptFile) {
        formData.append('receipt', receiptFile);
      }

      if (editingExpense) {
        if (removeExistingReceipt && !receiptFile) {
          formData.append('removeReceipt', 'true');
        }
        await axiosInstance.put(`/v1/expenses/${editingExpense._id}`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        toast.success('Expense updated successfully!');
      } else {
        await axiosInstance.post('/v1/expenses', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        toast.success('Expense added successfully!');
      }
      setAddEditModalOpen(false);
      resetFileState();
      setRefreshKey((k) => k + 1);
    } catch (error) {
      const msg = error.response?.data?.message || 'Operation failed. Try again.';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const openDeleteModal = (id) => {
    setDeletingExpenseId(id);
    setDeleteModalOpen(true);
  };

  const handleDeleteExpense = async () => {
    try {
      await axiosInstance.delete(`/v1/expenses/${deletingExpenseId}`);
      toast.success('Expense deleted successfully!');
      setDeleteModalOpen(false);
      setRefreshKey((k) => k + 1);
    } catch {
      toast.error('Failed to delete expense.');
    }
  };

  const isPdfUrl = (url) => url && (url.endsWith('.pdf') || url === 'pdf');

  return (
    <div className="space-y-6">
      {/* SUMMARY CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl flex items-center gap-4">
          <div className="w-12 h-12 bg-rose-500/10 text-rose-400 rounded-xl flex items-center justify-center">
            <TrendingDown className="w-5 h-5" />
          </div>
          <div>
            <p className="text-slate-500 text-xs font-medium uppercase tracking-wider">Total Expenses</p>
            <h3 className="text-2xl font-bold text-white mt-1">₹{totalExpense.toLocaleString()}</h3>
          </div>
        </div>
        <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl flex items-center gap-4">
          <div className="w-12 h-12 bg-amber-500/10 text-amber-400 rounded-xl flex items-center justify-center">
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
        <form onSubmit={handleSearchTrigger} className="flex flex-col lg:flex-row gap-3">
          <div className="flex-1 relative">
            <input
              type="text"
              placeholder="Search by description or payment method..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-800/40 border border-slate-800 rounded-xl px-4 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500 text-sm"
            />
            {search && (
              <button type="button" onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => { setCategoryFilter(e.target.value); setPage(1); }}
            className="bg-slate-800/40 border border-slate-800 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 appearance-none cursor-pointer"
          >
            <option value="">All Categories</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>

          <div className="flex items-center gap-2">
            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="bg-slate-800/40 border border-slate-800 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:ring-2 focus:ring-sky-500" />
            <span className="text-slate-600 text-xs">to</span>
            <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="bg-slate-800/40 border border-slate-800 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:ring-2 focus:ring-sky-500" />
          </div>

          <div className="flex gap-2 shrink-0">
            <button type="submit" className="px-4 py-2.5 bg-sky-600 hover:bg-sky-500 transition-colors rounded-xl font-semibold text-sm text-white flex items-center gap-1.5">
              <Search className="w-4 h-4" /> Search
            </button>
            {(search || categoryFilter || startDate || endDate) && (
              <button type="button" onClick={handleClearFilters} className="px-3 py-2.5 bg-slate-800 hover:bg-slate-700 transition-colors rounded-xl font-semibold text-sm text-slate-300">Reset</button>
            )}
            <button type="button" onClick={openAddModal} className="ml-auto lg:ml-0 px-4 py-2.5 bg-rose-600 hover:bg-rose-500 transition-colors rounded-xl font-semibold text-sm text-white flex items-center gap-1.5">
              <Plus className="w-4 h-4" /> Add Expense
            </button>
          </div>
        </form>
      </div>

      {/* TABLE */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-950 border-b border-slate-800 text-slate-400 text-xs font-semibold uppercase tracking-wider">
                <th className="px-6 py-4">Category</th>
                <th className="px-6 py-4">Description</th>
                <th className="px-6 py-4">Payment</th>
                <th className="px-6 py-4">Date</th>
                <th className="px-6 py-4 text-right">Amount</th>
                <th className="px-4 py-4 text-center">Receipt</th>
                <th className="px-4 py-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {loading ? (
                <tr>
                  <td colSpan="7" className="px-6 py-12 text-center text-slate-500">
                    <div className="w-8 h-8 border-2 border-slate-700 border-t-sky-500 rounded-full animate-spin mx-auto mb-2"></div>
                    Loading transactions...
                  </td>
                </tr>
              ) : expenses.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-6 py-12 text-center text-slate-500">
                    No expense records found. Add some to start tracking!
                  </td>
                </tr>
              ) : (
                expenses.map((item) => {
                  const CategoryIcon = CATEGORY_ICONS[item.category] || Box;
                  return (
                    <tr key={item._id} className="hover:bg-slate-800/30 transition-colors text-sm">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-rose-500/10 text-rose-400 rounded-lg flex items-center justify-center">
                            <CategoryIcon className="w-4 h-4" />
                          </div>
                          <span className="font-semibold text-slate-200">{item.category}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-slate-400 max-w-xs truncate">{item.description || '—'}</td>
                      <td className="px-6 py-4">
                        <span className="px-2 py-1 bg-slate-800 text-slate-300 rounded-lg text-xs font-medium">{item.paymentMethod}</span>
                      </td>
                      <td className="px-6 py-4 text-slate-400">
                        {new Date(item.date).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                      </td>
                      <td className="px-6 py-4 text-rose-400 font-bold text-right">
                        -₹{item.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                      <td className="px-4 py-4 text-center">
                        {item.receiptUrl ? (
                          <button
                            onClick={() => setReceiptViewerUrl(item.receiptUrl)}
                            className="px-2.5 py-1 bg-sky-500/10 text-sky-400 rounded-lg text-xs font-semibold hover:bg-sky-500/20 transition-colors inline-flex items-center gap-1"
                          >
                            <Eye className="w-3.5 h-3.5" /> View
                          </button>
                        ) : (
                          <span className="text-slate-600 text-xs">—</span>
                        )}
                      </td>
                      <td className="px-4 py-4 text-center">
                        <div className="flex justify-center gap-2">
                          <button onClick={() => openEditModal(item)} className="p-1.5 hover:bg-sky-500/10 text-sky-400 rounded-lg transition-colors" title="Edit">
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button onClick={() => openDeleteModal(item._id)} className="p-1.5 hover:bg-rose-500/10 text-rose-400 rounded-lg transition-colors" title="Delete">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* PAGINATION */}
        {totalPages > 1 && (
          <div className="bg-slate-950 px-6 py-4 border-t border-slate-800 flex items-center justify-between">
            <span className="text-xs text-slate-500">Page {page} of {totalPages}</span>
            <div className="flex gap-2">
              <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="px-3 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-xs font-semibold text-slate-300 hover:text-white disabled:opacity-50 disabled:cursor-not-allowed">Previous</button>
              <button disabled={page >= totalPages} onClick={() => setPage(page + 1)} className="px-3 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-xs font-semibold text-slate-300 hover:text-white disabled:opacity-50 disabled:cursor-not-allowed">Next</button>
            </div>
          </div>
        )}
      </div>

      {/* ADD / EDIT MODAL */}
      {addEditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <h3 className="text-lg font-bold">{editingExpense ? 'Edit Expense' : 'Add Expense'}</h3>
              <button onClick={() => { setAddEditModalOpen(false); resetFileState(); }} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmitForm)} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-400">Amount (₹)</label>
                <input
                  type="number" step="0.01" placeholder="0.00"
                  {...register('amount', { required: 'Amount is required', min: { value: 0.01, message: 'Must be > 0' } })}
                  className="w-full px-4 py-2.5 bg-slate-800/40 border border-slate-800 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-sm"
                />
                {errors.amount && <p className="text-rose-500 text-xs">{errors.amount.message}</p>}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-400">Category</label>
                <select
                  {...register('category', { required: 'Category is required' })}
                  className="w-full px-4 py-2.5 bg-slate-800/40 border border-slate-800 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-sm appearance-none cursor-pointer"
                >
                  <option value="">Select category</option>
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
                {errors.category && <p className="text-rose-500 text-xs">{errors.category.message}</p>}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-400">Payment Method</label>
                <input
                  type="text" placeholder="Cash, Credit Card, UPI..."
                  {...register('paymentMethod', { required: 'Payment method is required' })}
                  className="w-full px-4 py-2.5 bg-slate-800/40 border border-slate-800 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-sm"
                />
                {errors.paymentMethod && <p className="text-rose-500 text-xs">{errors.paymentMethod.message}</p>}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-400">Date</label>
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
                  placeholder="Brief notes..."
                  rows="2"
                  {...register('description')}
                  className="w-full px-4 py-2.5 bg-slate-800/40 border border-slate-800 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-sm resize-none"
                />
              </div>

              {/* RECEIPT UPLOAD */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-400">Receipt (Optional)</label>
                <div className="border-2 border-dashed border-slate-700 rounded-xl p-4 text-center hover:border-slate-600 transition-colors">
                  {receiptPreview && !removeExistingReceipt ? (
                    <div className="space-y-3">
                      {receiptPreview === 'pdf' || isPdfUrl(receiptPreview) ? (
                        <div className="flex flex-col items-center justify-center gap-2 text-sky-400">
                          <FileText className="w-8 h-8 text-sky-400" />
                          <span className="text-sm font-medium">
                            {receiptFile ? receiptFile.name : 'PDF Receipt'}
                          </span>
                        </div>
                      ) : (
                        <img
                          src={receiptPreview}
                          alt="Receipt preview"
                          className="max-h-32 mx-auto rounded-lg object-contain"
                        />
                      )}
                      <div className="flex justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => { if (fileInputRef.current) fileInputRef.current.click(); }}
                          className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 rounded-lg text-xs font-semibold text-slate-300"
                        >
                          Replace
                        </button>
                        <button
                          type="button"
                          onClick={handleRemoveReceipt}
                          className="px-3 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 rounded-lg text-xs font-semibold text-rose-400"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div
                      onClick={() => { if (fileInputRef.current) fileInputRef.current.click(); }}
                      className="cursor-pointer py-2 flex flex-col items-center"
                    >
                      <Paperclip className="w-6 h-6 text-slate-500 mb-2" />
                      <p className="text-sm text-slate-400">
                        Click to upload a receipt
                      </p>
                      <p className="text-xs text-slate-600 mt-1">
                        JPG, PNG, PDF — max 5 MB
                      </p>
                    </div>
                  )}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept={ACCEPTED_FILE_TYPES}
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </div>
              </div>

              <div className="flex gap-3 justify-end pt-3 border-t border-slate-800">
                <button type="button" onClick={() => { setAddEditModalOpen(false); resetFileState(); }} className="px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-800 rounded-xl text-sm font-semibold text-slate-400 hover:text-white">Cancel</button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-sky-600 hover:bg-sky-500 rounded-xl text-sm font-semibold text-white shadow-lg disabled:bg-sky-800/60 flex items-center gap-2"
                >
                  {submitting && <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>}
                  {submitting ? 'Uploading...' : 'Save Expense'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE MODAL */}
      {deleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="max-w-sm w-full bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4 text-center flex flex-col items-center">
            <AlertTriangle className="w-12 h-12 text-rose-500" />
            <h3 className="text-lg font-bold text-white">Delete Expense?</h3>
            <p className="text-slate-400 text-sm">This action cannot be undone. The receipt file will also be deleted.</p>
            <div className="flex gap-3 justify-center pt-2">
              <button onClick={() => setDeleteModalOpen(false)} className="px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded-xl text-sm font-semibold text-slate-400 hover:text-white">Cancel</button>
              <button onClick={handleDeleteExpense} className="px-4 py-2 bg-rose-600 hover:bg-rose-500 rounded-xl text-sm font-semibold text-white">Delete</button>
            </div>
          </div>
        </div>
      )}

      {/* RECEIPT VIEWER MODAL */}
      {receiptViewerUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" onClick={() => setReceiptViewerUrl(null)}>
          <div className="max-w-3xl w-full max-h-[85vh] bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
              <h3 className="text-md font-bold text-slate-200">Receipt Preview</h3>
              <div className="flex items-center gap-3">
                <a
                  href={receiptViewerUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 rounded-lg text-xs font-semibold transition-colors"
                >
                  Open in new tab ↗
                </a>
                <button onClick={() => setReceiptViewerUrl(null)} className="text-slate-400 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="p-6 flex items-center justify-center overflow-auto max-h-[calc(85vh-70px)]">
              {isPdfUrl(receiptViewerUrl) ? (
                <div className="text-center space-y-4 py-8">
                  <FileText className="w-16 h-16 text-slate-500 mx-auto" />
                  <p className="text-slate-400 text-sm">PDF receipt — click the button above to view it.</p>
                  <a
                    href={receiptViewerUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block px-5 py-2.5 bg-sky-600 hover:bg-sky-500 rounded-xl text-sm font-semibold text-white"
                  >
                    Open PDF
                  </a>
                </div>
              ) : (
                <img
                  src={receiptViewerUrl}
                  alt="Expense receipt"
                  className="max-w-full max-h-[70vh] object-contain rounded-lg"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Expenses;
