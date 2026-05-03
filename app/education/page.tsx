"use client";

import PillarTodos from "@/components/PillarTodos";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { AlertCircle, CheckCircle, Clock, Plus, Calendar, Target, ListTodo, Upload, Users, Layers, Trash2, Timer } from "lucide-react";

interface ClassSession {
  group: string;
  day: string;
  startTime: string; 
  endTime: string;   
  module: string;
  type: string;
}

export default function Dashboard() {
  const [modules, setModules] = useState<any[]>([]);
  const [assessments, setAssessments] = useState<any[]>([]);
  const [weakTopics, setWeakTopics] = useState<any[]>([]);
  const [targets, setTargets] = useState<any[]>([]);
  const [todos, setTodos] = useState<any[]>([]);

  const [newTask, setNewTask] = useState("");
  const [newModuleId, setNewModuleId] = useState("");
  const [newType, setNewType] = useState("Lab");
  const [newDate, setNewDate] = useState("");
  const [newTodo, setNewTodo] = useState("");

  const DAYS_OF_WEEK = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

  // Timetable Engine States
  const [uploadedSchedule, setUploadedSchedule] = useState<ClassSession[]>([]);
  const [techGroups, setTechGroups] = useState<string[]>([]);
  const [eacGroups, setEacGroups] = useState<string[]>([]);
  const [viewingTech, setViewingTech] = useState<string>("");
  const [viewingEAC, setViewingEAC] = useState<string>("");
  const [syncGroupA, setSyncGroupA] = useState<string>("");
  const [syncGroupB, setSyncGroupB] = useState<string>("");
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    const { data: modData } = await supabase.from("modules").select("*");
    if (modData) { setModules(modData); if (modData.length > 0) setNewModuleId(modData[0].id); }
    
    const { data: assData } = await supabase.from("assessments").select("*, modules(code)").neq("status", "Submitted").order("due_date", { ascending: true });
    if (assData) setAssessments(assData);
    
    const { data: topicData } = await supabase.from("knowledge_matrix").select("*, modules(code)").eq("mastery_level", "Weak");
    if (topicData) setWeakTopics(topicData);
    
    const { data: targetData } = await supabase.from("semester_targets").select("*").order("is_achieved", { ascending: true });
    if (targetData) setTargets(targetData);
    
    const { data: todoData } = await supabase.from("action_plan").select("*").order("is_done", { ascending: true });
    if (todoData) setTodos(todoData);

    const { data: classData } = await supabase.from("weekly_classes").select("*");
    if (classData) {
      const formattedClasses = classData.map(c => ({
        group: c.group_name,
        day: c.day,
        startTime: c.start_time,
        endTime: c.end_time,
        module: c.module,
        type: c.class_type
      }));
      setUploadedSchedule(formattedClasses);
      
      const allGroupsFound = Array.from(new Set(formattedClasses.map(c => c.group)));
      const tech = allGroupsFound.filter(g => !g.startsWith("EAC")).sort();
      const eac = allGroupsFound.filter(g => g.startsWith("EAC")).sort();
      
      setTechGroups(tech);
      setEacGroups(eac);
      
      if (tech.length > 0) {
        setViewingTech(tech[0]);
        setSyncGroupA(tech[0]);
        if (tech.length > 1) setSyncGroupB(tech[1]);
      }
      if (eac.length > 0) {
        setViewingEAC(eac[0]);
      }
    }
  }

  async function handleAddAssessment(e: React.FormEvent) {
    e.preventDefault();
    if (!newTask || !newDate || !newModuleId) return;
    await supabase.from("assessments").insert([{ task_name: newTask, module_id: newModuleId, type: newType, due_date: new Date(newDate).toISOString(), status: "Not Started" }]);
    setNewTask(""); setNewDate(""); fetchData();
  }

  function setQuickDate(daysToAdd: number) {
    const d = new Date();
    d.setDate(d.getDate() + daysToAdd);
    const localDate = new Date(d.getTime() - (d.getTimezoneOffset() * 60000)).toISOString().split('T')[0];
    setNewDate(localDate);
  }

  async function handleAddTodo(e: React.FormEvent) {
    e.preventDefault();
    if (!newTodo) return;
    await supabase.from("action_plan").insert([{ task: newTodo }]);
    setNewTodo(""); fetchData();
  }

  async function toggleTodo(id: string, currentStatus: boolean) {
    await supabase.from("action_plan").update({ is_done: !currentStatus }).eq("id", id);
    fetchData();
  }

  async function markAsSubmitted(id: string) {
    await supabase.from("assessments").update({ status: "Submitted" }).eq("id", id);
    fetchData();
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploading(true);

    const reader = new FileReader();
    reader.onload = async (event) => {
      const text = event.target?.result as string;
      const rows = text.split('\n').map(row => row.trim()).filter(row => row);
      const dbPayload = [];

      for (let i = 1; i < rows.length; i++) {
        const cols = rows[i].split(',');
        if (cols.length >= 6) {
          dbPayload.push({
            group_name: cols[0].trim(),
            day: cols[1].trim(),
            start_time: cols[2].trim(),
            end_time: cols[3].trim(),
            module: cols[4].trim(),
            class_type: cols[5].trim()
          });
        }
      }

      const { error } = await supabase.from("weekly_classes").insert(dbPayload);
      if (!error) fetchData();
      else { alert("Error saving timetable to database."); console.error(error); }
      setIsUploading(false);
    };
    reader.readAsText(file);
  }

  async function clearScheduleData() {
    const confirmClear = window.confirm("Are you sure you want to delete this week's timetable from the cloud?");
    if (!confirmClear) return;
    await supabase.from("weekly_classes").delete().neq("group_name", "");
    setUploadedSchedule([]);
    setTechGroups([]);
    setEacGroups([]);
    setViewingTech("");
    setViewingEAC("");
    setSyncGroupA("");
    setSyncGroupB("");
  }

  function getSharedLectures(groupA: string, groupB: string) {
    const classesA = uploadedSchedule.filter(c => c.group === groupA && !c.module.includes("IT1180") && !c.group.includes("EAC"));
    const classesB = uploadedSchedule.filter(c => c.group === groupB && !c.module.includes("IT1180") && !c.group.includes("EAC"));
    const rawOverlaps = classesA.filter(a => classesB.some(b => a.day === b.day && a.startTime === b.startTime && a.module === b.module));

    const uniqueMap = new Map();
    rawOverlaps.forEach(item => {
      const uniqueKey = `${item.day}-${item.startTime}-${item.module}`;
      if (!uniqueMap.has(uniqueKey)) uniqueMap.set(uniqueKey, item);
    });

    const uniqueOverlaps = Array.from(uniqueMap.values());
    const dayOrder: Record<string, number> = { "Monday": 1, "Tuesday": 2, "Wednesday": 3, "Thursday": 4, "Friday": 5 };
    
    return uniqueOverlaps.sort((a, b) => {
      if (dayOrder[a.day] !== dayOrder[b.day]) return dayOrder[a.day] - dayOrder[b.day];
      return a.startTime.localeCompare(b.startTime);
    });
  }

  function getDeadlineInfo(dueDateString: string) {
    const due = new Date(dueDateString);
    const now = new Date();
    const diffTime = due.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) return { text: `${Math.abs(diffDays)} Days Overdue`, color: "text-red-500", border: "border-red-500/50", bg: "bg-red-950/20" };
    if (diffDays === 0) return { text: "Due Today", color: "text-red-400", border: "border-red-400/50", bg: "bg-red-950/20" };
    if (diffDays <= 3) return { text: `Due in ${diffDays} Days`, color: "text-orange-400", border: "border-orange-500/50", bg: "bg-orange-950/20" };
    if (diffDays <= 7) return { text: `Due in ${diffDays} Days`, color: "text-yellow-400", border: "border-yellow-500/30", bg: "bg-yellow-950/10" };
    return { text: `Due in ${diffDays} Days`, color: "text-blue-400", border: "border-blue-500/30", bg: "bg-blue-950/10" };
  }

  function getModuleDisplayName(code: string) {
    const foundModule = modules.find(m => m.code === code);
    if (foundModule && foundModule.name) {
      return `${code} - ${foundModule.name}`;
    }
    return code;
  }

  return (
    <div className="min-h-screen bg-neutral-950 text-white p-8 font-sans pb-20">
      <div className="max-w-6xl mx-auto space-y-8">
        
        {/* Header & Targets */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end border-b border-neutral-800 pb-6 gap-6">
          <div>
            <h1 className="text-4xl font-bold tracking-tight">SLIIT Command Center</h1>
            <p className="text-neutral-400 mt-2">Semester 1 Executive Dashboard</p>
          </div>
          <div className="bg-blue-950/30 border border-blue-900/50 rounded-xl p-4 w-full md:w-1/2">
            <h2 className="text-sm font-bold text-blue-400 flex items-center gap-2 mb-2 uppercase tracking-wider">
              <Target className="w-4 h-4" /> Semester Targets
            </h2>
            <ul className="space-y-1">
              {targets.map(target => (
                <li key={target.id} className={`text-sm flex items-start gap-2 ${target.is_achieved ? 'text-neutral-500 line-through' : 'text-neutral-200'}`}>
                  <span className="text-blue-500 mt-0.5">•</span> {target.target_text}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Action Plan & Quick Add Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Action Plan */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6 flex flex-col h-full">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2"><ListTodo className="w-5 h-5 text-emerald-500" /> Action Plan</h2>
            <div className="flex-grow space-y-2 overflow-y-auto max-h-[200px] mb-4 pr-2">
              {todos.map(todo => (
                <div key={todo.id} className="flex items-center gap-3 bg-neutral-950 p-3 rounded-lg border border-neutral-800 cursor-pointer hover:border-emerald-500/50 transition-colors" onClick={() => toggleTodo(todo.id, todo.is_done)}>
                  <div className={`w-4 h-4 rounded border flex items-center justify-center flex-shrink-0 ${todo.is_done ? 'bg-emerald-500 border-emerald-500' : 'border-neutral-500'}`}>
                    {todo.is_done && <CheckCircle className="w-3 h-3 text-white" />}
                  </div>
                  <span className={`text-sm ${todo.is_done ? 'text-neutral-500 line-through' : 'text-neutral-200'}`}>{todo.task}</span>
                </div>
              ))}
            </div>
            <form onSubmit={handleAddTodo} className="mt-auto flex gap-2">
              <input type="text" value={newTodo} onChange={(e) => setNewTodo(e.target.value)} placeholder="Add to-do..." className="flex-grow bg-neutral-950 border border-neutral-800 rounded-lg px-4 py-2 text-sm focus:border-emerald-500 outline-none transition-colors" />
              <button type="submit" className="bg-emerald-600 hover:bg-emerald-500 text-white px-4 rounded-lg text-sm font-bold transition-colors">+</button>
            </form>
          </div>

          {/* REDESIGNED: Add to Submissions */}
          <div className="lg:col-span-2 bg-neutral-900 border border-neutral-800 rounded-xl p-6">
             <h2 className="text-lg font-semibold mb-6 flex items-center gap-2 border-b border-neutral-800 pb-3">
               <Plus className="w-5 h-5 text-blue-500" /> Log Assessment
             </h2>
             
              <form onSubmit={handleAddAssessment} className="space-y-5">
                {/* Row 1: Task Name */}
                <div>
                  <label className="block text-xs font-bold text-neutral-400 mb-1.5 uppercase tracking-wider">Task Name</label>
                  <input type="text" value={newTask} onChange={(e) => setNewTask(e.target.value)} placeholder="e.g. Lab 2 Submission" className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-4 py-2.5 text-sm focus:border-blue-500 outline-none transition-colors" required />
                </div>
                
                {/* Row 2: Module, Type, Date */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-neutral-400 mb-1.5 uppercase tracking-wider">Module</label>
                    <select value={newModuleId} onChange={(e) => setNewModuleId(e.target.value)} className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-4 py-2.5 text-sm focus:border-blue-500 outline-none transition-colors">
                      {modules.map(mod => (<option key={mod.id} value={mod.id}>{mod.code}</option>))}
                    </select>
                  </div>
                  
                  <div>
                    <label className="block text-xs font-bold text-neutral-400 mb-1.5 uppercase tracking-wider">Type</label>
                    <select value={newType} onChange={(e) => setNewType(e.target.value)} className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-4 py-2.5 text-sm focus:border-blue-500 outline-none transition-colors">
                      <option>Lab</option><option>Tutorial</option><option>Mid-Term</option><option>Final</option><option>Project</option>
                    </select>
                  </div>
                  
                  <div>
                    <div className="flex justify-between items-center mb-1.5">
                      <label className="block text-xs font-bold text-neutral-400 uppercase tracking-wider">Deadline</label>
                      <div className="flex gap-1">
                        <button type="button" onClick={() => setQuickDate(0)} className="text-[10px] font-bold bg-neutral-800 hover:bg-neutral-700 text-neutral-300 px-2 py-0.5 rounded transition-colors">Today</button>
                        <button type="button" onClick={() => setQuickDate(1)} className="text-[10px] font-bold bg-neutral-800 hover:bg-neutral-700 text-neutral-300 px-2 py-0.5 rounded transition-colors">Tmrw</button>
                        <button type="button" onClick={() => setQuickDate(7)} className="text-[10px] font-bold bg-neutral-800 hover:bg-neutral-700 text-neutral-300 px-2 py-0.5 rounded transition-colors">+1W</button>
                      </div>
                    </div>
                    {/* Note: [color-scheme:dark] ensures the browser's native popup calendar is dark mode */}
                    <input type="date" value={newDate} onChange={(e) => setNewDate(e.target.value)} className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-4 py-2.5 text-sm focus:border-blue-500 outline-none transition-colors [color-scheme:dark]" required />
                  </div>
                </div>

                {/* Row 3: Submit Button */}
                <div className="flex justify-end pt-2">
                  <button type="submit" className="bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-lg px-8 py-2.5 text-sm transition-colors shadow-lg shadow-blue-900/20">
                    Add to Pipeline
                  </button>
                </div>
              </form>
          </div>
        </div>

        {/* Active Submission Pipeline */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6 mt-8">
          <div className="flex justify-between items-end mb-6 border-b border-neutral-800 pb-4">
            <div>
              <h2 className="text-xl font-semibold flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-orange-500" />
                Active Deadline Pipeline
              </h2>
              <p className="text-sm text-neutral-400 mt-1">Track and eliminate pending university tasks.</p>
            </div>
            <div className="text-sm font-bold text-neutral-500 bg-neutral-950 px-3 py-1 rounded-lg border border-neutral-800">
              {assessments.length} Pending
            </div>
          </div>

          {assessments.length === 0 ? (
            <div className="text-center py-10 text-neutral-500 border-2 border-dashed border-neutral-800 rounded-lg flex flex-col items-center">
              <CheckCircle className="w-8 h-8 mb-2 opacity-50" />
              <p>Pipeline clear. Excellent work.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {assessments.map((task) => {
                const deadline = getDeadlineInfo(task.due_date);
                return (
                  <div key={task.id} className={`flex flex-col justify-between p-5 rounded-xl border ${deadline.border} ${deadline.bg} relative overflow-hidden group`}>
                    <div className="absolute top-0 right-0 bg-neutral-950/50 backdrop-blur-sm px-3 py-1 rounded-bl-lg border-b border-l border-neutral-800/50 flex items-center gap-1">
                      <Timer className={`w-3 h-3 ${deadline.color}`} />
                      <span className={`text-[10px] font-bold uppercase tracking-wider ${deadline.color}`}>{deadline.text}</span>
                    </div>

                    <div className="mt-2">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-[10px] font-bold text-neutral-300 bg-neutral-800 px-2 py-0.5 rounded">{task.modules.code}</span>
                        <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider">{task.type}</span>
                      </div>
                      <h3 className="text-lg font-bold text-white mb-1">{task.task_name}</h3>
                      <p className="text-xs text-neutral-400 font-medium flex items-center gap-1">
                        <Calendar className="w-3 h-3" /> {new Date(task.due_date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
                      </p>
                    </div>

                    <button 
                      onClick={() => markAsSubmitted(task.id)}
                      className="mt-6 w-full opacity-0 group-hover:opacity-100 transition-all text-sm font-bold bg-green-600/20 text-green-400 border border-green-500/50 hover:bg-green-600 hover:text-white py-2 rounded-lg"
                    >
                      Mark Completed ✓
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Dynamic Timetable Engine */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6 mt-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4 border-b border-neutral-800 pb-6">
            <div>
              <h2 className="text-xl font-semibold flex items-center gap-2"><Calendar className="w-5 h-5 text-purple-500" /> Cloud Timetable Engine</h2>
              <p className="text-sm text-neutral-400 mt-1">Schedules uploaded here are synced across all your devices via Supabase.</p>
            </div>
            
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 bg-neutral-800 hover:bg-neutral-700 text-sm px-4 py-2 rounded-lg cursor-pointer transition-colors">
                <Upload className="w-4 h-4" /> {isUploading ? "Syncing..." : "Upload CSV"}
                <input type="file" accept=".csv" onChange={handleFileUpload} className="hidden" disabled={isUploading} />
              </label>
              {uploadedSchedule.length > 0 && (
                <button onClick={clearScheduleData} className="flex items-center gap-1 text-xs text-red-400 hover:text-red-300 bg-red-900/20 px-3 py-2 rounded-lg">
                  <Trash2 className="w-3 h-3" /> Clear Cloud Data
                </button>
              )}
            </div>
          </div>

          {techGroups.length === 0 ? (
            <div className="text-center py-10 text-neutral-500 border-2 border-dashed border-neutral-800 rounded-lg">
              <p>No cloud data found for this week.</p>
              <p className="text-xs mt-2">Upload your generated CSV to view overlaps.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-bold">Personalized Week View</h3>
                  
                  <div className="flex gap-2">
                    <select value={viewingTech} onChange={(e) => setViewingTech(e.target.value)} className="bg-neutral-950 border border-neutral-700 rounded-lg p-2 text-sm outline-none">
                      {techGroups.map(g => <option key={g} value={g}>{g}</option>)}
                    </select>
                    {eacGroups.length > 0 && (
                      <select value={viewingEAC} onChange={(e) => setViewingEAC(e.target.value)} className="bg-neutral-950 border border-neutral-700 rounded-lg p-2 text-sm outline-none">
                        <option value="">No EAC Class</option>
                        {eacGroups.map(g => <option key={g} value={g}>{g}</option>)}
                      </select>
                    )}
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                  {DAYS_OF_WEEK.map(day => {
                    const dayClasses = uploadedSchedule
                      .filter(c => (c.group === viewingTech || (viewingEAC && c.group === viewingEAC)) && c.day === day)
                      .sort((a, b) => a.startTime.localeCompare(b.startTime));

                    return (
                      <div key={day} className="bg-neutral-950 border border-neutral-800 rounded-lg p-3 min-h-[150px]">
                        <h4 className="text-xs font-bold text-neutral-400 uppercase border-b border-neutral-800 pb-2 mb-2">{day}</h4>
                        <div className="space-y-2">
                          {dayClasses.map((cls, idx) => (
                            <div key={idx} className={`bg-neutral-800/50 rounded p-2 border-l-2 text-xs ${cls.group.startsWith('EAC') ? 'border-blue-500' : 'border-purple-500'}`}>
                              <span className={`font-bold block ${cls.group.startsWith('EAC') ? 'text-blue-400' : 'text-purple-400'}`}>
                                {getModuleDisplayName(cls.module)}
                              </span>
                              <span className="text-[10px] text-neutral-400 block mb-1">{cls.type}</span>
                              <span className="text-neutral-300">{cls.startTime} - {cls.endTime}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="bg-neutral-950 border border-neutral-800 rounded-xl p-5">
                <h3 className="text-lg font-bold flex items-center gap-2 mb-4"><Layers className="w-4 h-4 text-yellow-500" /> Overlap Analysis</h3>
                <p className="text-xs text-neutral-400 mb-4">Select two technical groups to find shared lectures or practicals.</p>
                
                <div className="flex gap-2 mb-4">
                  <select value={syncGroupA} onChange={(e) => setSyncGroupA(e.target.value)} className="w-1/2 bg-neutral-900 border border-neutral-700 rounded p-2 text-xs outline-none">
                    {techGroups.map(g => <option key={g} value={g}>{g}</option>)}
                  </select>
                  <select value={syncGroupB} onChange={(e) => setSyncGroupB(e.target.value)} className="w-1/2 bg-neutral-900 border border-neutral-700 rounded p-2 text-xs outline-none">
                    {techGroups.map(g => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>

                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-yellow-500 uppercase mb-3">Shared Blocks Found:</h4>
                  {syncGroupA && syncGroupB && syncGroupA !== syncGroupB ? (
                    getSharedLectures(syncGroupA, syncGroupB).map((shared, idx) => (
                      <div key={idx} className="bg-yellow-900/10 border border-yellow-700/30 rounded p-3 text-sm">
                        <span className="font-bold block text-yellow-400">{getModuleDisplayName(shared.module)}</span>
                        <span className="text-xs text-neutral-300 block mt-1">{shared.day} | {shared.startTime} - {shared.endTime}</span>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-neutral-600 italic">Select two different groups.</p>
                  )}
                  {syncGroupA !== syncGroupB && getSharedLectures(syncGroupA, syncGroupB).length === 0 && (
                    <p className="text-xs text-neutral-500">No overlapping classes found.</p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}