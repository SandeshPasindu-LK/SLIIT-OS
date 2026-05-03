"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Music, Wrench, Clock } from "lucide-react";
import PillarTodos from "@/components/PillarTodos";

export default function HobbyDashboard() {
  const [motoLogs, setMotoLogs] = useState<any[]>([]);
  const [guitarLogs, setGuitarLogs] = useState<any[]>([]);

  const [motoTask, setMotoTask] = useState("Maintenance"); const [motoDesc, setMotoDesc] = useState(""); const [motoCost, setMotoCost] = useState(""); const [motoMileage, setMotoMileage] = useState("");
  const [guitarMins, setGuitarMins] = useState(""); const [guitarTopic, setGuitarTopic] = useState("Song Practice"); const [guitarNotes, setGuitarNotes] = useState("");

  useEffect(() => { fetchHobbyData(); }, []);

  async function fetchHobbyData() {
    const { data: mData } = await supabase.from('motorcycle_logs').select('*').order('log_date', { ascending: false }).limit(10); if (mData) setMotoLogs(mData);
    const { data: gData } = await supabase.from('guitar_logs').select('*').order('log_date', { ascending: false }).limit(10); if (gData) setGuitarLogs(gData);
  }

  async function handleMotoLog(e: React.FormEvent) {
    e.preventDefault(); if (!motoDesc) return;
    const localDate = new Date(new Date().getTime() - (new Date().getTimezoneOffset() * 60000)).toISOString().split('T')[0];
    await supabase.from('motorcycle_logs').insert([{ task_type: motoTask, description: motoDesc, cost: Number(motoCost) || 0, mileage: Number(motoMileage) || null, log_date: localDate }]);
    setMotoDesc(""); setMotoCost(""); setMotoMileage(""); fetchHobbyData();
  }

  async function handleGuitarLog(e: React.FormEvent) {
    e.preventDefault(); if (!guitarMins) return;
    const localDate = new Date(new Date().getTime() - (new Date().getTimezoneOffset() * 60000)).toISOString().split('T')[0];
    await supabase.from('guitar_logs').insert([{ practice_minutes: Number(guitarMins), topic: guitarTopic, notes: guitarNotes, log_date: localDate }]);
    setGuitarMins(""); setGuitarNotes(""); fetchHobbyData();
  }

  const totalMotoSpend = motoLogs.reduce((sum, log) => sum + Number(log.cost), 0);
  const totalGuitarMins = guitarLogs.reduce((sum, log) => sum + Number(log.practice_minutes), 0);

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div className="border-b border-neutral-800 pb-6"><h1 className="text-4xl font-bold tracking-tight">Hobby & Leisure</h1><p className="text-neutral-400 mt-2">Pulsar NS200 Garage & Acoustic Guitar tracking.</p></div>

      <div className="mb-6 h-80"><PillarTodos categories={['Leisure']} /></div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="space-y-6">
          <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6">
            <h2 className="text-lg font-bold flex items-center gap-2 mb-2"><Wrench className="w-5 h-5 text-yellow-500" /> NS200 Garage</h2>
            <div className="flex justify-between items-center text-sm font-bold text-neutral-400 mb-6 border-b border-neutral-800 pb-4"><span>Spend: <span className="text-white">Rs {totalMotoSpend.toLocaleString()}</span></span>{motoLogs.length > 0 && motoLogs.find(l => l.mileage)?.mileage && (<span>Mileage: <span className="text-yellow-400">{motoLogs.find(l => l.mileage).mileage} km</span></span>)}</div>
            <form onSubmit={handleMotoLog} className="space-y-4">
              <div className="flex gap-2"><select value={motoTask} onChange={(e) => setMotoTask(e.target.value)} className="w-1/3 bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-2 text-sm outline-none"><option>Maintenance</option><option>Modification</option><option>Wash</option></select><input type="text" placeholder="Description" value={motoDesc} onChange={(e) => setMotoDesc(e.target.value)} className="w-2/3 bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-2 text-sm outline-none" required /></div>
              <div className="flex gap-2"><input type="number" placeholder="Cost (Rs)" value={motoCost} onChange={(e) => setMotoCost(e.target.value)} className="w-1/2 bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-2 text-sm outline-none" /><input type="number" placeholder="Mileage" value={motoMileage} onChange={(e) => setMotoMileage(e.target.value)} className="w-1/2 bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-2 text-sm outline-none" /></div>
              <button type="submit" className="w-full bg-yellow-600 text-black font-bold py-2 rounded-lg text-sm">Log Garage</button>
            </form>
          </div>
          <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6 h-[300px] flex flex-col">
            <h3 className="text-xs font-bold text-neutral-500 uppercase mb-4 border-b border-neutral-800 pb-2">History</h3>
            <div className="flex-grow overflow-y-auto space-y-2 pr-1">{motoLogs.map(log => (<div key={log.id} className="bg-neutral-950 border border-neutral-800 p-3 rounded-lg flex justify-between items-center"><div><span className="text-[10px] font-bold text-yellow-500 uppercase block">{log.task_type}</span><p className="text-sm text-neutral-200">{log.description}</p></div><div className="text-right">{log.cost > 0 && <p className="text-sm font-bold text-white">Rs {log.cost}</p>}<p className="text-[10px] text-neutral-500">{log.log_date} {log.mileage ? `• ${log.mileage}km` : ''}</p></div></div>))}</div>
          </div>
        </div>
        <div className="space-y-6">
          <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6">
            <h2 className="text-lg font-bold flex items-center gap-2 mb-2"><Music className="w-5 h-5 text-yellow-500" /> Music Room</h2>
            <div className="flex justify-between items-center text-sm font-bold text-neutral-400 mb-6 border-b border-neutral-800 pb-4"><span>Total Practice: <span className="text-white">{(totalGuitarMins / 60).toFixed(1)} hrs</span></span></div>
            <form onSubmit={handleGuitarLog} className="space-y-4">
              <div className="flex gap-2"><input type="number" placeholder="Mins" value={guitarMins} onChange={(e) => setGuitarMins(e.target.value)} className="w-1/4 bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-2 text-sm outline-none" required /><select value={guitarTopic} onChange={(e) => setGuitarTopic(e.target.value)} className="w-3/4 bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-2 text-sm outline-none"><option>Song Practice</option><option>Chords & Scales</option></select></div>
              <input type="text" placeholder="Notes" value={guitarNotes} onChange={(e) => setGuitarNotes(e.target.value)} className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-2 text-sm outline-none" />
              <button type="submit" className="w-full bg-yellow-600 text-black font-bold py-2 rounded-lg text-sm">Log Practice</button>
            </form>
          </div>
          <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6 h-[300px] flex flex-col">
            <h3 className="text-xs font-bold text-neutral-500 uppercase mb-4 border-b border-neutral-800 pb-2">History</h3>
            <div className="flex-grow overflow-y-auto space-y-2 pr-1">{guitarLogs.map(log => (<div key={log.id} className="bg-neutral-950 border border-neutral-800 p-3 rounded-lg flex justify-between items-center"><div className="w-2/3 pr-2"><span className="text-[10px] font-bold text-yellow-500 uppercase block">{log.topic}</span><p className="text-sm text-neutral-200 truncate">{log.notes || 'Routine Practice'}</p></div><div className="text-right"><span className="text-sm font-bold text-white flex items-center justify-end gap-1"><Clock className="w-3 h-3 text-neutral-400" /> {log.practice_minutes}m</span><p className="text-[10px] text-neutral-500">{log.log_date}</p></div></div>))}</div>
          </div>
        </div>
      </div>
    </div>
  );
}