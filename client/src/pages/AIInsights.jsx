import { useState, useEffect } from 'react';
import axiosInstance from '@/api/axiosInstance';
import { toast } from 'react-hot-toast';
import { 
  Lightbulb, 
  Target, 
  BrainCircuit, 
  Check, 
  Flame
} from 'lucide-react';

const AIInsights = () => {
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(true);

  // Recommendations Form State
  const [income, setIncome] = useState('');
  const [savingsGoal, setSavingsGoal] = useState('');
  const [recommendedBudget, setRecommendedBudget] = useState(null);
  const [generatingBudget, setGeneratingBudget] = useState(false);

  // Chat Assistant State
  const [messages, setMessages] = useState([
    { role: 'assistant', text: 'Hello! I am your AI Financial Assistant. Ask me anything about your transaction history, savings targets, or budget improvement paths!' }
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);

  // Fetch insights
  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const res = await axiosInstance.get('/v1/ai/insights');
        if (!cancelled) {
          setInsights(res.data.data);
        }
      } catch {
        if (!cancelled) toast.error('Failed to load insights.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const handleGenerateBudget = async (e) => {
    e.preventDefault();
    if (!income || Number(income) <= 0) {
      toast.error('Please enter a valid monthly income.');
      return;
    }

    setGeneratingBudget(true);
    try {
      const res = await axiosInstance.post('/v1/ai/recommend-budget', {
        income: Number(income),
        savingsGoal: Number(savingsGoal) || 0
      });
      setRecommendedBudget(res.data.data);
      toast.success('AI budget proposal generated!');
    } catch (error) {
      const msg = error.response?.data?.message || 'Failed to generate budget plan.';
      toast.error(msg);
    } finally {
      setGeneratingBudget(false);
    }
  };

  const handleApplyRecommendedBudget = async () => {
    if (!recommendedBudget) return;

    try {
      const today = new Date();
      await axiosInstance.post('/v1/budgets', {
        month: today.getMonth() + 1,
        year: today.getFullYear(),
        totalBudget: recommendedBudget.totalBudget,
        categoryBudgets: recommendedBudget.categoryBudgets
      });
      toast.success('Recommended budget limits applied successfully!');
    } catch {
      toast.error('Failed to apply recommended budget limits.');
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!inputMessage.trim()) return;

    const userMsg = { role: 'user', text: inputMessage };
    setMessages(prev => [...prev, userMsg]);
    setInputMessage('');
    setSendingMessage(true);

    try {
      const res = await axiosInstance.post('/v1/ai/chat', {
        message: userMsg.text,
        chatHistory: messages.slice(-10) // Send last 10 messages for context
      });
      setMessages(prev => [...prev, { role: 'assistant', text: res.data.data.reply }]);
    } catch {
      toast.error('Failed to connect to the AI chat assistant.');
    } finally {
      setSendingMessage(false);
    }
  };

  const renderListOrText = (data) => {
    if (Array.isArray(data)) {
      return (
        <ul className="space-y-1.5 list-disc pl-4 text-slate-300">
          {data.map((item, idx) => (
            <li key={idx} className="text-xs leading-relaxed">
              {item}
            </li>
          ))}
        </ul>
      );
    }
    return <p className="text-slate-300 leading-relaxed text-xs">{data}</p>;
  };

  return (
    <div className="space-y-6">
      
      {/* HEADER */}
      <div>
        <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">AI Insights & Assistant</h1>
        <p className="text-sm text-slate-500 mt-1">Get personalized suggestions and build plans with your AI advisor.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* LEFT COLUMN: INSIGHTS & BUDGET GENERATOR */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* SPENDING HABITS & ANALYTICS */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Lightbulb className="w-5 h-5 text-amber-400" /> Smart Insights
            </h2>
            
            {loading ? (
              <div className="p-8 text-center text-slate-500">
                <div className="w-6 h-6 border-2 border-slate-700 border-t-sky-500 rounded-full animate-spin mx-auto mb-2"></div>
                Analyzing transactions...
              </div>
            ) : insights ? (
              <div className="space-y-4 text-sm">
                <div className="border border-slate-800/80 p-4 rounded-xl bg-slate-950/20">
                  <p className="text-slate-500 text-xs font-semibold uppercase tracking-wider mb-2">Spending Habits Summary</p>
                  {renderListOrText(insights.spendingHabits)}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="border border-slate-800/80 p-4 rounded-xl bg-slate-950/20 flex flex-col justify-between">
                    <div>
                      <p className="text-slate-500 text-xs font-semibold uppercase tracking-wider mb-1">Top Spend Area</p>
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-rose-500/10 text-rose-400 rounded-lg text-xs font-bold mt-2 uppercase tracking-wider">
                        <Flame className="w-3.5 h-3.5" /> {insights.highestCategory}
                      </span>
                    </div>
                  </div>

                  <div className="border border-slate-800/80 p-4 rounded-xl bg-slate-950/20">
                    <p className="text-slate-500 text-xs font-semibold uppercase tracking-wider mb-2">Budget Optimization Advice</p>
                    {renderListOrText(insights.budgetImprovement)}
                  </div>
                </div>

                <div className="border border-slate-800/80 p-4 rounded-xl bg-slate-950/20">
                  <p className="text-slate-500 text-xs font-semibold uppercase tracking-wider mb-2">Saving Suggestions</p>
                  <ul className="space-y-2">
                    {(insights.savingSuggestions || []).map((s, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-slate-300 text-xs leading-relaxed">
                        <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" /> <span>{s}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : (
              <p className="text-slate-500 text-center py-4">Failed to load insights.</p>
            )}
          </div>

          {/* AI BUDGET RECOMMENDATION GENERATOR */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Target className="w-5 h-5 text-indigo-400" /> AI Budget Planner
            </h2>
            <p className="text-xs text-slate-500">Provide income limits and saving targets to generate optimal budget allocations.</p>

            <form onSubmit={handleGenerateBudget} className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-400">Monthly Income (₹)</label>
                <input
                  type="number"
                  placeholder="e.g. 5000"
                  value={income}
                  onChange={(e) => setIncome(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-800/40 border border-slate-800 rounded-xl text-white text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-400">Savings Target Goal (₹)</label>
                <input
                  type="number"
                  placeholder="e.g. 1000"
                  value={savingsGoal}
                  onChange={(e) => setSavingsGoal(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-800/40 border border-slate-800 rounded-xl text-white text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <button
                type="submit"
                disabled={generatingBudget}
                className="w-full py-2 bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-md transition-colors"
              >
                {generatingBudget ? 'Planning...' : 'Generate Plan'}
              </button>
            </form>

            {recommendedBudget && (
              <div className="border border-slate-800 p-4 rounded-xl space-y-4 bg-slate-950/10">
                <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-200">Recommended Allocation</h3>
                    <p className="text-[10px] text-slate-500">Total budgeted expense limit: ₹{recommendedBudget.totalBudget}</p>
                  </div>
                  <button
                    onClick={handleApplyRecommendedBudget}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition-all"
                  >
                    Apply limits
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {recommendedBudget.categoryBudgets.map((cb) => (
                    <div key={cb.category} className="bg-slate-900 border border-slate-800/50 p-2 rounded-lg text-center">
                      <p className="text-[10px] text-slate-400 font-semibold">{cb.category}</p>
                      <p className="text-xs font-bold text-slate-200 mt-0.5">₹{cb.limit}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

        </div>

        {/* RIGHT COLUMN: AI CHAT FINANCIAL ASSISTANT */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl flex flex-col h-[600px] overflow-hidden shadow-xl">
          <div className="px-6 py-4 border-b border-slate-800 bg-slate-950/10 flex items-center gap-2">
            <BrainCircuit className="w-5 h-5 text-sky-400" />
            <div>
              <h2 className="text-sm font-bold text-white">Financial Advisor Chat</h2>
              <p className="text-[10px] text-slate-500">Context-aware advice based on transaction history.</p>
            </div>
          </div>

          {/* Messages body */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3.5 scrollbar-thin scrollbar-thumb-slate-800">
            {messages.map((m, idx) => (
              <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-sky-600 text-white rounded-tr-none'
                    : 'bg-slate-800 text-slate-200 border border-slate-800/60 rounded-tl-none shadow-md'
                }`}>
                  {m.text}
                </div>
              </div>
            ))}
            {sendingMessage && (
              <div className="flex justify-start">
                <div className="bg-slate-800 text-slate-400 border border-slate-800/60 rounded-2xl rounded-tl-none px-3.5 py-2 text-xs flex items-center gap-1.5">
                  <div className="w-1.5 h-1.5 bg-slate-450 rounded-full animate-bounce"></div>
                  <div className="w-1.5 h-1.5 bg-slate-450 rounded-full animate-bounce [animation-delay:0.2s]"></div>
                  <div className="w-1.5 h-1.5 bg-slate-450 rounded-full animate-bounce [animation-delay:0.4s]"></div>
                </div>
              </div>
            )}
          </div>

          {/* Form input */}
          <form onSubmit={handleSendMessage} className="p-3 border-t border-slate-800 flex gap-2">
            <input
              type="text"
              placeholder="Ask about your saving rates, top categories..."
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              disabled={sendingMessage}
              className="flex-1 bg-slate-800/40 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
            <button
              type="submit"
              disabled={sendingMessage}
              className="px-4 py-2 bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-md transition-colors"
            >
              Send
            </button>
          </form>
        </div>

      </div>

    </div>
  );
};

export default AIInsights;
