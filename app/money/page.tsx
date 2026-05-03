"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { DollarSign, PieChart, Target, TrendingUp, Wallet, Edit2, PlusCircle, ArrowDownCircle, ArrowUpCircle, Landmark } from "lucide-react";
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Tooltip } from 'recharts';

const EXPENSE_CATEGORIES = ['Food', 'Transport (NS200)', 'Hexasigns Tools', 'Uni Expenses', 'Leisure', 'Other'];
const INCOME_SOURCES = ['Hexasigns Client', 'Freelance / Side Gig', 'Allowance', 'Other'];

export default function MoneyDashboard() {
  const [expenses, setExpenses] = useState<any[]>([]);
  const [incomeLogs, setIncomeLogs] = useState<any[]>([]);
  const [settings, setSettings] = useState({ monthly_limit: 0, saving_goal: 0, current_saved: 0 });
  
  const [txType, setTxType] = useState<'expense' | 'income'>('expense');
  const [amount, setAmount] = useState(""); const [category, setCategory] = useState(EXPENSE_CATEGORIES[0]); const [source, setSource] = useState(INCOME_SOURCES[0]); const [desc, setDesc] = useState("");
  const [newLimit, setNewLimit] = useState(""); const [savingAmount, setSavingAmount] = useState(""); const [isEditingLimit, setIsEditingLimit] = useState(false);

  useEffect(() => { fetchFinanceData(); }, []);

  async function fetchFinanceData() {
    const date = new Date(); const firstDay = new Date(date.getFullYear(), date.getMonth(), 1).toISOString().split('T')[0];
    const { data: expData } = await supabase.from('expenses').select('*').gte('log_date', firstDay).order('log_date', { ascending: false }); if (expData) setExpenses(expData);
    const { data: incData } = await supabase.from('income_logs').select('*').gte('log_date', firstDay).order('log_date', { ascending: false }); if (incData) setIncomeLogs(incData);

    let { data: setData } = await supabase.from('finance_settings').select('*').eq('id', 1).single();
    if (!setData) { const { data: newSet } = await supabase.from('finance_settings').insert([{ id: 1, monthly_limit: 50000, saving_goal: 100000, current_saved: 0 }]).select().single(); setData = newSet; }
    if (setData) { setSettings(setData); setNewLimit(setData.monthly_limit.toString()); }
  }

  async function handleLogTransaction(e: React.FormEvent) {
    e.preventDefault(); if (!amount) return;
    const today = new Date(); const localDate = new Date(today.getTime() - (today.getTimezoneOffset() * 60000)).toISOString().split('T')[0];
    if (txType === 'expense') await supabase.from('expenses').insert([{ amount: parseFloat(amount), category, description: desc, log_date: localDate }]);
    else await supabase.from('income_logs').insert([{ amount: parseFloat(amount), source, description: desc, log_date: localDate }]);
    setAmount(""); setDesc(""); fetchFinanceData();
  }

  async function handleUpdateLimit(e: React.FormEvent) { e.preventDefault(); if (!newLimit) return; await supabase.from('finance_settings').update({ monthly_limit: parseFloat(newLimit) }).eq('id', 1); setIsEditingLimit(false); fetchFinanceData(); }
  async function handleAddSavings(e: React.FormEvent) { e.preventDefault(); if (!savingAmount) return; await supabase.from('finance_settings').update({ current_saved: Number(settings.current_saved) + Number(savingAmount) }).eq('id', 1); setSavingAmount(""); fetchFinanceData(); }

  const monthlySpent = expenses.reduce((sum, e) => sum + Number(e.amount), 0);
  const monthlyIncome = incomeLogs.reduce((sum, i) => sum + Number(i.amount), 0);
  const netCashFlow = monthlyIncome - monthlySpent;
  const limitPercent = Math.min((monthlySpent / (settings.monthly_limit || 1)) * 100, 100);
  const savingsPercent = Math.min((settings.current_saved / (settings.saving_goal || 1)) * 100, 100);

  const radarData = EXPENSE_CATEGORIES.map(cat => ({ subject: cat, spent: expenses.filter(e => e.category === cat).reduce((sum, e) => sum + Number(e.amount), 0) }));
  const unifiedLedger = [...expenses.map(e => ({ ...e, type: 'expense', label: e.category })), ...incomeLogs.map(i => ({ ...i, type: 'income', label: i.source }))].sort((a, b) => new Date(b.log_date).getTime() - new Date(a.log_date).getTime());

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div className="border-b border-neutral-800 pb-6"><h1 className="text-4xl font-bold tracking-tight">Finance & Hexasigns</h1><p className="text-neutral-400 mt-2">Cash flow, agency revenue, and The 20% Rule capital allocation.</p></div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6 flex flex-col justify-between border-t-2 border-t-blue-500"><div><div className="flex justify-between items-start mb-2"><p className="text-xs font-bold text-neutral-400 uppercase">Total Income</p><ArrowDownCircle className="w-4 h-4 text-blue-500" /></div><h2 className="text-2xl font-black text-white">Rs {monthlyIncome.toLocaleString()}</h2></div><p className="text-[10px] text-neutral-500 mt-4 uppercase font-bold">This Month</p></div>
        <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6 flex flex-col justify-between border-t-2 border-t-emerald-500"><div><div className="flex justify-between items-start mb-2"><p className="text-xs font-bold text-neutral-400 uppercase">Total Spend</p><button onClick={() => setIsEditingLimit(!isEditingLimit)} className="text-neutral-500 hover:text-emerald-400"><Edit2 className="w-3 h-3" /></button></div>{isEditingLimit ? (<form onSubmit={handleUpdateLimit} className="flex gap-2 mt-1"><input type="number" value={newLimit} onChange={(e) => setNewLimit(e.target.value)} className="w-full bg-neutral-950 border border-neutral-700 rounded p-1 text-sm outline-none" /><button type="submit" className="bg-emerald-600 text-white px-2 rounded text-xs font-bold">Save</button></form>) : (<h2 className="text-2xl font-black text-white">Rs {monthlySpent.toLocaleString()}</h2>)}</div><div className="mt-4"><div className="flex justify-between text-[9px] font-bold text-neutral-500 mb-1"><span>{limitPercent.toFixed(1)}% of Limit Used</span></div><div className="w-full bg-neutral-950 rounded-full h-1.5"><div className={`h-1.5 rounded-full ${limitPercent > 90 ? 'bg-red-500' : 'bg-emerald-500'}`} style={{ width: `${limitPercent}%` }}></div></div></div></div>
        <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6 flex flex-col justify-between"><div><div className="flex justify-between items-start mb-2"><p className="text-xs font-bold text-neutral-400 uppercase">Net Cash Flow</p><Landmark className="w-4 h-4 text-emerald-500" /></div><h2 className={`text-2xl font-black ${netCashFlow < 0 ? 'text-red-400' : 'text-white'}`}>{netCashFlow < 0 ? '-' : ''}Rs {Math.abs(netCashFlow).toLocaleString()}</h2></div><p className="text-[10px] text-neutral-500 mt-4 uppercase font-bold">Available to Invest</p></div>
        <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6 flex flex-col justify-between"><div><div className="flex justify-between items-start mb-2"><p className="text-xs font-bold text-neutral-400 uppercase">Capital Reserves</p><Target className="w-4 h-4 text-emerald-500" /></div><h2 className="text-2xl font-black text-white">Rs {settings.current_saved.toLocaleString()}</h2><form onSubmit={handleAddSavings} className="flex gap-2 mt-2"><input type="number" placeholder="+ Add" value={savingAmount} onChange={(e) => setSavingAmount(e.target.value)} className="w-full bg-neutral-950 border border-neutral-800 rounded px-2 py-1 text-xs outline-none" /><button type="submit" className="bg-neutral-800 hover:bg-emerald-600 px-2 rounded text-xs font-bold"><PlusCircle className="w-3 h-3" /></button></form></div><div className="w-full bg-neutral-950 rounded-full h-1.5 mt-3"><div className="h-1.5 rounded-full bg-emerald-500" style={{ width: `${savingsPercent}%` }}></div></div></div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 bg-neutral-900 border border-neutral-800 rounded-xl p-6 h-[380px]"><div className="flex justify-between items-center mb-6"><h2 className="text-sm font-bold uppercase text-neutral-400 flex items-center gap-2"><DollarSign className="w-4 h-4 text-emerald-400" /> Log Activity</h2><div className="flex bg-neutral-950 rounded-lg p-1 border border-neutral-800"><button onClick={() => setTxType('expense')} className={`text-[10px] font-bold px-3 py-1 rounded ${txType === 'expense' ? 'bg-emerald-600 text-white' : 'text-neutral-500'}`}>Expense</button><button onClick={() => setTxType('income')} className={`text-[10px] font-bold px-3 py-1 rounded ${txType === 'income' ? 'bg-blue-600 text-white' : 'text-neutral-500'}`}>Income</button></div></div><form onSubmit={handleLogTransaction} className="space-y-4"><div><label className="block text-[10px] font-bold text-neutral-500 uppercase mb-1">Amount (LKR)</label><input type="number" placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value)} className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-4 py-2 text-sm outline-none" required /></div><div><label className="block text-[10px] font-bold text-neutral-500 uppercase mb-1">{txType === 'expense' ? 'Category' : 'Source'}</label>{txType === 'expense' ? (<select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-4 py-2 text-sm outline-none">{EXPENSE_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}</select>) : (<select value={source} onChange={(e) => setSource(e.target.value)} className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-4 py-2 text-sm outline-none">{INCOME_SOURCES.map(c => <option key={c} value={c}>{c}</option>)}</select>)}</div><div><label className="block text-[10px] font-bold text-neutral-500 uppercase mb-1">Details</label><input type="text" placeholder="Description (Optional)" value={desc} onChange={(e) => setDesc(e.target.value)} className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-4 py-2 text-sm outline-none" /></div><button type="submit" className={`w-full text-white font-bold py-2.5 rounded-lg text-sm mt-2 ${txType === 'expense' ? 'bg-emerald-600' : 'bg-blue-600'}`}>Log {txType === 'expense' ? 'Expense' : 'Income'}</button></form></div>
        <div className="lg:col-span-1 bg-neutral-900 border border-neutral-800 rounded-xl p-6 h-[380px] flex flex-col"><h2 className="text-sm font-bold uppercase text-neutral-400 flex items-center gap-2 mb-2"><PieChart className="w-4 h-4 text-emerald-400" /> Expense Distribution</h2><div className="flex-grow w-full relative -ml-4"><ResponsiveContainer width="100%" height="100%"><RadarChart cx="50%" cy="50%" outerRadius="60%" data={radarData}><PolarGrid stroke="#333" /><PolarAngleAxis dataKey="subject" tick={{ fill: '#888', fontSize: 10 }} /><PolarRadiusAxis angle={30} domain={[0, 'auto']} tick={false} axisLine={false} /><Radar name="Spent" dataKey="spent" stroke="#10b981" fill="#10b981" fillOpacity={0.4} /></RadarChart></ResponsiveContainer></div></div>
        <div className="lg:col-span-1 bg-neutral-900 border border-neutral-800 rounded-xl p-6 h-[380px] flex flex-col"><h2 className="text-sm font-bold uppercase text-neutral-400 flex items-center gap-2 mb-4"><TrendingUp className="w-4 h-4 text-emerald-400" /> Unified Ledger</h2><div className="space-y-2 flex-grow overflow-y-auto pr-1">{unifiedLedger.map((tx, idx) => (<div key={idx} className="bg-neutral-950 border border-neutral-800 p-3 rounded-lg flex justify-between items-center group"><div className="flex items-center gap-3"><div className="flex-shrink-0">{tx.type === 'income' ? <ArrowDownCircle className="w-4 h-4 text-blue-500" /> : <ArrowUpCircle className="w-4 h-4 text-emerald-500" />}</div><div><span className={`text-[9px] font-bold uppercase ${tx.type === 'income' ? 'text-blue-400' : 'text-emerald-400'}`}>{tx.label}</span><p className="text-xs text-neutral-300 truncate w-24">{tx.description || 'System Entry'}</p></div></div><div className="text-right"><p className={`text-sm font-bold ${tx.type === 'income' ? 'text-blue-400' : 'text-white'}`}>{tx.type === 'income' ? '+' : '-'}Rs {tx.amount}</p><p className="text-[9px] text-neutral-500">{tx.log_date}</p></div></div>))}</div></div>
      </div>
    </div>
  );
}