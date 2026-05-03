"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Briefcase, Code, Plus } from "lucide-react";
import PillarTodos from "@/components/PillarTodos";

export default function ProjectsDashboard() {
  const [crmData, setCrmData] = useState<any[]>([]);
  const [sprintData, setSprintData] = useState<any[]>([]);
  const [clientName, setClientName] = useState(""); const [clientValue, setClientValue] = useState(""); const [clientStatus, setClientStatus] = useState("Lead");
  const [taskName, setTaskName] = useState(""); const [taskProject, setTaskProject] = useState("Back2Owner"); const [taskStatus, setTaskStatus] = useState("Backlog");

  useEffect(() => { fetchProjects(); }, []);

  async function fetchProjects() {
    const { data: cData } = await supabase.from('hexasigns_crm').select('*').order('value', { ascending: false }); if (cData) setCrmData(cData);
    const { data: sData } = await supabase.from('sprint_tasks').select('*'); if (sData) setSprintData(sData);
  }

  async function addCrmLead(e: React.FormEvent) {
    e.preventDefault(); if (!clientName) return;
    await supabase.from('hexasigns_crm').insert([{ client_name: clientName, value: Number(clientValue) || 0, status: clientStatus }]);
    setClientName(""); setClientValue(""); fetchProjects();
  }
  async function updateCrmStatus(id: string, newStatus: string) { await supabase.from('hexasigns_crm').update({ status: newStatus }).eq('id', id); fetchProjects(); }

  async function addSprintTask(e: React.FormEvent) {
    e.preventDefault(); if (!taskName) return;
    await supabase.from('sprint_tasks').insert([{ task: taskName, project: taskProject, status: taskStatus }]);
    setTaskName(""); fetchProjects();
  }
  async function updateSprintStatus(id: string, newStatus: string) { await supabase.from('sprint_tasks').update({ status: newStatus }).eq('id', id); fetchProjects(); }

  const crmColumns = ['Lead', 'Pitching', 'Designing', 'Invoiced', 'Paid'];
  const sprintColumns = ['Backlog', 'In Progress', 'Deployed'];

  return (
    <div className="max-w-6xl mx-auto space-y-12">
      <div className="border-b border-neutral-800 pb-6">
        <h1 className="text-4xl font-bold tracking-tight">Projects & CRM</h1>
        <p className="text-neutral-400 mt-2">Hexasigns Client Pipeline & Software Engineering Sprints.</p>
      </div>

      <div className="mb-8 h-80"><PillarTodos categories={['Hexasigns', 'Projects']} /></div>

      <div>
        <div className="flex justify-between items-center mb-6"><h2 className="text-xl font-bold flex items-center gap-2"><Briefcase className="w-5 h-5 text-purple-500" /> Hexasigns CRM</h2>
          <form onSubmit={addCrmLead} className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto mt-4 sm:mt-0">
            <input type="text" placeholder="Client Name" value={clientName} onChange={(e) => setClientName(e.target.value)} className="bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-1 text-sm outline-none" required />
            <input type="number" placeholder="Value (Rs)" value={clientValue} onChange={(e) => setClientValue(e.target.value)} className="bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-1 text-sm w-28 outline-none" />
            <select value={clientStatus} onChange={(e) => setClientStatus(e.target.value)} className="bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-1 text-sm outline-none">{crmColumns.map(c => <option key={c} value={c}>{c}</option>)}</select>
            <button type="submit" className="bg-purple-600 text-white px-3 py-1 rounded-lg text-sm font-bold"><Plus className="w-4 h-4" /></button>
          </form>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {crmColumns.map(col => (
            <div key={col} className="bg-neutral-900 border border-neutral-800 rounded-xl p-4 min-h-[250px]"><h3 className="text-xs font-bold text-neutral-500 uppercase mb-4 border-b border-neutral-800 pb-2">{col}</h3>
              <div className="space-y-3">{crmData.filter(c => c.status === col).map(client => (
                <div key={client.id} className="bg-neutral-950 border border-neutral-800 rounded-lg p-3 group">
                  <h4 className="text-sm font-bold text-white">{client.client_name}</h4><p className="text-[10px] text-purple-400 font-bold mt-1">Rs {client.value.toLocaleString()}</p>
                  <select onChange={(e) => updateCrmStatus(client.id, e.target.value)} value={client.status} className="mt-3 w-full bg-neutral-900 border border-neutral-800 text-[10px] rounded p-1 text-neutral-400 outline-none opacity-0 group-hover:opacity-100">{crmColumns.map(c => <option key={c} value={c}>Move to {c}</option>)}</select>
                </div>
              ))}</div></div>
          ))}
        </div>
      </div>

      <div>
        <div className="flex justify-between items-center mb-6 pt-6 border-t border-neutral-800"><h2 className="text-xl font-bold flex items-center gap-2"><Code className="w-5 h-5 text-blue-500" /> Sprint Board</h2>
          <form onSubmit={addSprintTask} className="flex gap-2">
            <select value={taskProject} onChange={(e) => setTaskProject(e.target.value)} className="bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-1 text-sm outline-none"><option>Back2Owner</option><option>SLIIT OS</option></select>
            <input type="text" placeholder="Task..." value={taskName} onChange={(e) => setTaskName(e.target.value)} className="bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-1 text-sm w-64 outline-none" required />
            <button type="submit" className="bg-blue-600 text-white px-3 py-1 rounded-lg text-sm font-bold"><Plus className="w-4 h-4" /></button>
          </form>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {sprintColumns.map(col => (
            <div key={col} className="bg-neutral-900 border border-neutral-800 rounded-xl p-4 min-h-[250px]"><h3 className="text-xs font-bold text-neutral-500 uppercase mb-4 border-b border-neutral-800 pb-2">{col}</h3>
              <div className="space-y-3">{sprintData.filter(s => s.status === col).map(task => (
                <div key={task.id} className="bg-neutral-950 border border-neutral-800 rounded-lg p-3 group">
                  <span className="text-[9px] font-bold text-blue-400 uppercase bg-blue-900/20 px-1.5 py-0.5 rounded">{task.project}</span><h4 className="text-sm text-neutral-200 mt-2">{task.task}</h4>
                  <select onChange={(e) => updateSprintStatus(task.id, e.target.value)} value={task.status} className="mt-3 w-full bg-neutral-900 border border-neutral-800 text-[10px] rounded p-1 text-neutral-400 outline-none opacity-0 group-hover:opacity-100">{sprintColumns.map(c => <option key={c} value={c}>Move to {c}</option>)}</select>
                </div>
              ))}</div></div>
          ))}
        </div>
      </div>
    </div>
  );
}