"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Dumbbell, Flame, Scale, Activity } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import PillarTodos from "@/components/PillarTodos";

export default function FitnessDashboard() {
  const [macros, setMacros] = useState({ protein_g: 0, calories: 0, id: null });
  const [weightLogs, setWeightLogs] = useState<any[]>([]);
  const [repLogs, setRepLogs] = useState<any[]>([]);
  const [exerciseList, setExerciseList] = useState<string[]>([]);

  const [addProtein, setAddProtein] = useState(""); const [addCals, setAddCals] = useState(""); const [newWeight, setNewWeight] = useState("");
  const [exercise, setExercise] = useState(""); const [prWeight, setPrWeight] = useState(""); const [prReps, setPrReps] = useState("");
  const [isAddingNewExercise, setIsAddingNewExercise] = useState(false); const [newExerciseName, setNewExerciseName] = useState("");
  const [chartExercise, setChartExercise] = useState("");

  const PROTEIN_GOAL = 120; const CALORIE_GOAL = 2800;

  useEffect(() => { fetchFitnessData(); }, []);

  async function fetchFitnessData() {
    const today = new Date(); const localDate = new Date(today.getTime() - (today.getTimezoneOffset() * 60000)).toISOString().split('T')[0];
    let { data: macroData } = await supabase.from('fitness_macros').select('*').eq('log_date', localDate).single();
    if (!macroData) { const { data: newMacro } = await supabase.from('fitness_macros').insert([{ log_date: localDate }]).select().single(); macroData = newMacro; }
    if (macroData) setMacros(macroData);

    const { data: wData } = await supabase.from('fitness_weight').select('*').order('log_date', { ascending: false }).limit(30); if (wData) setWeightLogs(wData);
    const { data: rData } = await supabase.from('fitness_reps').select('*').order('log_date', { ascending: false }).limit(50);
    if (rData) { setRepLogs(rData); if (rData.length > 0 && !chartExercise) setChartExercise(rData[0].exercise); }

    const { data: exData } = await supabase.from('fitness_exercises').select('name').order('name');
    if (exData) { const names = exData.map(e => e.name); setExerciseList(names); if (names.length > 0 && !exercise) setExercise(names[0]); }
  }

  async function logMacros(e: React.FormEvent) { e.preventDefault(); await supabase.from('fitness_macros').update({ protein_g: macros.protein_g + Number(addProtein), calories: macros.calories + Number(addCals) }).eq('id', macros.id); setAddProtein(""); setAddCals(""); fetchFitnessData(); }
  async function logWeight(e: React.FormEvent) { e.preventDefault(); await supabase.from('fitness_weight').insert([{ weight_kg: Number(newWeight) }]); setNewWeight(""); fetchFitnessData(); }
  async function logPR(e: React.FormEvent) {
    e.preventDefault(); let targetExercise = exercise;
    if (isAddingNewExercise) {
      if (!newExerciseName) return; const formattedName = newExerciseName.trim();
      const { error } = await supabase.from('fitness_exercises').insert([{ name: formattedName }]);
      if (!error) { targetExercise = formattedName; setIsAddingNewExercise(false); setNewExerciseName(""); } else return;
    }
    if (!targetExercise) return;
    await supabase.from('fitness_reps').insert([{ exercise: targetExercise, weight_kg: Number(prWeight), reps: Number(prReps) }]);
    setPrWeight(""); setPrReps(""); setExercise(targetExercise); fetchFitnessData();
  }

  const proteinPercent = Math.min((macros.protein_g / PROTEIN_GOAL) * 100, 100); const calPercent = Math.min((macros.calories / CALORIE_GOAL) * 100, 100);
  const uniqueChartExercises = Array.from(new Set(repLogs.map(l => l.exercise)));
  const weightChartData = [...weightLogs].reverse().map(l => ({ date: l.log_date.substring(5), weight: Number(l.weight_kg) }));
  const repChartData = [...repLogs].filter(l => l.exercise === chartExercise).reverse().map(l => ({ date: l.log_date.substring(5), weight: Number(l.weight_kg), reps: Number(l.reps) }));

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div className="border-b border-neutral-800 pb-6"><h1 className="text-4xl font-bold tracking-tight">Fitness Protocol</h1><p className="text-neutral-400 mt-2">Hypertrophy tracking and daily nutrition execution.</p></div>
      
      <div className="mb-6 h-80"><PillarTodos categories={['Hypertrophy']} /></div>

      <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6"><h2 className="text-lg font-bold flex items-center gap-2 mb-6"><Flame className="w-5 h-5 text-orange-500" /> Today's Nutrition</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-6">
          <div><div className="flex justify-between items-end mb-2"><span className="text-sm font-bold text-neutral-400 uppercase">Protein</span><span className="text-xl font-black text-white">{macros.protein_g}g <span className="text-xs text-neutral-500">/ {PROTEIN_GOAL}g</span></span></div><div className="w-full bg-neutral-950 rounded-full h-2"><div className="h-2 rounded-full bg-orange-500" style={{ width: `${proteinPercent}%` }}></div></div></div>
          <div><div className="flex justify-between items-end mb-2"><span className="text-sm font-bold text-neutral-400 uppercase">Calories</span><span className="text-xl font-black text-white">{macros.calories} <span className="text-xs text-neutral-500">/ {CALORIE_GOAL} kcal</span></span></div><div className="w-full bg-neutral-950 rounded-full h-2"><div className="h-2 rounded-full bg-yellow-500" style={{ width: `${calPercent}%` }}></div></div></div>
        </div>
        <form onSubmit={logMacros} className="flex gap-2"><input type="number" placeholder="+ Protein (g)" value={addProtein} onChange={(e) => setAddProtein(e.target.value)} className="w-1/3 bg-neutral-950 border border-neutral-800 rounded-lg px-4 py-2 text-sm outline-none" /><input type="number" placeholder="+ Calories" value={addCals} onChange={(e) => setAddCals(e.target.value)} className="w-1/3 bg-neutral-950 border border-neutral-800 rounded-lg px-4 py-2 text-sm outline-none" /><button type="submit" className="w-1/3 bg-orange-600 text-white font-bold py-2 rounded-lg text-sm">Log Meal</button></form>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6 flex flex-col h-[350px]"><div className="flex justify-between items-center mb-4"><h2 className="text-sm font-bold uppercase text-neutral-400 flex items-center gap-2"><Dumbbell className="w-4 h-4 text-orange-400" /> Progression Log</h2><button onClick={() => setIsAddingNewExercise(!isAddingNewExercise)} className={`text-[10px] font-bold px-2 py-1 rounded ${isAddingNewExercise ? 'bg-neutral-800' : 'bg-orange-500/20 text-orange-400'}`}>{isAddingNewExercise ? 'Cancel' : '+ New'}</button></div><form onSubmit={logPR} className="flex gap-2 mb-6">{isAddingNewExercise ? (<input type="text" placeholder="Register New..." value={newExerciseName} onChange={(e) => setNewExerciseName(e.target.value)} className="w-2/5 bg-neutral-950 border border-orange-500/50 rounded-lg px-3 py-2 text-sm text-orange-400 outline-none" required autoFocus/>) : (<select value={exercise} onChange={(e) => setExercise(e.target.value)} className="w-2/5 bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-2 text-sm outline-none">{exerciseList.map(ex => <option key={ex} value={ex}>{ex}</option>)}</select>)}<input type="number" step="0.5" placeholder="kg" value={prWeight} onChange={(e) => setPrWeight(e.target.value)} className="w-1/5 bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-2 text-sm outline-none" required /><input type="number" placeholder="reps" value={prReps} onChange={(e) => setPrReps(e.target.value)} className="w-1/5 bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-2 text-sm outline-none" required /><button type="submit" className="w-1/5 bg-orange-600 text-white font-bold rounded-lg text-sm">+</button></form><div className="space-y-2 flex-grow overflow-y-auto pr-1">{repLogs.slice(0, 10).map(log => (<div key={log.id} className="bg-neutral-950 border border-neutral-800 p-3 rounded-lg flex justify-between items-center"><span className="text-sm font-bold text-white truncate pr-2">{log.exercise}</span><div className="text-right"><span className="text-sm font-bold text-orange-400">{log.weight_kg}kg × {log.reps}</span><p className="text-[9px] text-neutral-500">{log.log_date}</p></div></div>))}</div></div>
        <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6 flex flex-col h-[350px]"><h2 className="text-sm font-bold uppercase text-neutral-400 flex items-center gap-2 mb-4"><Scale className="w-4 h-4 text-orange-400" /> Bodyweight Log</h2><form onSubmit={logWeight} className="flex gap-2 mb-6"><input type="number" step="0.1" placeholder="Current Weight (kg)" value={newWeight} onChange={(e) => setNewWeight(e.target.value)} className="flex-grow bg-neutral-950 border border-neutral-800 rounded-lg px-4 py-2 text-sm outline-none" required /><button type="submit" className="bg-neutral-800 px-6 font-bold rounded-lg text-sm">Log</button></form><div className="space-y-2 flex-grow overflow-y-auto pr-1">{weightLogs.slice(0, 10).map(log => (<div key={log.id} className="bg-neutral-950 border border-neutral-800 p-3 rounded-lg flex justify-between items-center"><span className="text-sm font-bold text-white">{log.weight_kg} kg</span><span className="text-[10px] text-neutral-500">{log.log_date}</span></div>))}</div></div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
        <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6 h-[400px] flex flex-col"><div className="flex justify-between items-center mb-4"><h2 className="text-sm font-bold uppercase text-neutral-400 flex items-center gap-2"><Activity className="w-4 h-4 text-orange-400" /> Overload Trend</h2><select value={chartExercise} onChange={(e) => setChartExercise(e.target.value)} className="bg-neutral-950 border border-neutral-800 rounded p-1 text-xs outline-none">{uniqueChartExercises.map(ex => <option key={ex} value={ex as string}>{ex as string}</option>)}</select></div><div className="flex-grow w-full relative -ml-4"><ResponsiveContainer width="100%" height="100%"><LineChart data={repChartData}><CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} /><XAxis dataKey="date" stroke="#666" tick={{fontSize: 10}} /><YAxis stroke="#666" tick={{fontSize: 10}} domain={['dataMin - 5', 'dataMax + 5']} /><Line type="monotone" dataKey="weight" stroke="#f97316" strokeWidth={3} dot={{r: 4}} activeDot={{r: 6}} /></LineChart></ResponsiveContainer></div></div>
        <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6 h-[400px] flex flex-col"><div className="flex justify-between items-center mb-4"><h2 className="text-sm font-bold uppercase text-neutral-400 flex items-center gap-2"><Scale className="w-4 h-4 text-orange-400" /> Mass Trajectory</h2></div><div className="flex-grow w-full relative -ml-4"><ResponsiveContainer width="100%" height="100%"><LineChart data={weightChartData}><CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} /><XAxis dataKey="date" stroke="#666" tick={{fontSize: 10}} /><YAxis stroke="#666" tick={{fontSize: 10}} domain={['dataMin - 2', 'dataMax + 2']} /><Line type="monotone" dataKey="weight" stroke="#eab308" strokeWidth={3} dot={{r: 4}} activeDot={{r: 6}} /></LineChart></ResponsiveContainer></div></div>
      </div>
    </div>
  );
}