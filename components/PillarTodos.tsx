"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { ListTodo, CheckCircle, Trash2 } from "lucide-react";

export default function PillarTodos({ categories }: { categories: string[] }) {
  const [todos, setTodos] = useState<any[]>([]);
  const [newTodo, setNewTodo] = useState("");

  const primaryCategory = categories[0];

  const getTheme = () => {
    switch (primaryCategory) {
      case 'Academics': return { text: 'text-blue-400', bg: 'bg-blue-600', hover: 'hover:bg-blue-500', border: 'border-blue-500' };
      case 'Hexasigns': return { text: 'text-purple-400', bg: 'bg-purple-600', hover: 'hover:bg-purple-500', border: 'border-purple-500' };
      case 'Projects': return { text: 'text-purple-400', bg: 'bg-purple-600', hover: 'hover:bg-purple-500', border: 'border-purple-500' };
      case 'Hypertrophy': return { text: 'text-orange-400', bg: 'bg-orange-600', hover: 'hover:bg-orange-500', border: 'border-orange-500' };
      case 'Leisure': return { text: 'text-yellow-400', bg: 'bg-yellow-600', hover: 'hover:bg-yellow-500', border: 'border-yellow-500' };
      default: return { text: 'text-emerald-400', bg: 'bg-emerald-600', hover: 'hover:bg-emerald-500', border: 'border-emerald-500' };
    }
  };

  const theme = getTheme();

  useEffect(() => {
    fetchTodos();
  }, [categories]);

  async function fetchTodos() {
    const { data } = await supabase.from("action_plan").select("*").in("category", categories).order("is_done", { ascending: true }).order("created_at", { ascending: false });
    if (data) setTodos(data);
  }

  async function handleAddTodo(e: React.FormEvent) {
    e.preventDefault();
    if (!newTodo) return;
    await supabase.from("action_plan").insert([{ task: newTodo, category: primaryCategory }]);
    setNewTodo(""); fetchTodos();
  }

  async function toggleTodo(id: string, currentStatus: boolean) {
    await supabase.from("action_plan").update({ is_done: !currentStatus }).eq("id", id);
    fetchTodos();
  }

  async function deleteTodo(id: string) {
    await supabase.from("action_plan").delete().eq("id", id);
    fetchTodos();
  }

  return (
    <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6 h-full flex flex-col">
      <h2 className="text-lg font-semibold flex items-center gap-2 mb-4 border-b border-neutral-800 pb-3">
        <ListTodo className={`w-5 h-5 ${theme.text}`} /> {primaryCategory} Action Plan
      </h2>
      <div className="flex-grow space-y-2 overflow-y-auto max-h-[250px] mb-4 pr-2">
        {todos.length === 0 ? (
          <p className="text-xs text-neutral-500 italic text-center py-4">No active tasks for {primaryCategory}.</p>
        ) : (
          todos.map(todo => (
            <div key={todo.id} className="flex items-center justify-between bg-neutral-950 p-3 rounded-lg border border-neutral-800 group transition-all hover:border-neutral-700">
              <div className="flex items-center gap-3 overflow-hidden cursor-pointer" onClick={() => toggleTodo(todo.id, todo.is_done)}>
                <div className={`w-5 h-5 rounded border flex items-center justify-center flex-shrink-0 transition-colors ${todo.is_done ? `${theme.bg} border-transparent` : `border-neutral-500 group-hover:${theme.border}`}`}>
                  {todo.is_done && <CheckCircle className="w-3.5 h-3.5 text-white" />}
                </div>
                <span className={`text-sm truncate transition-colors ${todo.is_done ? 'text-neutral-600 line-through' : 'text-neutral-200'}`}>{todo.task}</span>
              </div>
              <button onClick={() => deleteTodo(todo.id)} className="text-neutral-600 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"><Trash2 className="w-4 h-4" /></button>
            </div>
          ))
        )}
      </div>
      <form onSubmit={handleAddTodo} className="mt-auto flex gap-2">
        <input type="text" placeholder={`Add ${primaryCategory} task...`} value={newTodo} onChange={(e) => setNewTodo(e.target.value)} className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-2 text-sm outline-none focus:border-neutral-500 transition-colors" required />
        <button type="submit" className={`${theme.bg} ${theme.hover} text-white font-bold px-4 rounded-lg text-sm transition-colors`}>+</button>
      </form>
    </div>
  );
}