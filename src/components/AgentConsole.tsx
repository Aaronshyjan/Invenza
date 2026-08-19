import React, { useState } from 'react';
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
  Terminal
} from 'lucide-react';
import { AgentQueryResult, Product, Store } from '../types';
import { formatINR } from '../utils/currency';

interface AgentConsoleProps {
  stores: Store[];
  products: Product[];
  initialStoreId?: string;
  initialProductId?: string;
  onNavigateTab: (tab: string) => void;
}

export const AgentConsole: React.FC<AgentConsoleProps> = ({
  stores,
  products,
  initialStoreId,
  initialProductId,
  onNavigateTab
}) => {
  const [queryInput, setQueryInput] = useState('Why should we reorder SKU-1042 (Wireless Headphones) for Store S001?');
  const [isProcessing, setIsProcessing] = useState(false);
  const [agentResult, setAgentResult] = useState<AgentQueryResult | null>(null);
  const [activeAccordion, setActiveAccordion] = useState<'response' | 'tools' | 'vector' | 'graph'>('response');

  const samplePrompts = [
    'Why should we reorder SKU-1042 (Wireless Headphones) for Store S001?',
    'Which products are at high stockout risk across all stores?',
    'What products need replenishment this week at Store S002?',
    'Evaluate forecasting models for SKU-2081 Ergonomic Chair at Store S001.',
    'Explain the safety stock formula and lead time demand for SKU-4029 (OLED TV).'
  ];

  const handleRunAgent = async (queryToRun?: string) => {
    const q = queryToRun || queryInput;
    if (!q.trim()) return;

    setIsProcessing(true);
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

  return (
    <div id="agent-console" className="space-y-5 p-4 rounded-2xl bg-slate-50/50 backdrop-blur-xl min-h-full border border-white/60 shadow-inner">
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
              placeholder="Describe the next task or node to execute..."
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

        {/* Quick Suggestion Pills */}
        <div className="mt-5 flex flex-wrap items-center gap-2.5">
          <span className="text-[10px] font-bold text-slate-400 mr-1 uppercase tracking-wider">Sample Prompts:</span>
          {samplePrompts.map((prompt, idx) => (
            <button
              key={idx}
              onClick={() => {
                setQueryInput(prompt);
                handleRunAgent(prompt);
              }}
              className="text-[11px] font-medium bg-white/60 hover:bg-teal-50 hover:border-teal-200 text-slate-600 hover:text-teal-700 px-3 py-1.5 rounded-full transition-all cursor-pointer border border-slate-200 shadow-sm"
            >
              {prompt.length > 55 ? prompt.slice(0, 55) + '...' : prompt}
            </button>
          ))}
        </div>
      </div>

      {/* Main Agent Workspace */}
      {agentResult && (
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

            {/* Horizontal Nodes Pipeline */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-4">
              {agentResult.graphTrace.map((step, idx) => (
                <div 
                  key={step.nodeId}
                  className="bg-white border border-slate-100 rounded-xl p-3.5 flex flex-col justify-between hover:border-teal-300 hover:shadow-lg hover:shadow-teal-100 transition-all text-[10px] relative group shadow-sm"
                >
                  <div className="absolute -inset-0.5 bg-gradient-to-r from-teal-100 to-cyan-100 rounded-xl blur opacity-0 group-hover:opacity-100 transition duration-500 -z-10"></div>
                  <div className="relative">
                    <div className="flex items-center justify-between text-[9px] text-slate-400 mb-2 font-medium">
                      <span className="uppercase tracking-wider">Node {idx + 1}</span>
                      <span className="font-mono text-cyan-600 bg-cyan-50 px-1.5 rounded">{step.durationMs}ms</span>
                    </div>
                    <div className="font-bold text-slate-800 leading-snug">{step.nodeName}</div>
                  </div>
                  <div className="relative mt-3 pt-2 border-t border-slate-100 text-[9px] text-slate-500 font-medium truncate group-hover:text-teal-600 transition-colors">
                    {step.toolCalls ? `MCP: ${step.toolCalls.join(', ')}` : step.status}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Navigation Sub-Tabs for Result Inspection */}
          <div className="flex items-center gap-2 border-b border-slate-200 pb-0 px-2">
            <button
              onClick={() => setActiveAccordion('response')}
              className={`px-5 py-3 text-xs font-bold rounded-t-xl transition-all flex items-center gap-2 border-b-2 ${
                activeAccordion === 'response' ? 'border-teal-500 text-teal-700 bg-white shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]' : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-white/50'
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>Output Analysis</span>
            </button>

            <button
              onClick={() => setActiveAccordion('tools')}
              className={`px-5 py-3 text-xs font-bold rounded-t-xl transition-all flex items-center gap-2 border-b-2 ${
                activeAccordion === 'tools' ? 'border-teal-500 text-teal-700 bg-white shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]' : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-white/50'
              }`}
            >
              <Terminal className="w-4 h-4" />
              <span>MCP Tools ({agentResult.toolExecutions.length})</span>
            </button>

            <button
              onClick={() => setActiveAccordion('vector')}
              className={`px-5 py-3 text-xs font-bold rounded-t-xl transition-all flex items-center gap-2 border-b-2 ${
                activeAccordion === 'vector' ? 'border-teal-500 text-teal-700 bg-white shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]' : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-white/50'
              }`}
            >
              <Database className="w-4 h-4" />
              <span>Contexts ({agentResult.relevantContexts.length})</span>
            </button>
          </div>

          {/* Tab 1: Executive Grounded Response */}
          {activeAccordion === 'response' && (
            <div className="bg-white/90 backdrop-blur-2xl border border-white rounded-2xl p-6 shadow-xl shadow-slate-200/50 space-y-5">
              <div className="prose prose-slate max-w-none text-sm leading-relaxed text-slate-700 space-y-3 whitespace-pre-wrap font-medium">
                <div className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-3 flex justify-between border-b border-slate-100 pb-2">
                  <span>JSON Payload</span>
                  <span>Agent Output</span>
                </div>
                {agentResult.answer}
              </div>

              {agentResult.structuredRecommendation && (
                <div className="mt-5 pt-5 border-t border-slate-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-gradient-to-r from-teal-50 to-cyan-50 p-5 rounded-2xl border border-teal-100 relative overflow-hidden shadow-inner">
                  <div className="absolute top-0 left-0 w-1.5 h-full bg-teal-400"></div>
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-white shadow-sm flex items-center justify-center shrink-0 border border-teal-100">
                      <CheckCircle2 className="w-5 h-5 text-teal-500" />
                    </div>
                    <div>
                      <div className="font-extrabold text-teal-900 text-sm">
                        Action: Order {agentResult.structuredRecommendation.recommendedQuantity} Units ({formatINR(agentResult.structuredRecommendation.totalEstimatedCost)})
                      </div>
                      <div className="text-[11px] text-teal-700 mt-1 uppercase tracking-wider font-bold bg-white/60 inline-block px-2 py-0.5 rounded">
                        Status: Pending Human Approval
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => onNavigateTab('recommendations')}
                    className="px-5 py-2.5 bg-white hover:bg-teal-600 hover:text-white text-teal-700 border border-teal-200 rounded-xl text-xs font-bold transition-all shadow-sm shrink-0 uppercase tracking-wide"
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
