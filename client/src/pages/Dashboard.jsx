import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import axiosInstance from '@/api/axiosInstance';
import { 
  Wallet, 
  TrendingUp, 
  TrendingDown, 
  PiggyBank, 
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
  PlusCircle
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  Legend,
} from 'recharts';

const CATEGORY_COLORS = {
  Food: '#f87171',       // Red-400
  Shopping: '#f472b6',   // Pink-400
  Travel: '#38bdf8',     // Sky-400
  Rent: '#fbbf24',       // Amber-400
  Bills: '#a78bfa',      // Violet-400
  Fuel: '#fb923c',       // Orange-400
  Medical: '#34d399',    // Emerald-400
  Entertainment: '#818cf8', // Indigo-400
  Education: '#2dd4bf',  // Teal-400
  Investment: '#60a5fa', // Blue-400
  Others: '#94a3b8',     // Slate-400
};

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

const Dashboard = () => {
  const { user } = useAuth();
  const [totalIncome, setTotalIncome] = useState(0);
  const [totalExpense, setTotalExpense] = useState(0);
  const [recentIncomes, setRecentIncomes] = useState([]);
  const [recentExpenses, setRecentExpenses] = useState([]);
  const [analytics, setAnalytics] = useState({ trend: [], categories: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const [incomeSumRes, expenseSumRes, incomesRes, expensesRes, analyticsRes] = await Promise.all([
          axiosInstance.get('/v1/incomes/summary'),
          axiosInstance.get('/v1/expenses/summary'),
          axiosInstance.get('/v1/incomes?limit=5'),
          axiosInstance.get('/v1/expenses?limit=5'),
          axiosInstance.get('/v1/analytics/dashboard'),
        ]);

        if (!cancelled) {
          setTotalIncome(incomeSumRes.data.data.totalIncome || 0);
          setTotalExpense(expenseSumRes.data.data.totalExpense || 0);
          setRecentIncomes(incomesRes.data.data.incomes || []);
          setRecentExpenses(expensesRes.data.data.expenses || []);
          setAnalytics(analyticsRes.data.data || { trend: [], categories: [] });
        }
      } catch {
        // Silently fail
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const balance = totalIncome - totalExpense;
  const savings = totalIncome - totalExpense;

  const statCards = [
    { label: 'Current Balance', value: balance, icon: Wallet, bgGrad: 'from-sky-500/10 to-sky-500/5', textColor: 'text-sky-400' },
    { label: 'Total Income', value: totalIncome, icon: TrendingUp, bgGrad: 'from-emerald-500/10 to-emerald-500/5', textColor: 'text-emerald-400' },
    { label: 'Total Expenses', value: totalExpense, icon: TrendingDown, bgGrad: 'from-rose-500/10 to-rose-500/5', textColor: 'text-rose-400' },
    { label: 'Savings', value: savings, icon: PiggyBank, bgGrad: 'from-indigo-500/10 to-indigo-500/5', textColor: 'text-indigo-400' },
  ];

  // Default trend if data is empty
  const trendData = analytics.trend.length > 0 ? analytics.trend : [
    { name: 'No Data', income: 0, expense: 0 }
  ];

  // Format categories with colors for PieChart
  const pieData = (analytics.categories || [])
    .filter(cat => cat.value > 0)
    .map(cat => ({
      name: cat.name,
      value: cat.value,
      color: CATEGORY_COLORS[cat.name] || '#94a3b8',
    }));

  return (
    <div className="space-y-6">
      {/* GREETING */}
      <div>
        <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
          Welcome back, <span className="bg-gradient-to-r from-sky-400 to-indigo-500 bg-clip-text text-transparent">{user?.name}</span>
        </h1>
        <p className="text-sm text-slate-500 mt-1">Here&apos;s an analytical summary of your finances.</p>
      </div>

      {/* STAT CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => {
          const IconComponent = card.icon;
          return (
            <div
              key={card.label}
              className={`bg-gradient-to-br ${card.bgGrad} bg-slate-900 border border-slate-800/80 p-5 rounded-2xl space-y-3 hover:border-slate-700/50 transition-colors`}
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{card.label}</p>
                <IconComponent className="w-5 h-5 opacity-80" />
              </div>
              <h3 className={`text-2xl font-bold ${card.textColor}`}>
                {loading ? (
                  <div className="h-7 w-24 bg-slate-800 rounded-lg animate-pulse"></div>
                ) : (
                  `₹${card.value.toLocaleString(undefined, { minimumFractionDigits: 2 })}`
                )}
              </h3>
            </div>
          );
        })}
      </div>

      {/* CHARTS CONTAINER */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* CHART 1: INCOME VS EXPENSE (AREA CHART) */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
          <div>
            <h3 className="text-md font-bold text-slate-200 font-sans">Income vs Expenses Trend</h3>
            <p className="text-xs text-slate-500 mt-0.5">Performance over the last 6 months</p>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorInc" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorExp" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#f43f5e" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '12px', fontSize: '12px' }}
                  itemStyle={{ color: '#e2e8f0' }}
                  labelStyle={{ color: '#94a3b8' }}
                />
                <Legend verticalAlign="top" height={36} wrapperStyle={{ fontSize: '12px' }} />
                <Area name="Income" type="monotone" dataKey="income" stroke="#10b981" fillOpacity={1} fill="url(#colorInc)" />
                <Area name="Expense" type="monotone" dataKey="expense" stroke="#f43f5e" fillOpacity={1} fill="url(#colorExp)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* CHART 2: MONTHLY EXPENSES BAR CHART */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
          <div>
            <h3 className="text-md font-bold text-slate-200">Monthly Expenses</h3>
            <p className="text-xs text-slate-500 mt-0.5">Tracking monthly usage metrics</p>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '12px', fontSize: '12px' }}
                  itemStyle={{ color: '#e2e8f0' }}
                  labelStyle={{ color: '#94a3b8' }}
                />
                <Bar name="Total Expenses" dataKey="expense" fill="#f43f5e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* CHART 3: EXPENSE CATEGORY DISTRIBUTION (PIE CHART) */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 lg:col-span-2">
          <div>
            <h3 className="text-md font-bold text-slate-200">Expense Category Distribution</h3>
            <p className="text-xs text-slate-500 mt-0.5">Category share representation of total spendings</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
            <div className="h-64 flex justify-center">
              {pieData.length === 0 ? (
                <div className="flex items-center justify-center text-slate-500 text-sm">No expense records found.</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={90}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip 
                      formatter={(val) => `₹${val.toLocaleString()}`} 
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '12px', fontSize: '12px' }}
                      itemStyle={{ color: '#e2e8f0' }}
                      labelStyle={{ color: '#94a3b8' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>

            {/* Category legends */}
            <div className="grid grid-cols-2 gap-3 max-h-60 overflow-y-auto pr-2">
              {pieData.map((entry) => (
                <div key={entry.name} className="flex items-center gap-2 text-xs">
                  <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: entry.color }} />
                  <span className="text-slate-400 truncate">{entry.name}</span>
                  <span className="font-semibold text-slate-200 ml-auto">₹{entry.value.toLocaleString()}</span>
                </div>
              ))}
              {pieData.length === 0 && (
                <p className="col-span-2 text-xs text-slate-600 text-center">Charts will populate as expenses are added.</p>
              )}
            </div>
          </div>
        </div>

      </div>

      {/* RECENT TRANSACTIONS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Income */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-800">
            <h3 className="text-md font-bold text-slate-200">Recent Income</h3>
          </div>
          <div className="divide-y divide-slate-800/60">
            {loading ? (
              <div className="p-8 text-center text-slate-500">
                <div className="w-6 h-6 border-2 border-slate-700 border-t-sky-500 rounded-full animate-spin mx-auto mb-2"></div>
                Loading...
              </div>
            ) : recentIncomes.length === 0 ? (
              <div className="p-8 text-center text-slate-500 text-sm">No income records yet.</div>
            ) : (
              recentIncomes.map((item) => (
                <div key={item._id} className="flex items-center justify-between px-6 py-3.5 hover:bg-slate-800/30 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 bg-emerald-500/10 text-emerald-400 rounded-xl flex items-center justify-center">
                      <PlusCircle className="w-4 h-4 text-emerald-400" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-200">{item.source}</p>
                      <p className="text-xs text-slate-500">{new Date(item.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</p>
                    </div>
                  </div>
                  <span className="text-emerald-400 font-bold text-sm">+₹{item.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Expenses */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-800">
            <h3 className="text-md font-bold text-slate-200">Recent Expenses</h3>
          </div>
          <div className="divide-y divide-slate-800/60">
            {loading ? (
              <div className="p-8 text-center text-slate-500">
                <div className="w-6 h-6 border-2 border-slate-700 border-t-sky-500 rounded-full animate-spin mx-auto mb-2"></div>
                Loading...
              </div>
            ) : recentExpenses.length === 0 ? (
              <div className="p-8 text-center text-slate-500 text-sm">No expense records yet.</div>
            ) : (
              recentExpenses.map((item) => {
                const CategoryIcon = CATEGORY_ICONS[item.category] || Box;
                return (
                  <div key={item._id} className="flex items-center justify-between px-6 py-3.5 hover:bg-slate-800/30 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 bg-rose-500/10 text-rose-400 rounded-xl flex items-center justify-center">
                        <CategoryIcon className="w-4 h-4 text-rose-400" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-200">{item.category}</p>
                        <p className="text-xs text-slate-500">{new Date(item.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</p>
                      </div>
                    </div>
                    <span className="text-rose-400 font-bold text-sm">-₹{item.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
