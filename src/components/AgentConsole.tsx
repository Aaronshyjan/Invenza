import React, { useState, useEffect } from 'react';
import { 
  Sparkles, 
  Send, 
  Cpu, 
  Database, 
  Layers, 
  ShieldCheck, 
  ChevronRight, 
  CheckCircle2, 
  Clock, 
  FileText, 
  Code2, 
  Search,
  RefreshCw,
  Terminal,
  MessageSquare,
  TrendingUp,
  ShieldAlert,
  Target,
  Lightbulb,
  Award,
  Check,
  Activity,
  ArrowRight
} from 'lucide-react';
import { AgentQueryResult, Product, Store } from '../types';
import { formatINR } from '../utils/currency';

interface AgentConsoleProps {
  stores: Store[];
  products: Product[];
  initialStoreId?: string;
  initialProductId?: string;
  autoRunQuery?: string;
  onClearAutoRun?: () => void;
  onNavigateTab: (tab: string) => void;
}

const getStepColorClass = (idx: number) => {
  const colors = [
    { text: 'text-blue-500', bg: 'bg-blue-50', border: 'border-b-blue-500', badgeText: 'text-blue-700' },
    { text: 'text-emerald-500', bg: 'bg-emerald-50', border: 'border-b-emerald-500', badgeText: 'text-emerald-700' },
    { text: 'text-purple-500', bg: 'bg-purple-50', border: 'border-b-purple-500', badgeText: 'text-purple-700' },
    { text: 'text-amber-500', bg: 'bg-amber-50', border: 'border-b-amber-500', badgeText: 'text-amber-700' },
    { text: 'text-orange-500', bg: 'bg-orange-50', border: 'border-b-orange-500', badgeText: 'text-orange-700' },
    { text: 'text-teal-500', bg: 'bg-teal-50', border: 'border-b-teal-500', badgeText: 'text-teal-700' },
    { text: 'text-indigo-500', bg: 'bg-indigo-50', border: 'border-b-indigo-500', badgeText: 'text-indigo-700' },
  ];
  return colors[idx % colors.length];
};

const getStepIcon = (name: string) => {
  const n = name.toLowerCase();
  if (n.includes('parse') || n.includes('understand')) return <MessageSquare className="w-4 h-4" />;
  if (n.includes('retrieve') || n.includes('search') || n.includes('fetch')) return <Search className="w-4 h-4" />;
  if (n.includes('data') || n.includes('database')) return <Database className="w-4 h-4" />;
  if (n.includes('forecast') || n.includes('predict')) return <TrendingUp className="w-4 h-4" />;
  if (n.includes('risk') || n.includes('assess')) return <ShieldAlert className="w-4 h-4" />;
  if (n.includes('optimize') || n.includes('plan')) return <Target className="w-4 h-4" />;
  if (n.includes('explain') || n.includes('reason')) return <Lightbulb className="w-4 h-4" />;
  if (n.includes('recommend') || n.includes('create')) return <Award className="w-4 h-4" />;
  if (n.includes('final') || n.includes('response')) return <Check className="w-4 h-4" />;
  return <Activity className="w-4 h-4" />;
};

export const AgentConsole: React.FC<AgentConsoleProps> = ({
  stores,
  products,
  initialStoreId,
  initialProductId,
  autoRunQuery,
  onClearAutoRun,
  onNavigateTab
}) => {
  const [queryInput, setQueryInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [agentResult, setAgentResult] = useState<AgentQueryResult | null>(null);
  const [activeAccordion, setActiveAccordion] = useState<'response' | 'tools' | 'vector' | 'graph'>('response');


  const handleRunAgent = async (queryToRun?: string) => {
    const q = queryToRun || queryInput;
    if (!q.trim()) return;

    setIsProcessing(true);
    setAgentResult(null);
    try {
      const res = await fetch('/api/agent/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: q,
          product_id: initialProductId || 'P0001',
          store_id: initialStoreId || 'S001'
        })
      });
      if (!res.ok) {
        const error = await res.json().catch(() => ({}));
        throw new Error(error.message || error.error || 'Agent execution failed');
      }
      const data = await res.json();
      setAgentResult(data);
      setActiveAccordion('response');
    } catch (err: any) {
      alert(err.message || 'Error processing query');
    } finally {
      setIsProcessing(false);
    }
  };

  useEffect(() => {
    if (autoRunQuery) {
      setQueryInput(autoRunQuery);
      handleRunAgent(autoRunQuery);
      if (onClearAutoRun) onClearAutoRun();
    }
  }, [autoRunQuery]);



  return (
    <div id="agent-console" className={`space-y-5 p-4 rounded-2xl bg-slate-50/50 backdrop-blur-xl min-h-[80vh] border border-white/60 shadow-inner flex flex-col transition-all duration-1000 ease-in-out ${(!agentResult && !isProcessing) ? 'justify-center pb-[10vh]' : 'justify-start'}`}>
      {/* Agent Header & Input Bar */}
      <div className="bg-white/70 backdrop-blur-2xl border border-white/80 rounded-2xl p-6 shadow-xl shadow-teal-100/50 transition-all">
        <div className="flex items-center gap-4 mb-5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-400 to-cyan-500 text-white flex items-center justify-center shadow-lg shadow-teal-200">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-extrabold text-slate-800 uppercase tracking-widest font-sans">AI Agent Console <span className="text-teal-600 font-normal">| Project Nebula</span></h3>
            <p className="text-xs text-slate-500 mt-1 font-medium">
              Orchestrates deterministic inventory math, MCP tool execution, and Pinecone vector retrieval.
            </p>
          </div>
        </div>

        {/* Input Field */}
        <div className="flex gap-4">
          <div className="relative flex-1 group">
            <input
              id="agent-query-input"
              type="text"
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleRunAgent()}
              placeholder="Ask the agent anything..."
              className="w-full bg-white/90 border border-slate-200 group-hover:border-teal-400 rounded-xl px-5 py-3.5 text-sm text-slate-800 placeholder-slate-400 focus:ring-4 focus:ring-teal-50 focus:border-teal-500 focus:outline-hidden transition-all shadow-sm"
            />
          </div>
          <button
            id="run-agent-query-btn"
            onClick={() => handleRunAgent()}
            disabled={isProcessing}
            className="px-6 py-3.5 bg-gradient-to-r from-teal-500 to-cyan-600 hover:from-teal-600 hover:to-cyan-700 disabled:opacity-50 text-white rounded-xl text-sm font-bold transition-all flex items-center gap-2 cursor-pointer shadow-lg shadow-teal-200 hover:shadow-teal-300 shrink-0 uppercase tracking-wide"
          >
            {isProcessing ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Processing...</span>
              </>
            ) : (
              <>
                <span>Execute Graph</span>
                <ChevronRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>


      </div>

      {/* Loading Skeleton */}
      {isProcessing && !agentResult && (
        <div className="space-y-6 animate-in fade-in duration-500 mt-6">
          <div className="bg-white/80 backdrop-blur-2xl rounded-2xl p-6 shadow-xl shadow-slate-200/50 border border-slate-100 relative overflow-hidden">
             <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-teal-400 via-cyan-400 to-blue-400 opacity-50 animate-pulse"></div>
             
             <div className="flex items-center justify-between mb-6 mt-1">
               <span className="text-xs font-bold uppercase tracking-widest text-slate-700 flex items-center gap-2.5">
                 <Layers className="w-4 h-4 text-teal-500 animate-bounce" />
                 <span>Orchestrating Graph Engine...</span>
               </span>
               <span className="text-[10px] text-amber-700 bg-amber-50 px-3 py-1.5 rounded-full border border-amber-200 font-mono flex items-center gap-1.5 font-bold animate-pulse">
                 <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                 Computing
               </span>
             </div>

             <div className="flex flex-nowrap items-center gap-3 pt-2 overflow-x-auto pb-4 scrollbar-thin">
               {[1, 2, 3, 4, 5].map((step, idx) => {
                 const theme = getStepColorClass(idx);
                 return (
                   <React.Fragment key={idx}>
                     <div className={`bg-white border border-slate-200 rounded-xl p-4 flex flex-col w-48 shrink-0 opacity-60 shadow-xs border-b-4 ${theme.border}`}>
                       <div className="flex justify-between items-start mb-4">
                         <div className={`w-8 h-8 rounded-full flex items-center justify-center ${theme.bg} ${theme.text}`}>
                           <RefreshCw className="w-4 h-4 animate-spin" />
                         </div>
                         <div className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${theme.bg} ${theme.badgeText}`}>
                           {String(idx + 1).padStart(2, '0')}
                         </div>
                       </div>
                       <div className="h-3 w-24 bg-slate-200 rounded animate-pulse mb-2"></div>
                       <div className="h-2 w-32 bg-slate-100 rounded animate-pulse"></div>
                       <div className="h-2 w-20 bg-slate-100 rounded animate-pulse mt-1"></div>
                     </div>
                     {idx < 4 && <ArrowRight className="w-4 h-4 text-slate-300 shrink-0" />}
                   </React.Fragment>
                 );
               })}
             </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2 bg-white rounded-2xl p-6 border border-slate-100 shadow-xl shadow-slate-200/50 h-64">
              <div className="h-4 w-32 bg-slate-200 rounded animate-pulse mb-6"></div>
              <div className="space-y-3">
                <div className="h-3 w-full bg-slate-100 rounded animate-pulse"></div>
                <div className="h-3 w-5/6 bg-slate-100 rounded animate-pulse"></div>
                <div className="h-3 w-4/6 bg-slate-100 rounded animate-pulse"></div>
              </div>
            </div>
            <div className="md:col-span-1 bg-white rounded-2xl p-6 border border-slate-100 shadow-xl shadow-slate-200/50 h-64">
              <div className="h-4 w-24 bg-slate-200 rounded animate-pulse mb-6"></div>
              <div className="h-24 w-full bg-slate-100 rounded-xl animate-pulse"></div>
            </div>
          </div>
        </div>
      )}

      {/* Main Agent Workspace */}
      {agentResult && !isProcessing && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-6 duration-700">
          {/* LangGraph Visual State Execution Track */}
          <div className="bg-white/80 backdrop-blur-2xl rounded-2xl p-6 shadow-xl shadow-slate-200/50 border border-white relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-teal-400 via-cyan-400 to-blue-400 opacity-80"></div>
            <div className="flex items-center justify-between mb-6 mt-1">
              <span className="text-xs font-bold uppercase tracking-widest text-slate-700 flex items-center gap-2.5">
                <Layers className="w-4 h-4 text-teal-500" />
                <span>Graph Execution Trace</span>
              </span>
              <span className="text-[10px] text-teal-700 bg-teal-50 px-3 py-1.5 rounded-full border border-teal-100 font-mono flex items-center gap-1.5 font-bold shadow-sm">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Execution Complete
              </span>
            </div>

            {/* Horizontal Compact Flowchart */}
             <div className="flex flex-nowrap items-center gap-3 pt-2 overflow-x-auto pb-4 scrollbar-thin">
               {agentResult.graphTrace.map((step, idx) => {
                 const theme = getStepColorClass(idx);
                 return (
                   <React.Fragment key={step.nodeId}>
                     <div className={`bg-white border border-slate-200 rounded-xl p-4 flex flex-col w-48 shrink-0 shadow-xs border-b-4 ${theme.border} hover:shadow-md transition-all cursor-default`}>
                       <div className="flex justify-between items-start mb-4">
                         <div className={`w-8 h-8 rounded-full flex items-center justify-center ${theme.bg} ${theme.text}`}>
                           {getStepIcon(step.nodeName)}
                         </div>
                         <div className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${theme.bg} ${theme.badgeText}`}>
                           {String(idx + 1).padStart(2, '0')}
                         </div>
                       </div>
                       <div className="text-sm font-bold text-slate-800 leading-tight truncate" title={step.nodeName}>
                         {step.nodeName}
                       </div>
                       <div className="mt-1 text-[11px] text-slate-500 leading-relaxed truncate" title={step.toolCalls && step.toolCalls.length > 0 ? step.toolCalls.join(', ') : step.status}>
                         {step.toolCalls && step.toolCalls.length > 0 && step.toolCalls[0] 
                           ? step.toolCalls.join(', ') 
                           : (step.status === 'success' || step.status === 'SUCCESS' ? 'Completed successfully' : step.status)}
                       </div>
                     </div>
                     {idx < agentResult.graphTrace.length - 1 && (
                       <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                     )}
                   </React.Fragment>
                 );
               })}
             </div>
          </div>

          {/* Navigation Sub-Tabs for Result Inspection */}
          <div className="flex items-center gap-2 border-b border-slate-200 pb-0 px-2">
            <button
              onClick={() => setActiveAccordion('response')}
              className={`px-4 py-2 text-[11px] font-bold rounded-t-lg transition-all flex items-center gap-1.5 border-b-2 ${
                activeAccordion === 'response' ? 'border-teal-500 text-teal-700 bg-white shadow-sm' : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-white/50'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Output Analysis</span>
            </button>

            <button
              onClick={() => setActiveAccordion('tools')}
              className={`px-4 py-2 text-[11px] font-bold rounded-t-lg transition-all flex items-center gap-1.5 border-b-2 ${
                activeAccordion === 'tools' ? 'border-teal-500 text-teal-700 bg-white shadow-sm' : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-white/50'
              }`}
            >
              <Terminal className="w-3.5 h-3.5" />
              <span>MCP Tools ({agentResult.toolExecutions.length})</span>
            </button>

            <button
              onClick={() => setActiveAccordion('vector')}
              className={`px-4 py-2 text-[11px] font-bold rounded-t-lg transition-all flex items-center gap-1.5 border-b-2 ${
                activeAccordion === 'vector' ? 'border-teal-500 text-teal-700 bg-white shadow-sm' : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-white/50'
              }`}
            >
              <Database className="w-3.5 h-3.5" />
              <span>Contexts ({agentResult.relevantContexts.length})</span>
            </button>
          </div>

          {/* Tab 1: Executive Grounded Response */}
          {activeAccordion === 'response' && (
            <div className="bg-white/90 backdrop-blur-2xl border border-white rounded-xl p-4 shadow-lg shadow-slate-200/50 space-y-4">
              <div className="prose prose-slate max-w-none text-[13px] leading-relaxed text-slate-700 space-y-2 whitespace-pre-wrap font-medium">
                {agentResult.answer}
              </div>

              {agentResult.structuredRecommendation && agentResult.structuredRecommendation.id && (
                <div className="mt-4 pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-gradient-to-r from-teal-50 to-cyan-50 p-4 rounded-xl border border-teal-100 relative overflow-hidden shadow-inner">
                  <div className="absolute top-0 left-0 w-1 h-full bg-teal-400"></div>
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-white shadow-sm flex items-center justify-center shrink-0 border border-teal-100">
                      <CheckCircle2 className="w-4 h-4 text-teal-500" />
                    </div>
                    <div>
                      <div className="font-extrabold text-teal-900 text-[13px]">
                        Action: Order {agentResult.structuredRecommendation.recommendedQuantity} Units ({formatINR(agentResult.structuredRecommendation.totalEstimatedCost)})
                      </div>
                      <div className="text-[10px] text-teal-700 mt-1 uppercase tracking-wider font-bold bg-white/60 inline-block px-1.5 py-0.5 rounded">
                        Status: Pending Human Approval
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => onNavigateTab('recommendations', { highlightRecommendationId: agentResult.structuredRecommendation.id.toString() })}
                    className="px-4 py-2 bg-white hover:bg-teal-600 hover:text-white text-teal-700 border border-teal-200 rounded-lg text-[11px] font-bold transition-all shadow-sm shrink-0 uppercase tracking-wide"
                  >
                    Review Order
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Tab 2: MCP Tool Executions */}
          {activeAccordion === 'tools' && (
            <div className="space-y-4">
              {agentResult.toolExecutions.map((log) => (
                <div key={log.id} className="bg-white/90 backdrop-blur-2xl border border-white rounded-2xl p-5 shadow-xl shadow-slate-200/50 text-xs">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
                    <div className="flex items-center gap-3">
                      <span className="font-mono font-bold text-teal-700 text-sm bg-teal-50 px-2 py-1 rounded">{log.toolName}</span>
                      <span className="px-2.5 py-1 bg-slate-100 text-slate-600 border border-slate-200 text-[10px] font-bold rounded uppercase tracking-wider shadow-sm">
                        {log.status}
                      </span>
                    </div>
                    <span className="text-slate-500 font-mono font-bold text-[11px] bg-slate-50 px-2.5 py-1 rounded border border-slate-100">{log.durationMs}ms</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 font-mono text-[11px]">
                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 shadow-inner">
                      <div className="font-bold text-slate-400 mb-3 uppercase tracking-widest text-[10px]">Arguments</div>
                      <pre className="text-slate-700 overflow-x-auto">{JSON.stringify(log.args, null, 2)}</pre>
                    </div>
                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 shadow-inner">
                      <div className="font-bold text-slate-400 mb-3 uppercase tracking-widest text-[10px]">Result Payload</div>
                      <pre className="text-teal-800 overflow-x-auto max-h-48">{JSON.stringify(log.result, null, 2)}</pre>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Tab 3: Pinecone Vector Contexts */}
          {activeAccordion === 'vector' && (
            <div className="space-y-4">
              {agentResult.relevantContexts.map((doc) => (
                <div key={doc.id} className="bg-white/90 backdrop-blur-2xl border border-white rounded-2xl p-5 shadow-xl shadow-slate-200/50 text-xs space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-3">
                      <span className="px-2.5 py-1 bg-slate-100 text-slate-600 border border-slate-200 text-[10px] font-bold rounded uppercase tracking-wider shadow-sm">
                        {doc.category}
                      </span>
                      <h4 className="font-bold text-slate-800 text-sm">{doc.title}</h4>
                    </div>
                    <span className="text-[11px] font-bold text-slate-500 bg-slate-50 px-2.5 py-1 rounded border border-slate-100 shadow-sm">
                      Score: <strong className="text-teal-600">{doc.similarityScore}</strong>
                    </span>
                  </div>
                  <p className="text-slate-600 bg-slate-50/50 p-4 rounded-xl border border-slate-100 leading-relaxed text-xs font-medium font-sans">
                    {doc.content}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
