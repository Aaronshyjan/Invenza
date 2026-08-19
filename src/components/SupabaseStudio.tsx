import React, { useState, useEffect } from 'react';
import { formatINR } from '../utils/currency';
import { 
  Database, 
  Table as TableIcon, 
  RefreshCw, 
  CheckCircle2, 
  Filter, 
  Search, 
  Layers, 
  Server,
  FileSpreadsheet
} from 'lucide-react';
import { ApprovalRecord, Product, Recommendation, RiskAnalysis, SalesRecord, Store } from '../types';

interface SupabaseStudioProps {
  products: Product[];
  stores: Store[];
  risks: RiskAnalysis[];
  recommendations: Recommendation[];
  approvals: ApprovalRecord[];
  onRefreshData: () => void;
}

export const SupabaseStudio: React.FC<SupabaseStudioProps> = ({
  products,
  stores,
  risks,
  recommendations,
  approvals,
  onRefreshData
}) => {
  const [selectedTable, setSelectedTable] = useState<'products' | 'stores' | 'inventory' | 'risk_analysis' | 'recommendations' | 'approvals'>('products');
  const [isReloading, setIsReloading] = useState(false);
  const [searchFilter, setSearchFilter] = useState('');

  const handleReloadDataset = async () => {
    setIsReloading(true);
    try {
      const res = await fetch('/api/dataset/reload', { method: 'POST' });
      if (!res.ok) throw new Error('Failed to reload dataset');
      onRefreshData();
    } catch (err: any) {
      alert(err.message || 'Error reloading dataset');
    } finally {
      setIsReloading(false);
    }
  };

  const renderTableContent = () => {
    switch (selectedTable) {
      case 'products':
        return (
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-2 px-2.5">Product ID</th>
                <th className="py-2 px-2.5">SKU</th>
                <th className="py-2 px-2.5">Name</th>
                <th className="py-2 px-2.5">Category</th>
                <th className="py-2 px-2.5 text-right">Price</th>
                <th className="py-2 px-2.5 text-right">Unit Cost</th>
                <th className="py-2 px-2.5 text-right">Lead Time</th>
                <th className="py-2 px-2.5 text-right">MOQ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {products.map(p => (
                <tr key={p.productId} className="hover:bg-slate-50">
                  <td className="py-2 px-2.5 font-mono font-bold text-teal-600">{p.productId}</td>
                  <td className="py-2 px-2.5 font-mono text-slate-700">{p.sku}</td>
                  <td className="py-2 px-2.5 font-semibold text-slate-900">{p.name}</td>
                  <td className="py-2 px-2.5 text-slate-600">{p.category}</td>
                  <td className="py-2 px-2.5 text-right font-medium text-slate-900">{formatINR(p.price)}</td>
                  <td className="py-2 px-2.5 text-right text-slate-600">{formatINR(p.unitCost)}</td>
                  <td className="py-2 px-2.5 text-right text-slate-700">{p.leadTimeDays}d</td>
                  <td className="py-2 px-2.5 text-right text-slate-700">{p.minOrderQuantity}</td>
                </tr>
              ))}
            </tbody>
          </table>
        );

      case 'stores':
        return (
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-2 px-2.5">Store ID</th>
                <th className="py-2 px-2.5">Store Name</th>
                <th className="py-2 px-2.5">City</th>
                <th className="py-2 px-2.5">Region</th>
                <th className="py-2 px-2.5 text-right">Square Footage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {stores.map(s => (
                <tr key={s.storeId} className="hover:bg-slate-50">
                  <td className="py-2 px-2.5 font-mono font-bold text-teal-600">{s.storeId}</td>
                  <td className="py-2 px-2.5 font-semibold text-slate-900">{s.name}</td>
                  <td className="py-2 px-2.5 text-slate-700">{s.city}</td>
                  <td className="py-2 px-2.5 text-slate-600">{s.region}</td>
                  <td className="py-2 px-2.5 text-right text-slate-700">{s.squareFeet.toLocaleString()} sqft</td>
                </tr>
              ))}
            </tbody>
          </table>
        );

      case 'risk_analysis':
        return (
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-2 px-2.5">Store</th>
                <th className="py-2 px-2.5">Product</th>
                <th className="py-2 px-2.5 text-right">Current Stock</th>
                <th className="py-2 px-2.5 text-right">DOIR</th>
                <th className="py-2 px-2.5 text-right">Lead Time</th>
                <th className="py-2 px-2.5 text-right">ROP</th>
                <th className="py-2 px-2.5 text-center">Risk Level</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {risks.slice(0, 15).map(r => (
                <tr key={r.id} className="hover:bg-slate-50">
                  <td className="py-2 px-2.5 font-medium text-slate-900">{r.storeId}</td>
                  <td className="py-2 px-2.5 text-slate-800">{r.productName} ({r.sku})</td>
                  <td className="py-2 px-2.5 text-right font-bold text-slate-900">{r.currentInventory}</td>
                  <td className="py-2 px-2.5 text-right font-semibold text-amber-700">{r.daysOfInventoryRemaining}d</td>
                  <td className="py-2 px-2.5 text-right text-slate-600">{r.leadTimeDays}d</td>
                  <td className="py-2 px-2.5 text-right font-medium text-slate-900">{r.reorderPoint}</td>
                  <td className="py-2 px-2.5 text-center font-bold text-[10px]">
                    <span className={`px-1.5 py-0.2 rounded ${r.riskLevel === 'CRITICAL' ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-700'}`}>
                      {r.riskLevel}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        );

      case 'recommendations':
        return (
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-2 px-2.5">Rec ID</th>
                <th className="py-2 px-2.5">Store</th>
                <th className="py-2 px-2.5">Product</th>
                <th className="py-2 px-2.5 text-right">Recommended Qty</th>
                <th className="py-2 px-2.5 text-right">Total Est Cost</th>
                <th className="py-2 px-2.5 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recommendations.map(rec => (
                <tr key={rec.id} className="hover:bg-slate-50">
                  <td className="py-2 px-2.5 font-mono text-slate-500">{rec.id}</td>
                  <td className="py-2 px-2.5 font-medium text-slate-800">{rec.storeId}</td>
                  <td className="py-2 px-2.5 text-slate-900">{rec.productName}</td>
                  <td className="py-2 px-2.5 text-right font-bold text-teal-700">{rec.recommendedQuantity} units</td>
                    <td className="py-2 px-2.5 text-right text-slate-900 font-medium">{formatINR(rec.totalEstimatedCost)}</td>
                  <td className="py-2 px-2.5 text-center font-bold text-[10px]">{rec.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        );

      default:
        return (
          <div className="p-6 text-center text-slate-400 text-xs">
            Select a table to inspect live records.
          </div>
        );
    }
  };

  return (
    <div id="supabase-studio" className="space-y-4">
      {/* Top Preprocessing Report */}
      <div className="bg-slate-900 text-white rounded-lg p-3.5 shadow-sm border border-slate-800">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 text-teal-400 text-[10px] font-bold uppercase tracking-wider mb-0.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Kaggle Dataset ETL & Preprocessing Pipeline: Synchronized</span>
            </div>
            <h3 className="text-sm font-bold text-slate-100">
              Retail Store Inventory and Demand Forecasting Dataset
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              90-day time-series window (10,800 historical sales observations) synced with relational persistence schema.
            </p>
          </div>

          <button
            id="reload-dataset-btn"
            onClick={handleReloadDataset}
            disabled={isReloading}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white rounded text-xs font-bold flex items-center gap-1.5 cursor-pointer transition shrink-0 shadow-2xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isReloading ? 'animate-spin' : ''}`} />
            <span>Re-Ingest Dataset</span>
          </button>
        </div>
      </div>

      {/* Table Browser */}
      <div className="bg-white border border-slate-200 rounded-lg p-3.5 shadow-2xs space-y-3">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-1.5">
            <Database className="w-3.5 h-3.5 text-teal-600" />
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Database Table Inspector</h4>
          </div>

          {/* Table Selector Pills */}
          <div className="flex flex-wrap bg-slate-100 p-0.5 rounded border border-slate-200 text-xs font-semibold">
            {(['products', 'stores', 'risk_analysis', 'recommendations'] as const).map(tab => (
              <button
                key={tab}
                onClick={() => setSelectedTable(tab)}
                className={`px-2.5 py-1 rounded transition cursor-pointer capitalize ${
                  selectedTable === tab ? 'bg-white text-slate-900 shadow-2xs font-bold' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.replace('_', ' ')}
              </button>
            ))}
          </div>
        </div>

        {/* Render Table */}
        <div className="overflow-x-auto border border-slate-100 rounded">
          {renderTableContent()}
        </div>
      </div>
    </div>
  );
};
