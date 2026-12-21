// import React, { useState, useRef, useEffect } from 'react';
// import { useNavigate } from 'react-router-dom';
// import {
//   Send,
//   FilePlus2,
//   LogOut,
//   BookOpen,
//   ChevronDown,
//   ChevronRight,
//   Sparkles,
//   Plus,
//   Terminal,
// } from 'lucide-react';
// import { apiClient } from '../api/client';
// import { DocumentDrawer, type UploadedDoc } from '../components/DocumentDrawer';

// interface SourceChunk {
//   filename: string;
//   chunk_index?: number;
//   text: string;
//   score?: number;
// }

// interface Message {
//   id: string;
//   role: 'user' | 'assistant';
//   content: string;
//   sources?: SourceChunk[];
//   latencyMs?: number;
// }

// const STARTER_PROMPTS = [
//   'Summarize the remote work and core working hours policy.',
//   'What is the approval process for travel and hardware expenses?',
//   'Explain data classification rules for external contractors.',
// ];

// export const DashboardPage: React.FC = () => {
//   const navigate = useNavigate();
//   const [messages, setMessages] = useState<Message[]>([]);
//   const [input, setInput] = useState('');
//   const [loading, setLoading] = useState(false);
//   const [drawerOpen, setDrawerOpen] = useState(false);
//   const [documents, setDocuments] = useState<UploadedDoc[]>([]);
//   const [expandedSources, setExpandedSources] = useState<Record<string, boolean>>({});
//   const bottomRef = useRef<HTMLDivElement>(null);

//   const userEmail = localStorage.getItem('user_email') || 'engineer@company.com';

//   useEffect(() => {
//     bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
//   }, [messages, loading]);

//   const handleLogout = () => {
//     localStorage.removeItem('access_token');
//     localStorage.removeItem('user_email');
//     navigate('/login');
//   };

//   const toggleSources = (msgId: string) => {
//     setExpandedSources((prev) => ({ ...prev, [msgId]: !prev[msgId] }));
//   };

//   const sendQuery = async (questionText: string) => {
//     const trimmed = questionText.trim();
//     if (!trimmed || loading) return;

//     const userMsg: Message = {
//       id: Date.now().toString(),
//       role: 'user',
//       content: trimmed,
//     };

//     setMessages((prev) => [...prev, userMsg]);
//     setInput('');
//     setLoading(true);
//     const startTime = performance.now();

//     try {
//       const res = await apiClient.post('/api/policy/query', {
//         question: trimmed,
//         n_results: 4,
//       });

//       const elapsed = Math.round(performance.now() - startTime);

//       // Normalize backend source payloads safely
//       const rawSources = res.data.sources || res.data.context || [];
//       const normalizedSources: SourceChunk[] = Array.isArray(rawSources)
//         ? rawSources.map((s: any, idx: number) =>
//             typeof s === 'string'
//               ? { filename: `Policy Chunk #${idx + 1}`, text: s }
//               : {
//                   filename: s.filename || s.metadata?.filename || 'Policy Document',
//                   chunk_index: s.chunk_index ?? s.metadata?.chunk_index,
//                   text: s.text || s.document || s.content || '',
//                   score: s.score ?? s.distance,
//                 }
//           )
//         : [];

//       const assistantMsg: Message = {
//         id: (Date.now() + 1).toString(),
//         role: 'assistant',
//         content: res.data.answer || res.data.response || 'No response returned.',
//         sources: normalizedSources,
//         latencyMs: elapsed,
//       };

//       setMessages((prev) => [...prev, assistantMsg]);
//     } catch (err: any) {
//       const errMsg: Message = {
//         id: (Date.now() + 1).toString(),
//         role: 'assistant',
//         content:
//           err.response?.data?.detail ||
//           'Error retrieving policy context. Verify FastAPI and ChromaDB are running.',
//       };
//       setMessages((prev) => [...prev, errMsg]);
//     } finally {
//       setLoading(false);
//     }
//   };

//   return (
//     <div className="h-screen flex bg-zinc-50 text-zinc-900 overflow-hidden">
//       {/* Left Sidebar */}
//       <aside className="w-60 bg-white border-r border-zinc-200 flex flex-col justify-between shrink-0">
//         <div className="p-3 space-y-4">
//           {/* Brand Header */}
//           <div className="h-9 px-2 flex items-center justify-between">
//             <div className="flex items-center gap-2">
//               <div className="h-6 w-6 rounded bg-zinc-900 text-white flex items-center justify-center font-semibold text-xs">
//                 P
//               </div>
//               <span className="font-semibold text-sm tracking-tight">PolicyOS</span>
//             </div>
//             <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-100 text-zinc-600 border border-zinc-200">
//               RAG
//             </span>
//           </div>

//           {/* Primary Actions */}
//           <div className="space-y-1">
//             <button
//               onClick={() => setMessages([])}
//               className="w-full h-8 px-2.5 rounded-md text-xs font-medium text-zinc-700 hover:bg-zinc-100 flex items-center gap-2 transition cursor-pointer"
//             >
//               <Plus className="w-3.5 h-3.5 text-zinc-500" />
//               <span>New Session</span>
//             </button>
//             <button
//               onClick={() => setDrawerOpen(true)}
//               className="w-full h-8 px-2.5 rounded-md text-xs font-medium text-zinc-700 hover:bg-zinc-100 flex items-center justify-between transition cursor-pointer"
//             >
//               <span className="flex items-center gap-2">
//                 <FilePlus2 className="w-3.5 h-3.5 text-zinc-500" />
//                 <span>Knowledge Base</span>
//               </span>
//               {documents.length > 0 && (
//                 <span className="text-[10px] font-mono px-1.5 rounded bg-zinc-100 text-zinc-600">
//                   {documents.length}
//                 </span>
//               )}
//             </button>
//           </div>

//           {/* System Telemetry Pill */}
//           <div className="pt-3 border-t border-zinc-100 px-2 space-y-2">
//             <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
//               Pipeline Status
//             </div>
//             <div className="space-y-1.5 text-xs text-zinc-600">
//               <div className="flex items-center justify-between">
//                 <span>Vector Store</span>
//                 <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-zinc-900">
//                   <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
//                   Chroma
//                 </span>
//               </div>
//               <div className="flex items-center justify-between">
//                 <span>Inference</span>
//                 <span className="font-mono text-[11px] text-zinc-900">Groq LPU</span>
//               </div>
//             </div>
//           </div>
//         </div>

//         {/* User Footer */}
//         <div className="p-3 border-t border-zinc-200 flex items-center justify-between gap-2">
//           <div className="min-w-0">
//             <p className="text-xs font-medium text-zinc-900 truncate">{userEmail}</p>
//             <p className="text-[10px] font-mono text-zinc-500">RBAC VERIFIED</p>
//           </div>
//           <button
//             onClick={handleLogout}
//             title="Sign out"
//             className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100 transition cursor-pointer"
//           >
//             <LogOut className="w-4 h-4" />
//           </button>
//         </div>
//       </aside>

//       {/* Main Workspace */}
//       <main className="flex-1 flex flex-col min-w-0">
//         {/* Top Bar */}
//         <header className="h-14 px-6 bg-white border-b border-zinc-200 flex items-center justify-between shrink-0">
//           <div className="flex items-center gap-2 text-xs text-zinc-500">
//             <Terminal className="w-3.5 h-3.5 text-zinc-400" />
//             <span>enterprise_policies</span>
//             <span>/</span>
//             <span className="text-zinc-900 font-medium">Grounded Query</span>
//           </div>

//           <button
//             onClick={() => setDrawerOpen(true)}
//             className="h-8 px-3 rounded-md bg-white border border-zinc-200 hover:border-zinc-300 hover:bg-zinc-50 text-xs font-medium text-zinc-700 flex items-center gap-1.5 transition cursor-pointer"
//           >
//             <FilePlus2 className="w-3.5 h-3.5 text-zinc-500" />
//             <span>Upload Policy PDF</span>
//           </button>
//         </header>

//         {/* Conversation Feed */}
//         <div className="flex-1 overflow-y-auto px-6 py-8">
//           <div className="max-w-3xl mx-auto">
//             {messages.length === 0 ? (
//               <div className="py-12 space-y-8">
//                 <div className="space-y-2">
//                   <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-zinc-100 border border-zinc-200 text-[11px] font-mono text-zinc-600">
//                     <Sparkles className="w-3 h-3 text-indigo-600" />
//                     <span>Zero-Hallucination Policy Retrieval</span>
//                   </div>
//                   <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
//                     Ask a question about company policy
//                   </h1>
//                   <p className="text-sm text-zinc-500 max-w-xl">
//                     Responses are synthesized strictly from indexed PDF chunks matching your
//                     access scope. Upload new policies anytime via the Knowledge Base drawer.
//                   </p>
//                 </div>

//                 <div className="grid sm:grid-cols-3 gap-3">
//                   {STARTER_PROMPTS.map((prompt, i) => (
//                     <button
//                       key={i}
//                       onClick={() => sendQuery(prompt)}
//                       className="p-3.5 rounded-lg bg-white border border-zinc-200 hover:border-zinc-300 hover:bg-zinc-50/80 text-left transition flex flex-col justify-between gap-3 cursor-pointer"
//                     >
//                       <p className="text-xs text-zinc-700 leading-relaxed">{prompt}</p>
//                       <span className="text-[11px] font-mono text-zinc-400">Run query →</span>
//                     </button>
//                   ))}
//                 </div>
//               </div>
//             ) : (
//               <div className="space-y-6">
//                 {messages.map((msg) => (
//                   <div key={msg.id} className="space-y-2">
//                     {msg.role === 'user' ? (
//                       <div className="flex justify-end">
//                         <div className="max-w-xl px-4 py-2.5 rounded-lg bg-zinc-900 text-white text-sm leading-relaxed">
//                           {msg.content}
//                         </div>
//                       </div>
//                     ) : (
//                       <div className="p-5 rounded-lg bg-white border border-zinc-200 space-y-4">
//                         <div className="flex items-center justify-between border-b border-zinc-100 pb-2.5">
//                           <span className="text-xs font-semibold text-zinc-900">
//                             PolicyOS Synthesis
//                           </span>
//                           {msg.latencyMs && (
//                             <span className="text-[11px] font-mono text-zinc-400">
//                               {msg.latencyMs}ms
//                             </span>
//                           )}
//                         </div>

//                         <div className="text-sm text-zinc-800 leading-relaxed whitespace-pre-wrap">
//                           {msg.content}
//                         </div>

//                         {/* Collapsible Citations */}
//                         {msg.sources && msg.sources.length > 0 && (
//                           <div className="pt-2 border-t border-zinc-100">
//                             <button
//                               onClick={() => toggleSources(msg.id)}
//                               className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 hover:text-indigo-700 cursor-pointer"
//                             >
//                               <BookOpen className="w-3.5 h-3.5" />
//                               <span>
//                                 {msg.sources.length} Verified Source{' '}
//                                 {msg.sources.length === 1 ? 'Chunk' : 'Chunks'}
//                               </span>
//                               {expandedSources[msg.id] ? (
//                                 <ChevronDown className="w-3.5 h-3.5" />
//                               ) : (
//                                 <ChevronRight className="w-3.5 h-3.5" />
//                               )}
//                             </button>

//                             {expandedSources[msg.id] && (
//                               <div className="mt-3 space-y-2">
//                                 {msg.sources.map((src, idx) => (
//                                   <div
//                                     key={idx}
//                                     className="p-3 rounded-md bg-zinc-50 border border-zinc-200 text-xs space-y-1"
//                                   >
//                                     <div className="flex items-center justify-between font-mono text-[11px] text-zinc-600">
//                                       <span className="font-medium text-zinc-900">
//                                         {src.filename}
//                                       </span>
//                                       {src.chunk_index !== undefined && (
//                                         <span>chunk #{src.chunk_index}</span>
//                                       )}
//                                     </div>
//                                     <p className="text-zinc-600 leading-relaxed line-clamp-4">
//                                       {src.text}
//                                     </p>
//                                   </div>
//                                 ))}
//                               </div>
//                             )}
//                           </div>
//                         )}
//                       </div>
//                     )}
//                   </div>
//                 ))}

//                 {loading && (
//                   <div className="p-4 rounded-lg bg-white border border-zinc-200 flex items-center gap-3 text-xs text-zinc-500">
//                     <span className="h-2 w-2 rounded-full bg-indigo-600 animate-pulse" />
//                     <span className="font-mono">
//                       Searching vector index & synthesizing response...
//                     </span>
//                   </div>
//                 )}
//                 <div ref={bottomRef} />
//               </div>
//             )}
//           </div>
//         </div>

//         {/* Sticky Input Bar */}
//         <div className="p-4 bg-zinc-50 border-t border-zinc-200">
//           <form
//             onSubmit={(e) => {
//               e.preventDefault();
//               sendQuery(input);
//             }}
//             className="max-w-3xl mx-auto relative flex items-center"
//           >
//             <input
//               type="text"
//               value={input}
//               onChange={(e) => setInput(e.target.value)}
//               placeholder="Ask about leave policies, security compliance, reimbursement limits..."
//               className="w-full h-11 pl-4 pr-12 rounded-lg bg-white border border-zinc-300 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 transition"
//             />
//             <button
//               type="submit"
//               disabled={!input.trim() || loading}
//               className="absolute right-1.5 h-8 w-8 rounded-md bg-zinc-900 hover:bg-zinc-800 disabled:bg-zinc-200 disabled:text-zinc-400 text-white flex items-center justify-center transition cursor-pointer"
//             >
//               <Send className="w-3.5 h-3.5" />
//             </button>
//           </form>
//         </div>
//       </main>

//       {/* Slide-over Document Drawer */}
//       <DocumentDrawer
//         isOpen={drawerOpen}
//         onClose={() => setDrawerOpen(false)}
//         documents={documents}
//         onUploadSuccess={(doc) => setDocuments((prev) => [doc, ...prev])}
//       />
//     </div>
//   );
// };



import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Send,
  FilePlus2,
  LogOut,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Sparkles,
  Plus,
  Terminal,
} from 'lucide-react';
import { apiClient } from '../api/client';
import { fetchDocuments } from '../api/policyApi';
import { DocumentDrawer, type UploadedDoc } from '../components/DocumentDrawer';

interface SourceChunk {
  filename: string;
  chunk_index?: number;
  text: string;
  score?: number;
}

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: SourceChunk[];
  latencyMs?: number;
}

const STARTER_PROMPTS = [
  'Summarize the remote work and core working hours policy.',
  'What is the approval process for travel and hardware expenses?',
  'Explain data classification rules for external contractors.',
];

const getChatStorageKey = (email: string) => `policy_chat_${email.trim().toLowerCase()}`;

const loadStoredMessages = (email: string): Message[] => {
  try {
    const raw = localStorage.getItem(getChatStorageKey(email));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const userEmail = localStorage.getItem('user_email') || 'engineer@company.com';

  const [messages, setMessages] = useState<Message[]>(() => loadStoredMessages(userEmail));
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [documents, setDocuments] = useState<UploadedDoc[]>([]);
  const [expandedSources, setExpandedSources] = useState<Record<string, boolean>>({});
  const bottomRef = useRef<HTMLDivElement>(null);

  // Persist chat history per user across refreshes
  useEffect(() => {
    try {
      localStorage.setItem(getChatStorageKey(userEmail), JSON.stringify(messages));
    } catch {
      // Ignore storage quota errors
    }
  }, [messages, userEmail]);

  // Hydrate indexed PDF names from backend on mount
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const names = await fetchDocuments();
        if (!active) return;
        setDocuments((prev) => {
          const prevByName = new Map(prev.map((d) => [d.filename, d]));
          const hydrated: UploadedDoc[] = names.map((name) => {
            const existing = prevByName.get(name);
            return (
              existing ?? {
                filename: name,
                chunks: 0,
                status: 'indexed',
                timestamp: 'ChromaDB',
              }
            );
          });
          for (const doc of prev) {
            if (!hydrated.some((h) => h.filename === doc.filename)) {
              hydrated.push(doc);
            }
          }
          return hydrated;
        });
      } catch {
        // Leave drawer empty if backend list endpoint isn't ready yet
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleNewSession = () => {
    setMessages([]);
    localStorage.removeItem(getChatStorageKey(userEmail));
  };

  const handleLogout = () => {
    localStorage.removeItem(getChatStorageKey(userEmail));
    localStorage.removeItem('access_token');
    localStorage.removeItem('user_email');
    navigate('/login');
  };

  const toggleSources = (msgId: string) => {
    setExpandedSources((prev) => ({ ...prev, [msgId]: !prev[msgId] }));
  };

  const handleUploadSuccess = (doc: UploadedDoc) => {
    setDocuments((prev) => {
      const filtered = prev.filter((item) => item.filename !== doc.filename);
      return [doc, ...filtered];
    });
  };

  const sendQuery = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || loading) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: trimmed,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);
    const startTime = performance.now();

    try {
      const res = await apiClient.post('/api/policy/query', {
        question: trimmed,
        n_results: 4,
      });

      const elapsed = Math.round(performance.now() - startTime);

      const rawSources = res.data.sources || res.data.context || [];
      const normalizedSources: SourceChunk[] = Array.isArray(rawSources)
        ? rawSources.map((s: any, idx: number) =>
            typeof s === 'string'
              ? { filename: `Policy Chunk #${idx + 1}`, text: s }
              : {
                  filename: s.filename || s.metadata?.filename || 'Policy Document',
                  chunk_index: s.chunk_index ?? s.metadata?.chunk_index,
                  text: s.text || s.document || s.content || '',
                  score: s.score ?? s.distance,
                }
          )
        : [];

      const assistantMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: res.data.answer || res.data.response || 'No response returned.',
        sources: normalizedSources,
        latencyMs: elapsed,
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: any) {
      const errMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content:
          err.response?.data?.detail ||
          'Error retrieving policy context. Verify FastAPI and ChromaDB are running.',
      };
      setMessages((prev) => [...prev, errMsg]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-screen flex bg-zinc-50 text-zinc-900 overflow-hidden">
      {/* Left Sidebar */}
      <aside className="w-60 bg-white border-r border-zinc-200 flex flex-col justify-between shrink-0">
        <div className="p-3 space-y-4">
          {/* Brand Header */}
          <div className="h-9 px-2 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="h-6 w-6 rounded bg-zinc-900 text-white flex items-center justify-center font-semibold text-[13px]">
                P
              </div>
              <span className="font-semibold text-sm tracking-tight">PolicyOS</span>
            </div>
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-100 text-zinc-600 border border-zinc-200">
              RAG
            </span>
          </div>

          {/* Primary Actions */}
          <div className="space-y-1">
            <button
              onClick={handleNewSession}
              className="w-full h-8 px-2.5 rounded-md text-[13px] font-medium text-zinc-700 hover:bg-zinc-100 flex items-center gap-2 transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-zinc-500" />
              <span>New Session</span>
            </button>
            <button
              onClick={() => setDrawerOpen(true)}
              className="w-full h-8 px-2.5 rounded-md text-[13px] font-medium text-zinc-700 hover:bg-zinc-100 flex items-center justify-between transition cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <FilePlus2 className="w-3.5 h-3.5 text-zinc-500" />
                <span>Knowledge Base</span>
              </span>
              {documents.length > 0 && (
                <span className="text-[10px] font-mono px-1.5 rounded bg-zinc-100 text-zinc-600">
                  {documents.length}
                </span>
              )}
            </button>
          </div>

          {/* System Telemetry Pill */}
          <div className="pt-3 border-t border-zinc-100 px-2 space-y-2">
            <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
              Pipeline Status
            </div>
            <div className="space-y-1.5 text-[13px] text-zinc-600">
              <div className="flex items-center justify-between">
                <span>Vector Store</span>
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-zinc-900">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Chroma
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Inference</span>
                <span className="font-mono text-[11px] text-zinc-900">Groq LPU</span>
              </div>
            </div>
          </div>
        </div>

        {/* User Footer */}
        <div className="p-3 border-t border-zinc-200 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[13px] font-medium text-zinc-900 truncate">{userEmail}</p>
            <p className="text-[10px] font-mono text-zinc-500">RBAC VERIFIED</p>
          </div>
          <button
            onClick={handleLogout}
            title="Sign out"
            className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100 transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <main className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="h-14 px-6 bg-white border-b border-zinc-200 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 text-[13px] text-zinc-500">
            <Terminal className="w-3.5 h-3.5 text-zinc-400" />
            <span>enterprise_policies</span>
            <span>/</span>
            <span className="text-zinc-900 font-medium">Grounded Query</span>
          </div>

          <button
            onClick={() => setDrawerOpen(true)}
            className="h-8 px-3 rounded-md bg-white border border-zinc-200 hover:border-zinc-300 hover:bg-zinc-50 text-[13px] font-medium text-zinc-700 flex items-center gap-1.5 transition cursor-pointer"
          >
            <FilePlus2 className="w-3.5 h-3.5 text-zinc-500" />
            <span>Upload Policy PDF</span>
          </button>
        </header>

        {/* Conversation Feed */}
        <div className="flex-1 overflow-y-auto px-6 py-8">
          <div className="max-w-3xl mx-auto">
            {messages.length === 0 ? (
              <div className="py-12 space-y-8">
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-zinc-100 border border-zinc-200 text-[11px] font-mono text-zinc-600">
                    <Sparkles className="w-3 h-3 text-indigo-600" />
                    <span>Zero-Hallucination Policy Retrieval</span>
                  </div>
                  <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
                    Ask a question about company policy
                  </h1>
                  <p className="text-sm text-zinc-500 max-w-xl">
                    Responses are synthesized strictly from indexed PDF chunks matching your
                    access scope. Upload new policies anytime via the Knowledge Base drawer.
                  </p>
                </div>

                <div className="grid sm:grid-cols-3 gap-3">
                  {STARTER_PROMPTS.map((prompt, i) => (
                    <button
                      key={i}
                      onClick={() => sendQuery(prompt)}
                      className="p-3.5 rounded-lg bg-white border border-zinc-200 hover:border-zinc-300 hover:bg-zinc-50/80 text-left transition flex flex-col justify-between gap-3 cursor-pointer"
                    >
                      <p className="text-[13px] text-zinc-700 leading-relaxed">{prompt}</p>
                      <span className="text-[11px] font-mono text-zinc-400">Run query →</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                {messages.map((msg) => (
                  <div key={msg.id} className="space-y-2">
                    {msg.role === 'user' ? (
                      <div className="flex justify-end">
                        <div className="max-w-xl px-4 py-2.5 rounded-lg bg-zinc-900 text-white text-sm leading-relaxed">
                          {msg.content}
                        </div>
                      </div>
                    ) : (
                      <div className="p-5 rounded-lg bg-white border border-zinc-200 space-y-4">
                        <div className="flex items-center justify-between border-b border-zinc-100 pb-2.5">
                          <span className="text-[13px] font-semibold text-zinc-900">
                            PolicyOS Synthesis
                          </span>
                          {msg.latencyMs && (
                            <span className="text-[11px] font-mono text-zinc-400">
                              {msg.latencyMs}ms
                            </span>
                          )}
                        </div>

                        <div className="text-sm text-zinc-800 leading-relaxed whitespace-pre-wrap">
                          {msg.content}
                        </div>

                        {/* Collapsible Citations */}
                        {msg.sources && msg.sources.length > 0 && (
                          <div className="pt-2 border-t border-zinc-100">
                            <button
                              onClick={() => toggleSources(msg.id)}
                              className="inline-flex items-center gap-1.5 text-[13px] font-medium text-indigo-600 hover:text-indigo-700 cursor-pointer"
                            >
                              <BookOpen className="w-3.5 h-3.5" />
                              <span>
                                {msg.sources.length} Verified Source{' '}
                                {msg.sources.length === 1 ? 'Chunk' : 'Chunks'}
                              </span>
                              {expandedSources[msg.id] ? (
                                <ChevronDown className="w-3.5 h-3.5" />
                              ) : (
                                <ChevronRight className="w-3.5 h-3.5" />
                              )}
                            </button>

                            {expandedSources[msg.id] && (
                              <div className="mt-3 space-y-2">
                                {msg.sources.map((src, idx) => (
                                  <div
                                    key={idx}
                                    className="p-3 rounded-md bg-zinc-50 border border-zinc-200 text-[13px] space-y-1"
                                  >
                                    <div className="flex items-center justify-between font-mono text-[11px] text-zinc-600">
                                      <span className="font-medium text-zinc-900">
                                        {src.filename}
                                      </span>
                                      {src.chunk_index !== undefined && (
                                        <span>chunk #{src.chunk_index}</span>
                                      )}
                                    </div>
                                    <p className="text-zinc-600 leading-relaxed line-clamp-4">
                                      {src.text}
                                    </p>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}

                {loading && (
                  <div className="p-4 rounded-lg bg-white border border-zinc-200 flex items-center gap-3 text-[13px] text-zinc-500">
                    <span className="h-2 w-2 rounded-full bg-indigo-600 animate-pulse" />
                    <span className="font-mono">
                      Searching vector index & synthesizing response...
                    </span>
                  </div>
                )}
                <div ref={bottomRef} />
              </div>
            )}
          </div>
        </div>

        {/* Sticky Input Bar */}
        <div className="p-4 bg-zinc-50 border-t border-zinc-200">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendQuery(input);
            }}
            className="max-w-3xl mx-auto relative flex items-center"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about leave policies, security compliance, reimbursement limits..."
              className="w-full h-11 pl-4 pr-12 rounded-lg bg-white border border-zinc-300 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 transition"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              className="absolute right-1.5 h-8 w-8 rounded-md bg-zinc-900 hover:bg-zinc-800 disabled:bg-zinc-200 disabled:text-zinc-400 text-white flex items-center justify-center transition cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      </main>

      {/* Slide-over Document Drawer */}
      <DocumentDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        documents={documents}
        onUploadSuccess={handleUploadSuccess}
        onSyncDocuments={setDocuments}
      />
    </div>
  );
};