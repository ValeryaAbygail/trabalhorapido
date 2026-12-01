import { useCallback, useEffect, useMemo, useState } from "react";
import { BookOpen, Check, CheckCircle2, Circle, Clock3, Leaf, LogOut, Plus, Search, Sparkles, Trash2, X } from "lucide-react";
import { request } from "./api.js";

const statusText = { PENDING: "A fazer", IN_PROGRESS: "Em andamento", COMPLETED: "Concluída" };
const priorityText = { LOW: "Baixa", MEDIUM: "Média", HIGH: "Alta" };
const emptyForm = { title: "", description: "", subject: "", dueDate: "", priority: "MEDIUM", parentId: "" };

function App() {
  const [session, setSession] = useState(() => {
    try { return JSON.parse(localStorage.getItem("studyflow-session")); } catch { return null; }
  });
  const [authMode, setAuthMode] = useState("login");
  const [tasks, setTasks] = useState([]);
  const [filter, setFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState(null);

  const notify = (message, type = "success") => { setNotice({ message, type }); window.setTimeout(() => setNotice(null), 3600); };
  const logout = useCallback(() => {
    localStorage.removeItem("studyflow-session"); setSession(null); setTasks([]);
  }, []);
  useEffect(() => { window.addEventListener("studyflow:unauthorized", logout); return () => window.removeEventListener("studyflow:unauthorized", logout); }, [logout]);

  const loadTasks = useCallback(async () => {
    if (!session?.token) return;
    setLoading(true);
    try { setTasks(await request("/tasks", { token: session.token })); }
    catch (error) { notify(error.message, "error"); }
    finally { setLoading(false); }
  }, [session?.token]);
  useEffect(() => { loadTasks(); }, [loadTasks]);

  const filtered = useMemo(() => tasks.filter((task) => {
    const matchesStatus = filter === "ALL" || task.status === filter;
    const term = search.trim().toLowerCase();
    return matchesStatus && (!term || `${task.title} ${task.subject || ""} ${task.description || ""}`.toLowerCase().includes(term));
  }), [tasks, filter, search]);
  const completedCount = tasks.filter((task) => task.status === "COMPLETED").length;
  const progress = tasks.length ? Math.round((completedCount / tasks.length) * 100) : 0;

  async function handleAuth(event) {
    event.preventDefault(); setBusy(true);
    const data = new FormData(event.currentTarget);
    const payload = { email: data.get("email"), password: data.get("password") };
    if (authMode === "register") payload.name = data.get("name");
    try {
      const result = await request(`/auth/${authMode}`, { method: "POST", body: JSON.stringify(payload) });
      localStorage.setItem("studyflow-session", JSON.stringify(result)); setSession(result);
      notify(authMode === "login" ? "Que bom ter você de volta!" : "Conta criada com sucesso!");
    } catch (error) { notify(error.message, "error"); }
    finally { setBusy(false); }
  }

  function openCreate(parent = "") { setEditing(null); setForm({ ...emptyForm, parentId: parent }); setModal(true); }
  function openEdit(task) {
    setEditing(task); setForm({ title: task.title, description: task.description || "", subject: task.subject || "", dueDate: task.dueDate ? task.dueDate.slice(0, 10) : "", priority: task.priority, parentId: task.parentId || "" }); setModal(true);
  }
  async function saveTask(event) {
    event.preventDefault(); setBusy(true);
    const body = { ...form, description: form.description || null, subject: form.subject || null, dueDate: form.dueDate ? new Date(`${form.dueDate}T12:00:00`).toISOString() : null, parentId: form.parentId || null };
    try {
      await request(editing ? `/tasks/${editing.id}` : "/tasks", { method: editing ? "PATCH" : "POST", token: session.token, body: JSON.stringify(body) });
      setModal(false); notify(editing ? "Tarefa atualizada." : "Tarefa criada."); await loadTasks();
    } catch (error) { notify(error.message, "error"); }
    finally { setBusy(false); }
  }
  async function changeStatus(task) {
    const next = task.status === "PENDING" ? "IN_PROGRESS" : task.status === "IN_PROGRESS" ? "COMPLETED" : "PENDING";
    try { await request(`/tasks/${task.id}`, { method: "PATCH", token: session.token, body: JSON.stringify({ status: next }) }); await loadTasks(); }
    catch (error) { notify(error.message, "error"); }
  }
  async function deleteTask(task) {
    if (!window.confirm(`Excluir “${task.title}”?`)) return;
    try { await request(`/tasks/${task.id}`, { method: "DELETE", token: session.token }); notify("Tarefa removida."); await loadTasks(); }
    catch (error) { notify(error.message, "error"); }
  }

  if (!session) return <AuthScreen mode={authMode} setMode={setAuthMode} onSubmit={handleAuth} busy={busy} notice={notice} />;

  return <div className="min-h-screen bg-paper">
    <header className="border-b border-[#e7eae5] bg-white/80">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
        <a className="flex items-center gap-2.5" href="#home"><span className="grid size-10 place-items-center rounded-2xl bg-moss text-white"><Leaf size={21} /></span><span className="text-lg font-bold tracking-tight">studyflow<span className="text-[#8da694]">.</span></span></a>
        <div className="flex items-center gap-3"><div className="hidden text-right sm:block"><p className="text-sm font-semibold">{session.user.name}</p><p className="text-xs text-muted">Seu espaço de estudos</p></div><button onClick={logout} className="flex items-center gap-2 rounded-xl border border-[#e7eae5] px-3 py-2 text-sm font-medium text-[#526158] transition hover:bg-paper" title="Sair"><LogOut size={16} /><span className="hidden sm:inline">Sair</span></button></div>
      </div>
    </header>

    <main className="mx-auto max-w-7xl px-5 pb-16 pt-9 sm:px-8 sm:pt-12">
      <section className="grid gap-8 lg:grid-cols-[1fr_300px] lg:items-end">
        <div><p className="mb-3 inline-flex items-center gap-2 rounded-full bg-[#e8f0e7] px-3 py-1.5 text-xs font-semibold uppercase tracking-[.13em] text-moss"><Sparkles size={14} /> Um passo de cada vez</p><h1 className="max-w-2xl text-4xl font-semibold leading-[1.12] tracking-[-.045em] text-ink sm:text-5xl">Seus estudos, com mais <span className="text-moss">leveza.</span></h1><p className="mt-4 max-w-xl text-base leading-7 text-muted">Organize suas prioridades e acompanhe o progresso sem perder o foco no que importa.</p></div>
        <div className="rounded-3xl border border-[#e7eae5] bg-white p-5 shadow-[0_8px_32px_-24px_#38534555]"><div className="mb-4 flex items-center justify-between"><span className="text-sm font-semibold">Seu progresso</span><span className="rounded-lg bg-leaf px-2.5 py-1 text-sm font-bold text-moss">{progress}%</span></div><div className="h-2 overflow-hidden rounded-full bg-[#edf0ec]"><div className="h-full rounded-full bg-moss transition-all duration-500" style={{ width: `${progress}%` }} /></div><p className="mt-3 text-xs text-muted">{completedCount} de {tasks.length} tarefas concluídas</p></div>
      </section>

      <section className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Stat icon={<BookOpen size={18} />} label="Total de tarefas" value={tasks.length} />
        <Stat icon={<Clock3 size={18} />} label="Em andamento" value={tasks.filter((task) => task.status === "IN_PROGRESS").length} />
        <Stat icon={<CheckCircle2 size={18} />} label="Concluídas" value={completedCount} className="col-span-2 sm:col-span-1" />
      </section>

      <section className="mt-12">
        <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-xs font-semibold uppercase tracking-[.14em] text-[#829087]">Seu planejamento</p><h2 className="mt-1 text-2xl font-semibold tracking-tight">Minhas tarefas</h2></div><button onClick={() => openCreate()} className="inline-flex items-center justify-center gap-2 rounded-xl bg-moss px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#244b38]"><Plus size={17} /> Nova tarefa</button></div>
        <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between"><div className="flex flex-wrap gap-2">{[["ALL", "Todas"], ["PENDING", "A fazer"], ["IN_PROGRESS", "Em andamento"], ["COMPLETED", "Concluídas"]].map(([value, label]) => <button key={value} onClick={() => setFilter(value)} className={`rounded-full px-3.5 py-2 text-xs font-semibold transition ${filter === value ? "bg-ink text-white" : "bg-white text-[#66746b] ring-1 ring-[#e5e9e3] hover:bg-[#eff3ee]"}`}>{label}</button>)}</div><label className="flex items-center gap-2 rounded-xl border border-[#e4e9e3] bg-white px-3 py-2.5 md:w-64"><Search size={16} className="text-muted" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar tarefa..." className="w-full bg-transparent text-sm outline-none placeholder:text-[#a0aaa3]" /></label></div>
        {loading ? <div className="grid min-h-48 place-items-center rounded-3xl border border-dashed border-[#dce3db] bg-white/50 text-sm text-muted">Carregando suas tarefas...</div> : filtered.length ? <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{filtered.map((task) => <TaskCard key={task.id} task={task} onEdit={openEdit} onDelete={deleteTask} onStatus={changeStatus} onAddChild={openCreate} />)}</div> : <div className="grid min-h-64 place-items-center rounded-3xl border border-dashed border-[#dce3db] bg-white/60 px-6 text-center"><div><div className="mx-auto grid size-12 place-items-center rounded-2xl bg-leaf text-moss"><BookOpen size={21} /></div><h3 className="mt-4 font-semibold">{search ? "Nenhuma tarefa encontrada" : filter === "ALL" ? "Seu próximo passo começa aqui" : "Nada por aqui ainda"}</h3><p className="mt-1 max-w-sm text-sm leading-6 text-muted">{search ? "Tente buscar por outro termo." : "Adicione uma tarefa e deixe seus estudos mais organizados."}</p>{!search && filter === "ALL" && <button onClick={() => openCreate()} className="mt-4 text-sm font-semibold text-moss hover:underline">Criar primeira tarefa <span aria-hidden="true">→</span></button>}</div></div>}
      </section>
    </main>

    {modal && <TaskModal form={form} setForm={setForm} editing={editing} tasks={tasks} busy={busy} onClose={() => setModal(false)} onSubmit={saveTask} />}
    {notice && <div role="status" className={`fixed bottom-5 right-5 z-50 flex max-w-[calc(100vw-2.5rem)] items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium text-white shadow-xl ${notice.type === "error" ? "bg-[#9c443e]" : "bg-ink"}`}><span>{notice.message}</span><button aria-label="Fechar aviso" onClick={() => setNotice(null)}><X size={15} /></button></div>}
  </div>;
}

function Stat({ icon, label, value, className = "" }) { return <div className={`flex items-center gap-3 rounded-2xl border border-[#e7eae5] bg-white px-4 py-4 ${className}`}><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#edf3ec] text-moss">{icon}</span><div><p className="text-xl font-semibold leading-tight">{value}</p><p className="mt-1 text-xs text-muted">{label}</p></div></div>; }

function TaskCard({ task, onEdit, onDelete, onStatus, onAddChild }) {
  const isComplete = task.status === "COMPLETED";
  const due = task.dueDate ? new Date(task.dueDate).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }) : null;
  const unfinished = task.subtasks?.filter((item) => item.status !== "COMPLETED").length || 0;
  return <article className={`group rounded-2xl border bg-white p-5 shadow-[0_4px_18px_-18px_#30483b] transition hover:-translate-y-0.5 hover:shadow-[0_12px_30px_-20px_#30483b66] ${isComplete ? "border-[#e7eae5] opacity-80" : "border-[#e7eae5]"}`}>
    <div className="flex items-start gap-3"><button onClick={() => onStatus(task)} aria-label={`Alterar status: ${statusText[task.status]}`} title={`Status: ${statusText[task.status]}`} className={`mt-0.5 shrink-0 transition ${isComplete ? "text-moss" : "text-[#b4bdb6] hover:text-moss"}`}>{isComplete ? <CheckCircle2 size={21} /> : task.status === "IN_PROGRESS" ? <Clock3 size={21} /> : <Circle size={21} />}</button><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className={`font-semibold leading-5 ${isComplete ? "text-muted line-through" : "text-ink"}`}>{task.title}</h3><span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${task.priority === "HIGH" ? "bg-[#fae8e4] text-[#9c5145]" : task.priority === "LOW" ? "bg-[#eff2ee] text-[#66746b]" : "bg-[#f7f0dc] text-[#8b7134]"}`}>{priorityText[task.priority]}</span></div>{task.description && <p className="mt-2 line-clamp-2 text-sm leading-5 text-muted">{task.description}</p>}
      <div className="mt-4 flex flex-wrap items-center gap-2">{task.subject && <span className="rounded-lg bg-[#edf3ec] px-2 py-1 text-[11px] font-medium text-moss">{task.subject}</span>}{due && <span className="flex items-center gap-1 text-[11px] text-muted"><Clock3 size={12} />{due}</span>}<span className="rounded-lg bg-[#f2f4f1] px-2 py-1 text-[11px] font-medium text-[#67746c]">{statusText[task.status]}</span></div>
      {task.subtasks?.length > 0 && <div className="mt-4 rounded-xl bg-[#f7f8f6] p-3"><div className="mb-2 flex justify-between text-[11px] font-medium text-muted"><span>Etapas vinculadas</span><span>{task.subtasks.length - unfinished}/{task.subtasks.length}</span></div><div className="space-y-1.5">{task.subtasks.map((item) => <button key={item.id} type="button" onClick={() => onStatus(item)} title={`Alterar etapa: ${statusText[item.status]}`} className="flex w-full items-center gap-2 text-left text-xs text-[#526158] hover:text-moss"><span className={item.status === "COMPLETED" ? "text-moss" : "text-[#b7c0b9]"}>{item.status === "COMPLETED" ? <Check size={12} /> : <Circle size={12} />}</span><span className={item.status === "COMPLETED" ? "line-through opacity-60" : ""}>{item.title}</span><span className="ml-auto text-[10px] text-muted">{statusText[item.status]}</span></button>)}</div></div>}
    </div></div>
    <div className="mt-4 flex items-center justify-end gap-1 border-t border-[#f0f2ef] pt-3 opacity-100 sm:opacity-70 sm:group-hover:opacity-100"><button onClick={() => onAddChild(task.id)} className="mr-auto rounded-lg px-2 py-1.5 text-xs font-semibold text-moss hover:bg-[#edf3ec]">+ Etapa</button><button onClick={() => onEdit(task)} className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#627168] hover:bg-[#f1f3f0]">Editar</button><button onClick={() => onDelete(task)} aria-label="Excluir tarefa" className="rounded-lg p-2 text-[#a2aaa4] hover:bg-[#fbefed] hover:text-[#a44940]"><Trash2 size={15} /></button></div>
  </article>;
}

function TaskModal({ form, setForm, editing, tasks, busy, onClose, onSubmit }) {
  const update = (key) => (event) => setForm((previous) => ({ ...previous, [key]: event.target.value }));
  return <div className="fixed inset-0 z-40 flex items-end justify-center bg-[#16241d]/40 p-0 backdrop-blur-[2px] sm:items-center sm:p-5" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><form onSubmit={onSubmit} className="max-h-[94vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl sm:p-7"><div className="mb-6 flex items-start justify-between"><div><p className="text-xs font-semibold uppercase tracking-[.14em] text-[#829087]">Planejamento</p><h2 className="mt-1 text-xl font-semibold">{editing ? "Editar tarefa" : "Nova tarefa"}</h2></div><button type="button" onClick={onClose} className="rounded-xl p-2 text-muted hover:bg-paper"><X size={18} /></button></div>
    <div className="space-y-4"><Field label="Título" required><input autoFocus required maxLength={160} value={form.title} onChange={update("title")} placeholder="Ex.: Revisar capítulo 3" className="input" /></Field><Field label="Descrição"><textarea rows={3} maxLength={4000} value={form.description} onChange={update("description")} placeholder="Anotações ou detalhes importantes..." className="input resize-y" /></Field><div className="grid gap-4 sm:grid-cols-2"><Field label="Disciplina"><input maxLength={100} value={form.subject} onChange={update("subject")} placeholder="Ex.: Biologia" className="input" /></Field><Field label="Prazo"><input type="date" value={form.dueDate} onChange={update("dueDate")} className="input" /></Field></div><div className="grid gap-4 sm:grid-cols-2"><Field label="Prioridade"><select value={form.priority} onChange={update("priority")} className="input"><option value="LOW">Baixa</option><option value="MEDIUM">Média</option><option value="HIGH">Alta</option></select></Field><Field label="Vincular a uma tarefa"><select value={form.parentId} onChange={update("parentId")} className="input"><option value="">Nenhuma — tarefa principal</option>{tasks.filter((item) => item.id !== editing?.id && item.status !== "COMPLETED").map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</select></Field></div></div>
    <div className="mt-7 flex gap-3"><button type="button" onClick={onClose} className="flex-1 rounded-xl border border-[#e4e9e3] px-4 py-3 text-sm font-semibold text-[#58665d] hover:bg-paper">Cancelar</button><button disabled={busy} className="flex-1 rounded-xl bg-moss px-4 py-3 text-sm font-semibold text-white hover:bg-[#244b38] disabled:opacity-60">{busy ? "Salvando..." : editing ? "Salvar alterações" : "Criar tarefa"}</button></div>
  </form></div>;
}
function Field({ label, required, children }) { return <label className="block"><span className="mb-1.5 block text-xs font-semibold text-[#4c5c52]">{label}{required && <span className="text-[#a44940]"> *</span>}</span>{children}</label>; }

function AuthScreen({ mode, setMode, onSubmit, busy, notice }) {
  const registering = mode === "register";
  return <main className="relative grid min-h-screen overflow-hidden bg-paper lg:grid-cols-2"><div className="absolute -left-36 -top-36 size-96 rounded-full bg-[#e3eee2] blur-3xl" /><div className="relative hidden flex-col justify-between overflow-hidden bg-moss p-12 text-white lg:flex"><div className="flex items-center gap-3"><span className="grid size-11 place-items-center rounded-2xl bg-white/15"><Leaf size={23} /></span><span className="text-xl font-bold tracking-tight">studyflow.</span></div><div className="relative z-10 max-w-xl"><p className="mb-5 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold uppercase tracking-[.14em] text-[#dcebdd]"><Sparkles size={14} /> Seu ritmo. Seu caminho.</p><h1 className="text-5xl font-semibold leading-[1.12] tracking-[-.04em]">Aprender também pode ser leve.</h1><p className="mt-5 max-w-md text-base leading-7 text-white/70">Um lugar tranquilo para organizar suas tarefas, cuidar do seu tempo e celebrar cada progresso.</p><div className="mt-10 flex items-center gap-4"><div className="flex -space-x-2">{["#dcebdd", "#e9d8bd", "#d8e6e9"].map((c, i) => <span key={i} style={{ background: c }} className="grid size-9 place-items-center rounded-full border-2 border-moss text-xs font-bold text-moss">{["A", "M", "J"][i]}</span>)}</div><p className="text-sm text-white/70">Pequenos passos fazem grandes jornadas.</p></div></div><p className="text-xs text-white/45">STUDYFLOW · ORGANIZE SEU APRENDIZADO</p><div className="absolute -bottom-32 -right-20 size-96 rounded-full border border-white/10"/><div className="absolute -bottom-20 -right-8 size-72 rounded-full border border-white/10"/></div>
    <div className="relative flex items-center justify-center px-5 py-12 sm:px-10"><div className="w-full max-w-md"><div className="mb-9 flex items-center gap-2.5 lg:hidden"><span className="grid size-10 place-items-center rounded-2xl bg-moss text-white"><Leaf size={20} /></span><span className="text-lg font-bold">studyflow.</span></div><p className="text-xs font-semibold uppercase tracking-[.16em] text-moss">SEU ESPAÇO DE ESTUDOS</p><h2 className="mt-3 text-3xl font-semibold tracking-tight">{registering ? "Comece sua jornada." : "Bom ter você de volta."}</h2><p className="mt-2 text-sm leading-6 text-muted">{registering ? "Crie sua conta e dê forma aos seus próximos passos." : "Entre para continuar de onde você parou."}</p>
      <form onSubmit={onSubmit} className="mt-8 space-y-4">{registering && <Field label="Seu nome" required><input name="name" required minLength={2} maxLength={100} autoComplete="name" placeholder="Como podemos te chamar?" className="input" /></Field>}<Field label="E-mail" required><input name="email" type="email" required autoComplete="email" placeholder="voce@exemplo.com" className="input" /></Field><Field label="Senha" required><input name="password" type="password" required minLength={8} maxLength={72} autoComplete={registering ? "new-password" : "current-password"} placeholder="Pelo menos 8 caracteres" className="input" /></Field><button disabled={busy} className="mt-2 w-full rounded-xl bg-moss px-4 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#244b38] disabled:opacity-60">{busy ? "Aguarde..." : registering ? "Criar minha conta" : "Entrar na minha conta"}</button></form>
      <p className="mt-6 text-center text-sm text-muted">{registering ? "Já tem uma conta?" : "Ainda não tem uma conta?"} <button onClick={() => setMode(registering ? "login" : "register")} className="font-semibold text-moss hover:underline">{registering ? "Fazer login" : "Criar conta"}</button></p><p className="mt-10 text-center text-xs text-[#9aa49c]">Seu progresso é pessoal e protegido.</p></div></div>
    {notice && <div role="alert" className={`fixed bottom-5 right-5 rounded-2xl px-4 py-3 text-sm font-medium text-white shadow-xl ${notice.type === "error" ? "bg-[#9c443e]" : "bg-ink"}`}>{notice.message}</div>}
  </main>;
}

export default App;
