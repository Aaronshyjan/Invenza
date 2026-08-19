import React from 'react';
import { 
  AlertTriangle, 
  TrendingUp, 
  Package, 
  Store as StoreIcon, 
  IndianRupee,
  ShieldAlert, 
  Clock, 
  CheckCircle2, 
  ArrowRight,
  Sparkles,
  Zap,
  BarChart3
} from 'lucide-react';
import { formatINR } from '../utils/currency';
import { Product, Recommendation, RiskAnalysis, Store } from '../types';

interface DashboardOverviewProps {
  summary: any;
  risks: RiskAnalysis[];
  recommendations: Recommendation[];
  stores: Store[];
  products: Product[];
  onNavigateTab: (tab: string, context?: { storeId?: string; productId?: string }) => void;
}

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({
  summary,
  risks,
  recommendations,
  stores,
  products,
  onNavigateTab
}) => {
  const criticalRisks = risks.filter(r => r.riskLevel === 'CRITICAL');
  const highRisks = risks.filter(r => r.riskLevel === 'HIGH');
  const pendingRecs = recommendations.filter(r => r.status === 'PENDING');

  return (
    <div id="dashboard-overview" className="space-y-5">
      {/* Critical Stockout Alert Banner */}
      {criticalRisks.length > 0 && (
        <div id="critical-stockout-banner" className="bg-rose-50 border border-rose-200 rounded-lg p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-rose-950 shadow-2xs">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded bg-rose-100 flex items-center justify-center text-rose-600 shrink-0">
              <ShieldAlert className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h4 className="font-bold text-rose-950 text-xs sm:text-sm">
                {criticalRisks.length} Critical Stockout Risk{criticalRisks.length > 1 ? 's' : ''} Active
              </h4>
              <p className="text-xs text-rose-800">
                Inventory level is below supplier lead-time demand threshold. Immediate replenishment authorization required.
              </p>
            </div>
          </div>
          <button
            id="view-critical-recommendations-btn"
            onClick={() => onNavigateTab('recommendations')}
            className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded text-xs font-bold transition flex items-center gap-1.5 shadow-2xs shrink-0 cursor-pointer"
          >
            <span>Authorize Orders ({pendingRecs.length})</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* High Density Metric Cards (4 Grid) */}
      <div id="kpi-metrics-grid" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Total SKUs */}
        <div id="kpi-card-products" className="bg-white p-4 border border-slate-200 rounded-lg shadow-2xs hover:border-slate-300 transition">
          <div className="flex items-center justify-between">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Managed SKUs</div>
            <Package className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{summary?.totalProducts || products.length}</div>
          <div className="text-[10px] text-teal-600 mt-1 font-semibold tracking-wide flex items-center gap-1">
            <span>+2.4% vs previous window</span>
          </div>
        </div>

        {/* Critical Stockouts */}
        <div id="kpi-card-critical-stockouts" className="bg-white p-4 border border-slate-200 rounded-lg shadow-2xs hover:border-slate-300 transition">
          <div className="flex items-center justify-between">
            <div className="text-[10px] font-bold text-rose-600 uppercase tracking-wider">Critical Stockouts</div>
            <ShieldAlert className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-2xl font-bold text-rose-600 mt-1">{criticalRisks.length}</div>
          <div className="text-[10px] text-slate-500 mt-1">
            Urgent DOIR breaches &bull; <span className="font-bold text-rose-600">{criticalRisks.length} Stores</span>
          </div>
        </div>

        {/* Inventory Value */}
        <div id="kpi-card-inventory-value" className="bg-white p-4 border border-slate-200 rounded-lg shadow-2xs hover:border-slate-300 transition">
          <div className="flex items-center justify-between">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Inventory Value</div>
            <IndianRupee className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1">
            {formatINR(summary?.totalInventoryValue || 482500)}
          </div>
          <div className="text-[10px] text-amber-600 mt-1 font-semibold tracking-wide">
            {summary?.totalInventoryUnits?.toLocaleString() || '18,450'} total units on-hand
          </div>
        </div>

        {/* Pending Decisions Card with Teal Highlight */}
        <div id="kpi-card-pending-approvals" className="bg-white p-4 border border-teal-200 bg-teal-50/50 rounded-lg shadow-2xs hover:border-teal-300 transition">
          <div className="flex items-center justify-between">
            <div className="text-[10px] font-bold text-teal-700 uppercase tracking-wider">Pending Decisions</div>
            <Clock className="w-4 h-4 text-teal-600" />
          </div>
          <div className="text-2xl font-bold text-teal-900 mt-1">{pendingRecs.length}</div>
          <div className="text-[10px] text-teal-700 mt-1 italic font-medium">
            Awaiting Manager Approval
          </div>
        </div>
      </div>

      {/* Main Grid: Urgent Risks Table + AI Decision Intelligence Sidebar */}
      <div className="flex flex-col gap-5">
        {/* High Priority Items Table */}
        <div className="bg-white border border-slate-200 rounded-lg shadow-2xs flex flex-col">
          <div className="p-3.5 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                Urgent Inventory Risk Matrix
              </h3>
              <p className="text-[11px] text-slate-500">
                Products with Days of Inventory Remaining (DOIR) below safety buffer
              </p>
            </div>
            <button
              id="view-all-risks-btn"
              onClick={() => onNavigateTab('inventory')}
              className="text-xs font-bold text-teal-600 hover:text-teal-700 flex items-center gap-1 cursor-pointer"
            >
              <span>View All ({risks.length})</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          <div className="overflow-x-auto flex-1">
            <table id="urgent-risks-table" className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-100">
                <tr>
                  <th className="py-2.5 px-3">SKU / Product</th>
                  <th className="py-2.5 px-3">Store</th>
                  <th className="py-2.5 px-3 text-right">On-Hand</th>
                  <th className="py-2.5 px-3 text-right">DOIR</th>
                  <th className="py-2.5 px-3 text-right">Lead Time</th>
                  <th className="py-2.5 px-3 text-center">Risk</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[...criticalRisks, ...highRisks].slice(0, 6).map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-2.5 px-3">
                      <div className="font-semibold text-slate-900">{item.productName}</div>
                      <div className="text-slate-400 font-mono text-[10px]">{item.sku}</div>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="font-medium text-slate-800">{item.storeId}</div>
                      <div className="text-slate-400 text-[10px]">{item.region}</div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold text-slate-900">
                      {item.currentInventory}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <span className={`font-bold ${item.daysOfInventoryRemaining < item.leadTimeDays ? 'text-rose-600' : 'text-amber-600'}`}>
                        {item.daysOfInventoryRemaining}d
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-600">
                      {item.leadTimeDays}d
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold ${
                        item.riskLevel === 'CRITICAL' 
                          ? 'bg-rose-100 text-rose-700' 
                          : 'bg-amber-100 text-amber-700'
                      }`}>
                        {item.riskLevel}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        id={`forecast-sku-${item.productId}-btn`}
                        onClick={() => onNavigateTab('forecast', { storeId: item.storeId, productId: item.productId })}
                        className="px-2 py-1 bg-teal-600 hover:bg-teal-700 text-white rounded text-[10px] font-bold transition cursor-pointer shadow-2xs"
                      >
                        Forecast
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};




