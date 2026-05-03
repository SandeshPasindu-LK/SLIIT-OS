"use client";

import { useEffect, useState, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { Activity, ArrowRight, BookOpen, Briefcase, Dumbbell, Tent, Clock, Target, AlertCircle, Timer, Calendar, CheckSquare, ListTodo, CheckCircle, Trash2, BellRing, Trophy, Zap } from "lucide-react";
import Link from "next/link";
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Tooltip } from 'recharts';

const CATEGORIES = ['Academics', 'Hexasigns', 'Projects', 'Hypertrophy', 'Leisure', 'Sleep'];

const getCategoryColor = (cat: string) => {
  switch (cat) {
    case 'Academics': return 'text-blue-400 bg-blue-500/10 border-blue-500/20';
    case 'Hexasigns': return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20';
    case 'Projects': return 'text-purple-400 bg-purple-500/10 border-purple-500/20';
    case 'Hypertrophy': return 'text-orange-400 bg-orange-500/10 border-orange-500/20';
    case 'Leisure': return 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20';
    default: return 'text-slate-400 bg-slate-500/10 border-slate-500/20';
  }
};

export default function MonkModeDashboard() {
  const [logs, setLogs] = useState<any[]>([]);
  const [assessments, setAssessments] = useState<any[]>([]);
  const [timeBlocks, setTimeBlocks] = useState<any[]>([]); 
  const [todos, setTodos] = useState<any[]>([]);
  
  const [taskName, setTaskName] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const [blockTask, setBlockTask] = useState("");
  const [blockCategory, setBlockCategory] = useState(CATEGORIES[0]);
  const [blockStart, setBlockStart] = useState("");
  const [blockEnd, setBlockEnd] = useState("");

  const [newTodo, setNewTodo] = useState("");
  const [todoCategory, setTodoCategory] = useState(CATEGORIES[0]);

  const [reviewText, setReviewText] = useState("");
  const [hasReviewedToday, setHasReviewedToday] = useState(false);
  const isSunday = new Date().getDay() === 0;

  const notifiedBlocks = useRef<Set<string>>(new Set());

  useEffect(() => {
    fetchData();
    requestNotificationPermission();
    const interval = setInterval(checkNotifications, 60000); 
    return () => clearInterval(interval);
  }, []);

  async function requestNotificationPermission() {
    if ("Notification" in window && Notification.permission !== "granted" && Notification.permission !== "denied") {
      await Notification.requestPermission();
    }
  }

  function checkNotifications() {
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    const now = new Date();
    const currentHour = now.getHours();
    const currentMin = now.getMinutes();

    timeBlocks.forEach(block => {
      if (block.is_completed) return;
      const [startH, startM] = block.start_time.split(':').map(Number);
      const minsUntil = ((startH * 60) + startM) - ((currentHour * 60) + currentMin);

      if (minsUntil === 10 && !notifiedBlocks.current.has(block.id)) {
        new Notification("Upcoming Time Block", { body: `${block.task} starts in 10 minutes. Prepare to pivot.` });
        notifiedBlocks.current.add(block.id);
      }
    });
  }

  async function fetchData() {
    const todayStr = new Date(new Date().getTime() - (new Date().getTimezoneOffset() * 60000)).toISOString().split('T')[0];
    const lastWeek = new Date(); lastWeek.setDate(lastWeek.getDate() - 7);
    const dateString = lastWeek.toISOString().split('T')[0];

    const { data: logData } = await supabase.from('time_logs').select('*').gte('log_date', dateString).order('created_at', { ascending: false });
    if (logData) setLogs(logData);

    const { data: assData } = await supabase.from("assessments").select("*, modules(code)").neq("status", "Submitted").order("due_date", { ascending: true });
    if (assData) setAssessments(assData);

    const { data: blockData } = await supabase.from("daily_blocks").select("*").eq('block_date', todayStr).order("start_time", { ascending: true });
    if (blockData) setTimeBlocks(blockData);

    const { data: todoData } = await supabase.from("action_plan").select("*").order("is_done", { ascending: true }).order("created_at", { ascending: false });
    if (todoData) setTodos(todoData);

    if (isSunday) {
      const { data: revData } = await supabase.from('weekly_reviews').select('*').eq('log_date', todayStr);
      if (revData && revData.length > 0) setHasReviewedToday(true);
    }
  }

  const today = new Date();
  const localToday = new Date(today.getTime() - (today.getTimezoneOffset() * 60000)).toISOString().split('T')[0];
  const todaysLogs = logs.filter(l => l.log_date === localToday);
  const totalLoggedToday = todaysLogs.reduce((sum, log) => sum + parseFloat(log.duration_hours), 0);

  function calculateDuration(start: string, end: string): number {
    if (!start || !end) return 0;
    const [startHours, startMins] = start.split(':').map(Number);
    const [endHours, endMins] = end.split(':').map(Number);
    let startTotal = startHours + (startMins / 60); let endTotal = endHours + (endMins / 60);
    if (endTotal < startTotal) endTotal += 24;
    return Number((endTotal - startTotal).toFixed(2));
  }

  const previewDuration = calculateDuration(startTime, endTime);

  async function handleLogTime(e: React.FormEvent) {
    e.preventDefault();
    if (!taskName || !startTime || !endTime) return;
    setErrorMsg("");
    if (previewDuration <= 0) { setErrorMsg("Invalid time range."); return; }
    if (totalLoggedToday + previewDuration > 24) { setErrorMsg(`Limit Exceeded! You only have ${(24 - totalLoggedToday).toFixed(1)} hours left today.`); return; }
    setIsSubmitting(true);
    await supabase.from('time_logs').insert([{ task_name: taskName.trim(), category, duration_hours: previewDuration, log_date: localToday }]);
    setTaskName(""); setStartTime(""); setEndTime(""); fetchData(); setIsSubmitting(false);
  }

  async function handleAddBlock(e: React.FormEvent) {
    e.preventDefault();
    if (!blockTask || !blockStart || !blockEnd) return;
    await supabase.from("daily_blocks").insert([{ task: blockTask, category: blockCategory, start_time: blockStart, end_time: blockEnd, block_date: localToday }]);
    setBlockTask(""); setBlockStart(""); setBlockEnd(""); fetchData();
  }

  async function toggleBlock(id: string, currentStatus: boolean) {
    await supabase.from("daily_blocks").update({ is_completed: !currentStatus }).eq("id", id); fetchData();
  }

  async function deleteBlock(id: string) {
    await supabase.from("daily_blocks").delete().eq("id", id); fetchData();
  }

 async function handleAddTodo(e: React.FormEvent) {
    e.preventDefault();
    if (!newTodo) return;
    
    const { error } = await supabase.from("action_plan").insert([{ 
      task: newTodo, 
      category: todoCategory 
    }]);
    
    if (error) {
      alert(`Database Error: ${error.message}`);
      console.error("Full error:", error);
    } else {
      setNewTodo(""); 
      fetchData();
    }
  }
  async function toggleTodo(id: string, currentStatus: boolean) {
    await supabase.from("action_plan").update({ is_done: !currentStatus }).eq("id", id); fetchData();
  }

  async function deleteTodo(id: string) {
    await supabase.from("action_plan").delete().eq("id", id); fetchData();
  }

  async function submitSundayReview(e: React.FormEvent) {
    e.preventDefault();
    if (!reviewText) return;
    await supabase.from('weekly_reviews').insert([{ retrospective: reviewText, log_date: localToday }]); setHasReviewedToday(true);
  }

  async function deleteLog(id: string) { await supabase.from('time_logs').delete().eq('id', id); fetchData(); }
  async function markAsSubmitted(id: string) { await supabase.from("assessments").update({ status: "Submitted" }).eq("id", id); fetchData(); }

  function getChartData(timeframe: 'daily' | 'weekly') {
    const dataMap: Record<string, number> = {}; CATEGORIES.forEach(c => dataMap[c] = 0);
    const filteredLogs = logs.filter(log => timeframe === 'daily' ? log.log_date === localToday : true);
    filteredLogs.forEach(log => { if (dataMap[log.category] !== undefined) dataMap[log.category] += parseFloat(log.duration_hours); });
    return CATEGORIES.map(cat => {
      let displayHours = timeframe === 'weekly' ? dataMap[cat] / 7 : dataMap[cat];
      const formattedHours = displayHours % 1 === 0 ? displayHours : displayHours.toFixed(1);
      return { subject: `${cat} (${formattedHours}h)`, hours: displayHours };
    });
  }

  const dailyData = getChartData('daily'); const weeklyData = getChartData('weekly');

  function getDeadlineInfo(dueDateString: string) {
    const due = new Date(dueDateString); const now = new Date();
    const diffDays = Math.ceil((due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays <= 3) return { text: `Due in ${diffDays} Days`, color: "text-orange-400", border: "border-orange-500/50", bg: "bg-orange-950/20" };
    if (diffDays <= 7) return { text: `Due in ${diffDays} Days`, color: "text-yellow-400", border: "border-yellow-500/30", bg: "bg-yellow-950/10" };
    return { text: `Due in ${diffDays} Days`, color: "text-blue-400", border: "border-blue-500/30", bg: "bg-blue-950/10" };
  }

  const uniquePastTasks = Array.from(new Set(logs.map(l => l.task_name)));
  const currentHourMin = `${today.getHours().toString().padStart(2, '0')}:${today.getMinutes().toString().padStart(2, '0')}`;
  
  const totalActionItems = todos.length + timeBlocks.length;
  const completedActionItems = todos.filter(t => t.is_done).length + timeBlocks.filter(b => b.is_completed).length;
  const executionScore = totalActionItems === 0 ? 0 : Math.round((completedActionItems / totalActionItems) * 100);
  const isPerfectDay = totalActionItems > 0 && executionScore === 100;
  const circleRadius = 36; const circleCircumference = 2 * Math.PI * circleRadius;
  const strokeDashoffset = circleCircumference - (executionScore / 100) * circleCircumference;

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-24">
      <div className="border-b border-neutral-800 pb-6 flex justify-between items-end">
        <div>
          <h1 className="text-4xl font-bold tracking-tight">Monk Mode Summary</h1>
          <p className="text-neutral-400 mt-2">Daily synchronization of the Multi-Stack protocol.</p>
        </div>
        <div className="flex items-center gap-2 text-xs font-bold text-neutral-500"><BellRing className="w-4 h-4 text-emerald-500" /> Notifications Active</div>
      </div>

      <div className={`p-6 rounded-2xl border transition-all duration-700 flex flex-col md:flex-row items-center justify-between gap-6 ${isPerfectDay ? 'bg-emerald-950/30 border-emerald-500/50 shadow-[0_0_40px_rgba(16,185,129,0.15)]' : 'bg-neutral-900 border-neutral-800'}`}>
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            {isPerfectDay ? <Trophy className="w-8 h-8 text-emerald-400" /> : <Zap className="w-8 h-8 text-indigo-500" />}
            <h2 className={`text-2xl font-black tracking-tight ${isPerfectDay ? 'text-emerald-400 drop-shadow-[0_0_8px_rgba(16,185,129,0.8)]' : 'text-white'}`}>{isPerfectDay ? 'FLAWLESS EXECUTION' : 'DAILY EXECUTION SCORE'}</h2>
          </div>
          <p className={`text-sm ${isPerfectDay ? 'text-emerald-500/80 font-bold' : 'text-neutral-400'}`}>{isPerfectDay ? "All targets neutralized. Protocol complete." : "Complete Action Plans and Time Blocks to raise your score."}</p>
        </div>
        <div className="flex items-center gap-6">
          <div className="text-right hidden sm:block"><div className={`text-sm font-bold uppercase tracking-widest ${isPerfectDay ? 'text-emerald-500' : 'text-neutral-500'}`}>Objectives</div><div className="text-xl font-bold text-white">{completedActionItems} <span className="text-neutral-600">/ {totalActionItems}</span></div></div>
          <div className="relative w-24 h-24 flex items-center justify-center">
            <svg className="w-full h-full transform -rotate-90">
              <circle cx="48" cy="48" r={circleRadius} stroke="currentColor" strokeWidth="8" fill="transparent" className="text-neutral-800" />
              <circle cx="48" cy="48" r={circleRadius} stroke="currentColor" strokeWidth="8" fill="transparent" className={`transition-all duration-1000 ease-out ${isPerfectDay ? 'text-emerald-400' : 'text-indigo-500'}`} strokeDasharray={circleCircumference} strokeDashoffset={strokeDashoffset} strokeLinecap="round" />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center"><span className={`text-xl font-black ${isPerfectDay ? 'text-emerald-400' : 'text-white'}`}>{executionScore}%</span></div>
          </div>
        </div>
      </div>

      {isSunday && !hasReviewedToday && (
        <div className="bg-indigo-950/30 border border-indigo-500/50 rounded-xl p-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 bg-indigo-500 text-white text-[10px] font-bold px-3 py-1 rounded-bl-lg uppercase tracking-wider">Protocol Locked</div>
          <h2 className="text-xl font-bold text-indigo-400 mb-2 flex items-center gap-2"><CheckSquare className="w-5 h-5" /> Sunday System Review</h2>
          <p className="text-sm text-neutral-300 mb-4">Analyze your Weekly Macro Trend chart below. Write your pivot strategy for Monday.</p>
          <form onSubmit={submitSundayReview} className="flex gap-4">
            <textarea value={reviewText} onChange={(e) => setReviewText(e.target.value)} placeholder="Strategy..." className="w-full bg-neutral-950 border border-indigo-900 rounded-lg p-3 text-sm text-white focus:border-indigo-500 outline-none resize-none h-20" required />
            <button type="submit" className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-6 rounded-lg transition-colors whitespace-nowrap">Commit<br/>Strategy</button>
          </form>
        </div>
      )}

     <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        
        {/* LOG ACTIVITY MODULE */}
        <div className="lg:col-span-1 bg-neutral-900 border border-neutral-800 rounded-xl p-5 flex flex-col h-[400px]">
          <h2 className="text-sm font-bold uppercase tracking-wider text-neutral-400 flex items-center gap-2 mb-4"><Clock className="w-4 h-4 text-emerald-400" /> Log Finalized Activity</h2>
          
          <form onSubmit={handleLogTime} className="space-y-3 mb-6">
            <input type="text" list="task-history" placeholder="What did you do?" value={taskName} onChange={(e) => setTaskName(e.target.value)} className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-2 text-sm outline-none focus:border-emerald-500 transition-colors" required />
            <datalist id="task-history">{uniquePastTasks.map(task => <option key={task} value={task as string} />)}</datalist>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-2 text-sm outline-none focus:border-emerald-500 transition-colors">{CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}</select>
            
            {/* MOBILE FIX: Stacks on phones, side-by-side on desktop */}
            <div className="flex flex-col sm:flex-row gap-2">
              <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="w-full sm:w-1/2 bg-neutral-950 border border-neutral-800 rounded-lg px-2 py-2 text-sm outline-none focus:border-emerald-500 transition-colors [color-scheme:dark]" required />
              <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className="w-full sm:w-1/2 bg-neutral-950 border border-neutral-800 rounded-lg px-2 py-2 text-sm outline-none focus:border-emerald-500 transition-colors [color-scheme:dark]" required />
            </div>

            {/* RESTORED: Auto-calculated hours display */}
            <div className="flex justify-between items-center px-1">
              <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider">Calculated:</span>
              <span className={`text-sm font-bold ${previewDuration > 0 ? 'text-emerald-400' : 'text-neutral-600'}`}>{previewDuration > 0 ? `${previewDuration} hrs` : '--'}</span>
            </div>

            {errorMsg && <p className="text-xs font-bold text-red-500">{errorMsg}</p>}
            <button type="submit" disabled={isSubmitting || totalLoggedToday >= 24 || previewDuration <= 0} className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2 rounded-lg text-sm disabled:opacity-50 mt-2">Save</button>
          </form>
          
          <div className="flex-grow overflow-y-auto space-y-2 pr-1">
            {todaysLogs.map(log => (
              <div key={log.id} className="bg-neutral-950 border border-neutral-800 p-2 rounded-lg flex justify-between items-center group">
                <div><span className="text-[9px] font-bold text-emerald-400 uppercase">{log.category}</span><p className="text-xs text-neutral-300 truncate w-32">{log.task_name}</p></div>
                <div className="flex items-center gap-2"><span className="text-xs font-bold text-white">{log.duration_hours}h</span><button onClick={() => deleteLog(log.id)} className="opacity-0 group-hover:opacity-100 text-red-500 hover:text-red-400">×</button></div>
              </div>
            ))}
          </div>
        </div>

        {/* DAILY BALANCE CHART */}
        <div className="lg:col-span-1 bg-neutral-900 border border-neutral-800 rounded-xl p-5 flex flex-col h-[400px]">
          <h2 className="text-sm font-bold uppercase tracking-wider text-neutral-400 flex items-center justify-between mb-4"><Target className="w-4 h-4 text-blue-400" /> Daily Balance</h2>
          <div className="mb-4"><div className="flex justify-between text-[10px] font-bold mb-1"><span className="text-neutral-400">Capacity</span><span className={totalLoggedToday >= 24 ? "text-red-400" : "text-blue-400"}>{totalLoggedToday.toFixed(1)}/24 hrs</span></div><div className="w-full bg-neutral-950 rounded-full h-1.5"><div className={`h-1.5 rounded-full ${totalLoggedToday >= 24 ? 'bg-red-500' : 'bg-blue-500'}`} style={{ width: `${Math.min((totalLoggedToday / 24) * 100, 100)}%` }}></div></div></div>
          <div className="flex-grow w-full relative -ml-2"><ResponsiveContainer width="100%" height="100%"><RadarChart cx="50%" cy="50%" outerRadius="60%" data={dailyData}><PolarGrid stroke="#333" /><PolarAngleAxis dataKey="subject" tick={{ fill: '#888', fontSize: 10 }} /><PolarRadiusAxis angle={30} domain={[0, 'auto']} tick={false} axisLine={false} /><Radar name="Today" dataKey="hours" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.4} /></RadarChart></ResponsiveContainer></div>
        </div>

        {/* WEEKLY MACRO CHART */}
        <div className="lg:col-span-2 bg-neutral-900 border border-neutral-800 rounded-xl p-5 flex flex-col h-[400px]">
          <h2 className="text-sm font-bold uppercase tracking-wider text-neutral-400 flex items-center gap-2 mb-2"><Activity className="w-4 h-4 text-indigo-400" /> Weekly Macro Trend</h2>
          <div className="flex-grow w-full relative"><ResponsiveContainer width="100%" height="100%"><RadarChart cx="50%" cy="50%" outerRadius="70%" data={weeklyData}><PolarGrid stroke="#333" /><PolarAngleAxis dataKey="subject" tick={{ fill: '#888', fontSize: 11 }} /><PolarRadiusAxis angle={30} domain={[0, 'auto']} tick={false} axisLine={false} /><Radar name="Average" dataKey="hours" stroke="#6366f1" fill="#6366f1" fillOpacity={0.4} /></RadarChart></ResponsiveContainer></div>
        </div>
      </div>

      <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6">
        <h2 className="text-lg font-semibold flex items-center gap-2 mb-6 border-b border-neutral-800 pb-4"><ListTodo className="w-5 h-5 text-indigo-400" /> Active Action Plan</h2>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1">
            <form onSubmit={handleAddTodo} className="space-y-4">
              <input type="text" placeholder="New Task..." value={newTodo} onChange={(e) => setNewTodo(e.target.value)} className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-4 py-2 text-sm outline-none focus:border-indigo-500" required />
              <select value={todoCategory} onChange={(e) => setTodoCategory(e.target.value)} className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-4 py-2 text-sm outline-none focus:border-indigo-500">{CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}</select>
              <button type="submit" className="w-full bg-indigo-600 text-white font-bold py-2 rounded-lg text-sm">Add to Pipeline</button>
            </form>
          </div>
          <div className="lg:col-span-2 space-y-3 max-h-[220px] overflow-y-auto pr-2">
            {todos.map(todo => (
              <div key={todo.id} className="flex items-center justify-between bg-neutral-950 p-3 rounded-lg border border-neutral-800 group hover:border-neutral-700">
                <div className="flex items-center gap-3 cursor-pointer" onClick={() => toggleTodo(todo.id, todo.is_done)}>
                  <div className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${todo.is_done ? 'bg-emerald-500 border-emerald-500' : 'border-neutral-500'}`}>{todo.is_done && <CheckCircle className="w-3.5 h-3.5 text-white" />}</div>
                  <span className={`text-sm ${todo.is_done ? 'text-neutral-600 line-through' : 'text-neutral-200'}`}>{todo.task}</span>
                </div>
                <div className="flex items-center gap-3"><span className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded border ${getCategoryColor(todo.category)}`}>{todo.category}</span><button onClick={() => deleteTodo(todo.id)} className="text-neutral-600 hover:text-red-500 opacity-0 group-hover:opacity-100"><Trash2 className="w-4 h-4" /></button></div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6">
        <h2 className="text-lg font-semibold flex items-center gap-2 mb-6 border-b border-neutral-800 pb-4"><Calendar className="w-5 h-5 text-indigo-400" /> Time Blocks</h2>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1">
            <form onSubmit={handleAddBlock} className="space-y-4">
              <input type="text" placeholder="Schedule Task..." value={blockTask} onChange={(e) => setBlockTask(e.target.value)} className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-4 py-2 text-sm outline-none focus:border-indigo-500" required />
              <select value={blockCategory} onChange={(e) => setBlockCategory(e.target.value)} className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-4 py-2 text-sm outline-none focus:border-indigo-500">{CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}</select>
              <div className="flex gap-2"><input type="time" value={blockStart} onChange={(e) => setBlockStart(e.target.value)} className="w-1/2 bg-neutral-950 border border-neutral-800 rounded-lg p-2 text-sm" required /><input type="time" value={blockEnd} onChange={(e) => setBlockEnd(e.target.value)} className="w-1/2 bg-neutral-950 border border-neutral-800 rounded-lg p-2 text-sm" required /></div>
              <button type="submit" className="w-full bg-indigo-600 text-white font-bold py-2 rounded-lg text-sm">Lock Schedule</button>
            </form>
          </div>
          <div className="lg:col-span-2 space-y-3 max-h-[300px] overflow-y-auto pr-2">
            {timeBlocks.map(block => {
              const isCurrent = currentHourMin >= block.start_time && currentHourMin <= block.end_time;
              return (
                <div key={block.id} className={`flex items-stretch justify-between bg-neutral-950 p-3 rounded-lg border ${isCurrent && !block.is_completed ? 'border-indigo-500 shadow-[0_0_15px_rgba(99,102,241,0.2)]' : 'border-neutral-800'}`}>
                  <div className="flex items-center gap-4">
                    <div className="flex flex-col items-center border-r border-neutral-800 pr-4"><span className="text-sm font-bold text-white">{block.start_time}</span><span className="text-[10px] text-neutral-500">{block.end_time}</span></div>
                    <div className="flex items-center gap-3 cursor-pointer" onClick={() => toggleBlock(block.id, block.is_completed)}>
                      <div className={`w-5 h-5 rounded border flex items-center justify-center ${block.is_completed ? 'bg-emerald-500 border-emerald-500' : 'border-neutral-500'}`}>{block.is_completed && <CheckCircle className="w-3.5 h-3.5 text-white" />}</div>
                      <div className="flex flex-col"><span className={`text-sm font-bold ${block.is_completed ? 'text-neutral-600 line-through' : (isCurrent ? 'text-indigo-400' : 'text-neutral-200')}`}>{block.task}</span><span className={`text-[9px] font-bold uppercase mt-1 w-max px-2 py-0.5 rounded border ${getCategoryColor(block.category)}`}>{block.category}</span></div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3"><button onClick={() => deleteBlock(block.id)} className="text-neutral-600 hover:text-red-500"><Trash2 className="w-4 h-4" /></button></div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}