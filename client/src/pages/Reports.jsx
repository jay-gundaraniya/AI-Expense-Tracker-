import { useState, useEffect } from 'react';
import axiosInstance from '@/api/axiosInstance';
import { toast } from 'react-hot-toast';
import { FileText, Calendar, FileSpreadsheet } from 'lucide-react';

const CATEGORIES = [
  'Food', 'Shopping', 'Travel', 'Rent', 'Bills',
  'Fuel', 'Medical', 'Entertainment', 'Education', 'Investment', 'Others',
];

const Reports = () => {
  // Query Filters & States
  const [reportType, setReportType] = useState('all'); // all, income, expense
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  
  // Advanced Filter Parameters
  const [categoryFilter, setCategoryFilter] = useState('');
  const [minAmount, setMinAmount] = useState('');
  const [maxAmount, setMaxAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [search, setSearch] = useState('');

  // Table Data
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);

  // Sorting
  const [sortBy, setSortBy] = useState('date');
  const [sortOrder, setSortOrder] = useState('desc');

  // Pagination
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);

  // Fetch Report Data
  useEffect(() => {
    let cancelled = false;
    const loadRecords = async () => {
      setLoading(true);
      try {
        const qp = new URLSearchParams({
          page,
          limit: 10,
          sortBy,
          sortOrder,
        });

        if (startDate) qp.append('startDate', startDate);
        if (endDate) qp.append('endDate', endDate);
        if (minAmount) qp.append('minAmount', minAmount);
        if (maxAmount) qp.append('maxAmount', maxAmount);
        if (search) qp.append('search', search);

        let endpoint = '/v1/expenses';
        if (reportType === 'income') {
          endpoint = '/v1/incomes';
        } else if (reportType === 'expense') {
          if (categoryFilter) qp.append('category', categoryFilter);
          if (paymentMethod) qp.append('paymentMethod', paymentMethod);
        }

        // For combined 'all' type, fetch both lists and sort them locally
        if (reportType === 'all') {
          const [incRes, expRes] = await Promise.all([
            axiosInstance.get(`/v1/incomes?limit=100&startDate=${startDate}&endDate=${startDate}&minAmount=${minAmount}&maxAmount=${maxAmount}&search=${search}`),
            axiosInstance.get(`/v1/expenses?limit=100&startDate=${startDate}&endDate=${startDate}&minAmount=${minAmount}&maxAmount=${maxAmount}&search=${search}`)
          ]);

          if (!cancelled) {
            const combined = [
              ...(incRes.data.data.incomes || []).map(i => ({ ...i, type: 'income', name: i.source })),
              ...(expRes.data.data.expenses || []).map(e => ({ ...e, type: 'expense', name: e.category }))
            ];

            // Sort
            combined.sort((a, b) => {
              const diff = sortBy === 'amount'
                ? a.amount - b.amount
                : new Date(a.date) - new Date(b.date);
              return sortOrder === 'asc' ? diff : -diff;
            });

            setRecords(combined.slice((page - 1) * 10, page * 10));
            setTotalPages(Math.ceil(combined.length / 10) || 1);
            setTotalRecords(combined.length);
          }
          setLoading(false);
          return;
        }

        // Fetch single list type
        const res = await axiosInstance.get(`${endpoint}?${qp.toString()}`);
        if (!cancelled) {
          const list = reportType === 'income' ? res.data.data.incomes : res.data.data.expenses;
          setRecords(list.map(item => ({
            ...item,
            type: reportType,
            name: reportType === 'income' ? item.source : item.category
          })));
          setTotalPages(res.data.pagination.pages || 1);
          setTotalRecords(res.data.pagination.total || 0);
        }
      } catch {
        if (!cancelled) toast.error('Failed to compile report parameters.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadRecords();
    return () => { cancelled = true; };
  }, [reportType, startDate, endDate, categoryFilter, minAmount, maxAmount, paymentMethod, search, sortBy, sortOrder, page]);

  const handleDownloadCSV = () => {
    const qp = new URLSearchParams({ type: reportType });
    if (startDate) qp.append('startDate', startDate);
    if (endDate) qp.append('endDate', endDate);
    
    const downloadUrl = `${axiosInstance.defaults.baseURL}/v1/reports/csv?${qp.toString()}`;
    window.open(downloadUrl, '_blank');
  };

  const handleDownloadPDF = (rangeTitle) => {
    const qp = new URLSearchParams({ title: `${rangeTitle} Financial Report` });
    if (startDate) qp.append('startDate', startDate);
    if (endDate) qp.append('endDate', endDate);

    const downloadUrl = `${axiosInstance.defaults.baseURL}/v1/reports/pdf?${qp.toString()}`;
    window.open(downloadUrl, '_blank');
  };

  const handleResetFilters = () => {
    setStartDate('');
    setEndDate('');
    setCategoryFilter('');
    setMinAmount('');
    setMaxAmount('');
    setPaymentMethod('');
    setSearch('');
    setPage(1);
  };

  return (
    <div className="space-y-6">
      
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">Reports & Exports</h1>
          <p className="text-sm text-slate-500 mt-1">Export transaction histories to CSV/PDF formats and configure advanced filters.</p>
        </div>

        {/* QUICK DOWNLOADS */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={() => handleDownloadPDF('Monthly')}
            className="px-3.5 py-2 bg-rose-600 hover:bg-rose-500 rounded-xl text-xs font-bold text-white shadow transition-all flex items-center gap-1.5"
          >
            <FileText className="w-3.5 h-3.5" /> Export Monthly PDF
          </button>
          <button
            onClick={() => handleDownloadPDF('Yearly')}
            className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-xl text-xs font-bold text-white shadow transition-all flex items-center gap-1.5"
          >
            <Calendar className="w-3.5 h-3.5" /> Export Yearly PDF
          </button>
          <button
            onClick={handleDownloadCSV}
            className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 rounded-xl text-xs font-bold text-white shadow transition-all flex items-center gap-1.5"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" /> Export CSV
          </button>
        </div>
      </div>

      {/* FILTER & ADVANCED TOOLBAR */}
      <div className="bg-slate-900 border border-slate-800 p-4 md:p-6 rounded-2xl space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
          
          {/* Query Type */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-400">Report Type</label>
            <select
              value={reportType}
              onChange={(e) => { setReportType(e.target.value); setPage(1); }}
              className="w-full bg-slate-800/40 border border-slate-800 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:ring-2 focus:ring-sky-500 cursor-pointer"
            >
              <option value="all">All Incomes & Expenses</option>
              <option value="income">Income Only</option>
              <option value="expense">Expenses Only</option>
            </select>
          </div>

          {/* Search Term */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-400">Search Source/Description</label>
            <input
              type="text"
              placeholder="Type to search..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-800/40 border border-slate-800 rounded-xl px-3 py-1.5 text-white text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          {/* Date from */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-400">From Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full bg-slate-800/40 border border-slate-800 rounded-xl px-3 py-1.5 text-white text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          {/* Date to */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-400">To Date</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full bg-slate-800/40 border border-slate-800 rounded-xl px-3 py-1.5 text-white text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          {/* Min Amount */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-400">Min Amount (₹)</label>
            <input
              type="number"
              placeholder="0.00"
              value={minAmount}
              onChange={(e) => setMinAmount(e.target.value)}
              className="w-full bg-slate-800/40 border border-slate-800 rounded-xl px-3 py-1.5 text-white text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          {/* Max Amount */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-400">Max Amount (₹)</label>
            <input
              type="number"
              placeholder="e.g. 5000"
              value={maxAmount}
              onChange={(e) => setMaxAmount(e.target.value)}
              className="w-full bg-slate-800/40 border border-slate-800 rounded-xl px-3 py-1.5 text-white text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          {/* Expense Category filter (Conditional) */}
          {reportType === 'expense' && (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-400">Category</label>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full bg-slate-800/40 border border-slate-800 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:ring-2 focus:ring-sky-500 cursor-pointer"
              >
                <option value="">All Categories</option>
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
          )}

          {/* Expense Payment Method filter (Conditional) */}
          {reportType === 'expense' && (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-400">Payment Method</label>
              <input
                type="text"
                placeholder="Cash, Card..."
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full bg-slate-800/40 border border-slate-800 rounded-xl px-3 py-1.5 text-white text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
          )}

        </div>

        {/* Sort and Actions bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-800/80">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <span>Sort By:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="bg-slate-800/60 border border-slate-800 rounded-lg px-2 py-1 text-slate-200 text-xs focus:outline-none cursor-pointer"
              >
                <option value="date">Date</option>
                <option value="amount">Amount</option>
                {reportType === 'income' && <option value="source">Source</option>}
                {reportType === 'expense' && <option value="category">Category</option>}
                {reportType === 'expense' && <option value="paymentMethod">Payment Method</option>}
              </select>
            </div>

            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <span>Order:</span>
              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="bg-slate-800/60 border border-slate-800 rounded-lg px-2 py-1 text-slate-200 text-xs focus:outline-none cursor-pointer"
              >
                <option value="desc">Newest / Highest</option>
                <option value="asc">Oldest / Lowest</option>
              </select>
            </div>
          </div>

          <button
            onClick={handleResetFilters}
            className="px-3.5 py-1.5 bg-slate-850 hover:bg-slate-800 text-slate-400 hover:text-white rounded-lg text-xs font-semibold transition-colors"
          >
            Clear Filters
          </button>
        </div>
      </div>

      {/* RESULTS LIST / TABLE */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-950 border-b border-slate-800 text-slate-400 text-xs font-semibold uppercase tracking-wider">
                <th className="px-6 py-4">Type</th>
                <th className="px-6 py-4">Source / Category</th>
                <th className="px-6 py-4">Description</th>
                <th className="px-6 py-4">Date</th>
                <th className="px-6 py-4 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {loading ? (
                <tr>
                  <td colSpan="5" className="px-6 py-12 text-center text-slate-500">
                    <div className="w-6 h-6 border-2 border-slate-700 border-t-sky-500 rounded-full animate-spin mx-auto mb-2"></div>
                    Compiling report lines...
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-6 py-12 text-center text-slate-500">
                    No transactions match current filters.
                  </td>
                </tr>
              ) : (
                records.map((item) => (
                  <tr key={item._id} className="hover:bg-slate-800/30 transition-colors text-sm">
                    <td className="px-6 py-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        item.type === 'income'
                          ? 'bg-emerald-500/10 text-emerald-400'
                          : 'bg-rose-500/10 text-rose-400'
                      }`}>
                        {item.type}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-semibold text-slate-200">{item.name}</td>
                    <td className="px-6 py-4 text-slate-400 max-w-xs truncate">{item.description || '—'}</td>
                    <td className="px-6 py-4 text-slate-400">
                      {new Date(item.date).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                    </td>
                    <td className={`px-6 py-4 font-bold text-right ${
                      item.type === 'income' ? 'text-emerald-400' : 'text-rose-400'
                    }`}>
                      {item.type === 'income' ? '+' : '-'}₹{item.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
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
            <span className="text-xs text-slate-500">Page {page} of {totalPages} ({totalRecords} records found)</span>
            <div className="flex gap-2">
              <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="px-3 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-xs font-semibold text-slate-300 hover:text-white disabled:opacity-50 disabled:cursor-not-allowed">Previous</button>
              <button disabled={page >= totalPages} onClick={() => setPage(page + 1)} className="px-3 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-xs font-semibold text-slate-300 hover:text-white disabled:opacity-50 disabled:cursor-not-allowed">Next</button>
            </div>
          </div>
        )}
      </div>

    </div>
  );
};

export default Reports;
