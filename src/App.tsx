import React, { useState, useEffect } from 'react';
import { 
  TrendingUp, 
  Package, 
  ShieldAlert, 
  CheckCircle2, 
  BarChart3, 
  Sparkles, 
  Database, 
  Layers, 
  Store as StoreIcon, 
  Clock, 
  RefreshCw,
  Cpu,
  ChevronRight,
  Menu,
  X,
  Play
} from 'lucide-react';
import { DashboardOverview } from './components/DashboardOverview';
import { ForecastWorkbench } from './components/ForecastWorkbench';
import { InventoryRiskMatrix } from './components/InventoryRiskMatrix';
import { RecommendationsQueue } from './components/RecommendationsQueue';
import { ModelEvaluationLab } from './components/ModelEvaluationLab';
import { AgentConsole } from './components/AgentConsole';
import { SupabaseStudio } from './components/SupabaseStudio';
import { ApprovalRecord, Product, Recommendation, RiskAnalysis, Store } from './types';

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('overview');
  const [products, setProducts] = useState<Product[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [risks, setRisks] = useState<RiskAnalysis[]>([]);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [approvals, setApprovals] = useState<ApprovalRecord[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  // Deep-linking context state across tabs
  const [contextStoreId, setContextStoreId] = useState<string>('S001');
  const [contextProductId, setContextProductId] = useState<string>('P0001');

  useEffect(() => {
    fetchAllData();
  }, []);

  const fetchAllData = async () => {
    setLoading(true);
    try {
      const [sumRes, prodRes, storeRes, riskRes, recRes] = await Promise.all([
        fetch('/api/dataset/summary'),
        fetch('/api/products'),
        fetch('/api/stores'),
        fetch('/api/inventory/risk'),
        fetch('/api/recommendations')
      ]);

      if (sumRes.ok) setSummary(await sumRes.json());
      if (prodRes.ok) setProducts(await prodRes.json());
      if (storeRes.ok) setStores(await storeRes.json());
      if (riskRes.ok) setRisks(await riskRes.json());
      if (recRes.ok) setRecommendations(await recRes.json());
    } catch (err) {
      console.error('Failed to load initial application state:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleNavigateTab = (tab: string, context?: { storeId?: string; productId?: string }) => {
    if (context?.storeId) setContextStoreId(context.storeId);
    if (context?.productId) setContextProductId(context.productId);
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  const pendingApprovalsCount = recommendations.filter(r => r.status === 'PENDING').length;
  const criticalRisksCount = risks.filter(r => r.riskLevel === 'CRITICAL').length;

  const navItems = [
    { id: 'overview', label: 'Dashboard Overview', icon: Layers },
    { id: 'forecast', label: 'Demand Forecasts', icon: TrendingUp },
    { id: 'inventory', label: 'Inventory Risk', icon: ShieldAlert, badge: criticalRisksCount > 0 ? criticalRisksCount : undefined, badgeColor: 'bg-rose-500 text-white' },
    { id: 'recommendations', label: 'Replenishment Hub', icon: CheckCircle2, badge: pendingApprovalsCount > 0 ? pendingApprovalsCount : undefined, badgeColor: 'bg-amber-500 text-slate-900' },
    { id: 'evaluation', label: 'Model Evaluation', icon: BarChart3 },
    { id: 'agent', label: 'AI Agent Console', icon: Sparkles },
    { id: 'database', label: 'Data & Database', icon: Database }
  ];

  return (
    <div className="flex h-screen w-full bg-slate-50 text-slate-900 font-sans overflow-hidden antialiased">
      {/* High Density Left Sidebar */}
      <aside 
        id="app-sidebar"
        className={`fixed inset-y-0 left-0 z-50 w-60 bg-slate-900 flex flex-col border-r border-slate-800 text-slate-400 transform transition-transform duration-200 ease-in-out md:static md:translate-x-0 shrink-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5 text-white font-bold tracking-tight">
            <div className="w-6 h-6 rounded-md bg-gradient-to-br from-teal-300 via-teal-500 to-cyan-600 flex items-center justify-center text-[11px] text-slate-950 font-black shadow-xs ring-1 ring-teal-300/30">
              I
            </div>
            <span className="text-sm font-extrabold tracking-wider text-slate-100">INVENZA</span>
          </div>
          <button 
            onClick={() => setMobileMenuOpen(false)}
            className="md:hidden text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Section */}
        <div className="flex-1 py-3 space-y-0.5 overflow-y-auto">
          <div className="px-4 py-2 text-[10px] font-bold text-slate-500 uppercase tracking-widest">
            Decision Support
          </div>

          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                id={`sidebar-nav-${item.id}`}
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full px-4 py-2 flex items-center gap-2.5 transition-colors cursor-pointer text-left ${
                  isActive 
                    ? 'bg-slate-800 text-teal-400 border-r-2 border-teal-400 font-semibold text-xs' 
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50 text-xs font-medium'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-teal-400' : 'text-slate-500'}`} />
                <span className="truncate">{item.label}</span>
                {item.badge !== undefined && (
                  <span className={`ml-auto text-[10px] font-bold px-1.5 py-0.2 rounded ${item.badgeColor || 'bg-teal-500 text-slate-900'}`}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>


      </aside>

      {/* Mobile Menu Backdrop */}
      {mobileMenuOpen && (
        <div 
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-40 bg-slate-900/60 backdrop-blur-xs md:hidden"
        />
      )}

      {/* Main High Density Workspace Area */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        {/* Top Header */}
        <header id="main-header" className="bg-white border-b border-slate-200 px-5 py-3.5 flex items-center justify-between shrink-0 shadow-2xs">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-1 text-slate-600 hover:text-slate-900"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-900">
                {activeTab === 'overview' && 'Decision Support Dashboard'}
                {activeTab === 'forecast' && 'Demand Forecasting Workbench'}
                {activeTab === 'inventory' && 'Stockout & Safety Buffer Matrix'}
                {activeTab === 'recommendations' && 'Replenishment Approval Queue'}
                {activeTab === 'evaluation' && 'Model Benchmark & Evaluation Lab'}
                {activeTab === 'agent' && 'LangGraph Agent Console'}
                {activeTab === 'database' && 'Kaggle Dataset & Database Schema'}
              </h1>
              <p className="text-xs text-slate-500">
                Forecasting Engine: <span className="font-semibold text-teal-600 underline decoration-teal-300">Multi-Feature Ensemble Regressor</span> &bull; 90-Day History Window
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2">
            <button
              id="header-refresh-btn"
              onClick={fetchAllData}
              disabled={loading}
              className="px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-md shadow-2xs flex items-center gap-1.5 transition cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh Data</span>
            </button>

            <button
              id="header-new-forecast-btn"
              onClick={() => handleNavigateTab('forecast')}
              className="px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-md shadow-2xs flex items-center gap-1.5 transition cursor-pointer"
            >
              <Play className="w-3 h-3 fill-current" />
              <span>Run Forecast</span>
            </button>
          </div>
        </header>

        {/* Content Scrollable Workspace */}
        <main id="main-content" className="flex-1 overflow-y-auto p-5 space-y-5 bg-slate-50">
          {loading && !products.length ? (
            <div className="h-96 flex flex-col items-center justify-center text-slate-500">
              <RefreshCw className="w-8 h-8 animate-spin text-teal-600 mb-3" />
              <p className="text-sm font-semibold">Loading Retail Ingestion & Time-Series Engine...</p>
            </div>
          ) : (
            <>
              {activeTab === 'overview' && (
                <DashboardOverview
                  summary={summary}
                  risks={risks}
                  recommendations={recommendations}
                  stores={stores}
                  products={products}
                  onNavigateTab={handleNavigateTab}
                />
              )}

              {activeTab === 'forecast' && (
                <ForecastWorkbench
                  stores={stores}
                  products={products}
                  initialStoreId={contextStoreId}
                  initialProductId={contextProductId}
                />
              )}

              {activeTab === 'inventory' && (
                <InventoryRiskMatrix
                  risks={risks}
                  stores={stores}
                  products={products}
                  onNavigateTab={handleNavigateTab}
                />
              )}

              {activeTab === 'recommendations' && (
                <RecommendationsQueue
                  recommendations={recommendations}
                  approvals={approvals}
                  onRefresh={fetchAllData}
                  onNavigateTab={handleNavigateTab}
                />
              )}

              {activeTab === 'evaluation' && (
                <ModelEvaluationLab
                  stores={stores}
                  products={products}
                />
              )}

              {activeTab === 'agent' && (
                <AgentConsole
                  stores={stores}
                  products={products}
                  initialStoreId={contextStoreId}
                  initialProductId={contextProductId}
                  onNavigateTab={handleNavigateTab}
                />
              )}

              {activeTab === 'database' && (
                <SupabaseStudio
                  products={products}
                  stores={stores}
                  risks={risks}
                  recommendations={recommendations}
                  approvals={approvals}
                  onRefreshData={fetchAllData}
                />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
