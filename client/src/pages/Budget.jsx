import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { useForm } from 'react-hook-form';
import axiosInstance from '@/api/axiosInstance';
import { 
  TrendingDown, 
  Target, 
  Pencil, 
  AlertTriangle, 
  Utensils, 
  ShoppingBag, 
  Plane, 
  Home, 
  FileText, 
  Fuel, 
  HeartPulse, 
  Film, 
  GraduationCap, 
  Coins, 
  Box,
  X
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

const BudgetModule = () => {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [budgetData, setBudgetData] = useState({
    totalBudget: 0,
    totalSpent: 0,
    categoryBudgets: [],
  });

  const today = new Date();
  const [selectedMonth, setSelectedMonth] = useState(today.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(today.getFullYear());

  const [configureModalOpen, setConfigureModalOpen] = useState(false);

  const { register, handleSubmit, reset } = useForm();

  // Load budgets for month/year
  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const res = await axiosInstance.get(`/v1/budgets/details?month=${selectedMonth}&year=${selectedYear}`);
        if (!cancelled) {
          setBudgetData(res.data.data);
        }
      } catch {
        if (!cancelled) toast.error('Failed to load budget details');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [selectedMonth, selectedYear]);

  const openConfigureModal = () => {
    // Populate form fields with current values
    const defaultVals = {
      totalBudget: budgetData.totalBudget || '',
    };
    CATEGORIES.forEach((cat) => {
      const existing = budgetData.categoryBudgets.find((cb) => cb.category === cat);
      defaultVals[`limit_${cat}`] = existing ? existing.limit : '';
    });
    reset(defaultVals);
    setConfigureModalOpen(true);
  };

  const onSubmitBudget = async (data) => {
    setSaving(true);
    try {
      const categoryBudgets = [];
      CATEGORIES.forEach((cat) => {
        const val = data[`limit_${cat}`];
        if (val !== undefined && val !== '') {
          categoryBudgets.push({
            category: cat,
            limit: Number(val),
          });
        }
      });

      await axiosInstance.post('/v1/budgets', {
        month: selectedMonth,
        year: selectedYear,
        totalBudget: Number(data.totalBudget),
        categoryBudgets,
      });

      toast.success('Budget configured successfully!');
      setConfigureModalOpen(false);
      
      // Reload details
      const detailsRes = await axiosInstance.get(`/v1/budgets/details?month=${selectedMonth}&year=${selectedYear}`);
      setBudgetData(detailsRes.data.data);
    } catch (error) {
      const msg = error.response?.data?.message || 'Failed to save budget settings';
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const months = [
    { value: 1, label: 'January' },
    { value: 2, label: 'February' },
    { value: 3, label: 'March' },
    { value: 4, label: 'April' },
    { value: 5, label: 'May' },
    { value: 6, label: 'June' },
    { value: 7, label: 'July' },
    { value: 8, label: 'August' },
    { value: 9, label: 'September' },
    { value: 10, label: 'October' },
    { value: 11, label: 'November' },
    { value: 12, label: 'December' },
  ];

  const years = Array.from({ length: 5 }, (_, i) => today.getFullYear() - 2 + i);

  const overallPercent = budgetData.totalBudget > 0 ? (budgetData.totalSpent / budgetData.totalBudget) * 100 : 0;

  const getProgressColor = (percent) => {
    if (percent >= 100) return 'bg-rose-500';
    if (percent >= 80) return 'bg-amber-500';
    return 'bg-sky-500';
  };

  const getTextColor = (percent) => {
    if (percent >= 100) return 'text-rose-400';
    if (percent >= 80) return 'text-amber-400';
    return 'text-sky-400';
  };

  return (
    <div className="space-y-6">
      {/* HEADER & SELECTORS */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">Budget Planner</h1>
          <p className="text-sm text-slate-500 mt-1">Configure limits and track target budget utilization status.</p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(Number(e.target.value))}
            className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-sky-500 cursor-pointer"
          >
            {months.map((m) => (
              <option key={m.value} value={m.value}>{m.label}</option>
            ))}
          </select>

          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
            className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-sky-500 cursor-pointer"
          >
            {years.map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>

          <button
            onClick={openConfigureModal}
            className="px-4 py-2 bg-sky-600 hover:bg-sky-500 transition-colors rounded-xl font-bold text-xs uppercase tracking-wide text-white shadow-lg flex items-center gap-1.5"
          >
            <Pencil className="w-3.5 h-3.5" /> Set Budget
          </button>
        </div>
      </div>

      {loading ? (
        <div className="p-12 text-center text-slate-500 bg-slate-900 border border-slate-800 rounded-2xl">
          <div className="w-8 h-8 border-2 border-slate-700 border-t-sky-500 rounded-full animate-spin mx-auto mb-2"></div>
          Loading budget details...
        </div>
      ) : (
        <>
          {/* OVERVIEW STATS */}
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl space-y-6 shadow-xl">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              <div className="space-y-1">
                <p className="text-slate-500 text-xs font-semibold uppercase tracking-wider">Total Monthly Limit</p>
                <div className="flex items-center gap-2">
                  <Target className="w-5 h-5 text-sky-400 shrink-0" />
                  <h3 className="text-2xl font-bold text-white">${budgetData.totalBudget.toLocaleString()}</h3>
                </div>
              </div>

              <div className="space-y-1">
                <p className="text-slate-500 text-xs font-semibold uppercase tracking-wider">Monthly Expenses Sum</p>
                <div className="flex items-center gap-2">
                  <TrendingDown className="w-5 h-5 text-rose-400 shrink-0" />
                  <h3 className="text-2xl font-bold text-rose-400">${budgetData.totalSpent.toLocaleString()}</h3>
                </div>
              </div>

              <div className="space-y-1">
                <p className="text-slate-500 text-xs font-semibold uppercase tracking-wider">Remaining Balance</p>
                <h3 className={`text-2xl font-bold ${budgetData.totalBudget - budgetData.totalSpent >= 0 ? 'text-emerald-400' : 'text-rose-500'}`}>
                  ${(budgetData.totalBudget - budgetData.totalSpent).toLocaleString()}
                </h3>
              </div>
            </div>

            {/* Overall progress bar */}
            {budgetData.totalBudget > 0 && (
              <div className="space-y-2">
                <div className="flex justify-between text-xs text-slate-400 font-medium">
                  <span>Overall Budget Utilization</span>
                  <span className="font-semibold text-slate-200">{overallPercent.toFixed(1)}%</span>
                </div>
                <div className="w-full bg-slate-800 h-3.5 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-500 ${getProgressColor(overallPercent)}`}
                    style={{ width: `${Math.min(overallPercent, 100)}%` }}
                  />
                </div>
                {overallPercent >= 100 ? (
                  <p className="text-rose-500 text-xs font-semibold flex items-center gap-1">
                    <AlertTriangle className="w-4 h-4 text-rose-500" /> Danger: You have completely exhausted your budget for this month!
                  </p>
                ) : overallPercent >= 80 ? (
                  <p className="text-amber-500 text-xs font-semibold flex items-center gap-1">
                    <AlertTriangle className="w-4 h-4 text-amber-500" /> Warning: You have spent over 80% of your monthly budget limit.
                  </p>
                ) : null}
              </div>
            )}
          </div>

          {/* CATEGORY SPECIFIC BUDGETS */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <h3 className="text-md font-bold text-slate-200">Category Budgets</h3>
            
            {budgetData.categoryBudgets.length === 0 ? (
              <p className="text-slate-500 text-sm text-center py-6">No category-specific limits have been set for this month.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {budgetData.categoryBudgets.map((cb) => {
                  const percent = cb.limit > 0 ? (cb.spent / cb.limit) * 100 : 0;
                  const CategoryIcon = CATEGORY_ICONS[cb.category] || Box;
                  return (
                    <div key={cb.category} className="border border-slate-800/60 p-4 rounded-xl space-y-3 bg-slate-950/20">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-semibold text-slate-200 flex items-center gap-2">
                          <CategoryIcon className="w-4 h-4 text-slate-400" /> {cb.category}
                        </span>
                        <span className="text-slate-400 font-medium">
                          ${cb.spent.toLocaleString()} / <span className="text-slate-300 font-bold">${cb.limit}</span>
                        </span>
                      </div>
                      
                      <div className="w-full bg-slate-800 h-2.5 rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all duration-500 ${getProgressColor(percent)}`}
                          style={{ width: `${Math.min(percent, 100)}%` }}
                        />
                      </div>

                      <div className="flex justify-between items-center">
                        <span className="text-[10px] text-slate-500 font-medium">Remaining: ${(cb.limit - cb.spent).toLocaleString()}</span>
                        <span className={`text-[10px] font-bold uppercase tracking-wider ${getTextColor(percent)}`}>
                          {percent >= 100 ? 'Limit Exceeded' : percent >= 80 ? 'Warning (80%)' : 'Healthy'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}

      {/* CONFIGURE BUDGET MODAL */}
      {configureModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <h3 className="text-lg font-bold">Configure Budgets</h3>
              <button onClick={() => setConfigureModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmitBudget)} className="space-y-4">
              
              {/* Total Limit */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-400">Total Monthly Budget Limit ($)</label>
                <input
                  type="number"
                  placeholder="0.00"
                  {...register('totalBudget', { required: true, min: 0 })}
                  className="w-full px-4 py-2.5 bg-slate-800/40 border border-slate-800 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-sky-500 text-sm"
                />
              </div>

              {/* Category Limits */}
              <div className="space-y-3">
                <p className="text-xs font-semibold text-slate-400 border-b border-slate-800 pb-1">Category Budgets (Optional)</p>
                <div className="space-y-2.5">
                  {CATEGORIES.map((cat) => {
                    const CategoryIcon = CATEGORY_ICONS[cat] || Box;
                    return (
                      <div key={cat} className="flex items-center justify-between gap-4">
                        <span className="text-xs font-semibold text-slate-300 flex items-center gap-2">
                          <CategoryIcon className="w-4 h-4 text-slate-400" /> {cat}
                        </span>
                        <input
                          type="number"
                          placeholder="Limit ($)"
                          {...register(`limit_${cat}`, { min: 0 })}
                          className="w-32 px-3 py-1.5 bg-slate-800/40 border border-slate-800 rounded-xl text-white text-xs focus:outline-none focus:ring-2 focus:ring-sky-500 text-right"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex gap-3 justify-end pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setConfigureModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-800 rounded-xl text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 bg-sky-600 hover:bg-sky-500 rounded-xl text-sm font-semibold text-white shadow-lg disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save Configuration'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default BudgetModule;
