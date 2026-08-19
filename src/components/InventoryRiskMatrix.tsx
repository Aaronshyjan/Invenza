import React, { useState } from 'react';
import { 
  ShieldAlert, 
  AlertTriangle, 
  CheckCircle, 
  Info, 
  Search, 
  Filter, 
  ArrowUpDown,
  Calculator,
  X,
  Sparkles,
  ArrowRight
} from 'lucide-react';
import { Product, RiskAnalysis, RiskLevel, Store } from '../types';

interface InventoryRiskMatrixProps {
  risks: RiskAnalysis[];
  stores: Store[];
  products: Product[];
  onNavigateTab: (tab: string, context?: { storeId?: string; productId?: string }) => void;
}

export const InventoryRiskMatrix: React.FC<InventoryRiskMatrixProps> = ({
  risks,
  stores,
  products,
  onNavigateTab
}) => {
  const [selectedRiskFilter, setSelectedRiskFilter] = useState<string>('ALL');
  const [selectedStoreFilter, setSelectedStoreFilter] = useState<string>('ALL');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeModalRisk, setActiveModalRisk] = useState<RiskAnalysis | null>(null);

  const categories = Array.from(new Set(products.map(p => p.category)));

  // Filtered risks list
  const filteredRisks = risks.filter(item => {
    if (selectedRiskFilter !== 'ALL' && item.riskLevel !== selectedRiskFilter) return false;
    if (selectedStoreFilter !== 'ALL' && item.storeId !== selectedStoreFilter) return false;
    if (selectedCategoryFilter !== 'ALL' && item.category !== selectedCategoryFilter) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchName = item.productName.toLowerCase().includes(q);
      const matchSku = item.sku.toLowerCase().includes(q);
      const matchStore = item.storeId.toLowerCase().includes(q);
      if (!matchName && !matchSku && !matchStore) return false;
    }
    return true;
  });

  const getRiskBadge = (level: RiskLevel) => {
    switch (level) {
      case 'CRITICAL':
        return <span className="px-1.5 py-0.5 bg-rose-100 text-rose-700 rounded font-bold text-[9px]">CRITICAL</span>;
      case 'HIGH':
        return <span className="px-1.5 py-0.5 bg-amber-100 text-amber-700 rounded font-bold text-[9px]">HIGH</span>;
      case 'MEDIUM':
        return <span className="px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded font-bold text-[9px]">MEDIUM</span>;
      case 'LOW':
        return <span className="px-1.5 py-0.5 bg-teal-100 text-teal-800 rounded font-bold text-[9px]">LOW</span>;
    }
  };

  return (
    <div id="inventory-risk-matrix" className="space-y-4">
      {/* Header & Filter Controls */}
      <div className="bg-white border border-slate-200 rounded-lg p-3.5 shadow-2xs">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 mb-3">
          <div>
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
              Stockout Risk & Safety Buffer Matrix
            </h3>
            <p className="text-[11px] text-slate-500">
              Days of Inventory Remaining (DOIR) vs Lead Time Demand (LTD = μ × L) and Safety Stock (SS = Z × σ × √L)
            </p>
          </div>

          {/* Quick Risk Filter Tabs */}
          <div className="flex bg-slate-100 p-0.5 rounded border border-slate-200 text-xs font-bold">
            {['ALL', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].map(lvl => (
              <button
                key={lvl}
                id={`filter-risk-${lvl.toLowerCase()}-btn`}
                onClick={() => setSelectedRiskFilter(lvl)}
                className={`px-2.5 py-1 rounded transition cursor-pointer ${
                  selectedRiskFilter === lvl
                    ? 'bg-teal-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {lvl} {lvl !== 'ALL' && `(${risks.filter(r => r.riskLevel === lvl).length})`}
              </button>
            ))}
          </div>
        </div>

        {/* Filters Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
            <input
              id="risk-search-input"
              type="text"
              placeholder="Search product, SKU or store..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded pl-8 pr-2.5 py-1.5 text-xs text-slate-900 focus:ring-1 focus:ring-teal-500 focus:outline-hidden"
            />
          </div>

          <div>
            <select
              id="store-filter-select"
              value={selectedStoreFilter}
              onChange={(e) => setSelectedStoreFilter(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded px-2.5 py-1.5 text-xs font-semibold text-slate-900 focus:ring-1 focus:ring-teal-500 focus:outline-hidden"
            >
              <option value="ALL">All Store Locations ({stores.length})</option>
              {stores.map(s => (
                <option key={s.storeId} value={s.storeId}>
                  {s.storeId} - {s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              id="category-filter-select"
              value={selectedCategoryFilter}
              onChange={(e) => setSelectedCategoryFilter(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded px-2.5 py-1.5 text-xs font-semibold text-slate-900 focus:ring-1 focus:ring-teal-500 focus:outline-hidden"
            >
              <option value="ALL">All Categories ({categories.length})</option>
              {categories.map(cat => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Main High Density Risk Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table id="full-risk-matrix-table" className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-3">Product / SKU</th>
                <th className="py-2.5 px-3">Store</th>
                <th className="py-2.5 px-3 text-right">On-Hand</th>
                <th className="py-2.5 px-3 text-right">On-Order</th>
                <th className="py-2.5 px-3 text-right">DOIR</th>
                <th className="py-2.5 px-3 text-right">Lead Time</th>
                <th className="py-2.5 px-3 text-right">Safety Stock</th>
                <th className="py-2.5 px-3 text-right">ROP</th>
                <th className="py-2.5 px-3 text-center">Risk Level</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRisks.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/80 transition">
                  <td className="py-2.5 px-3">
                    <div className="font-semibold text-slate-900">{item.productName}</div>
                    <div className="text-slate-400 font-mono text-[10px] flex items-center gap-1.5">
                      <span>{item.sku}</span>
                      <span className="text-slate-300">&bull;</span>
                      <span className="text-slate-500">{item.category}</span>
                    </div>
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="font-medium text-slate-800">{item.storeId}</div>
                    <div className="text-slate-400 text-[10px]">{item.region}</div>
                  </td>
                  <td className="py-2.5 px-3 text-right font-bold text-slate-900">
                    {item.currentInventory}
                  </td>
                  <td className="py-2.5 px-3 text-right text-slate-600">
                    {item.onOrderQuantity > 0 ? (
                      <span className="font-bold text-teal-700 bg-teal-50 px-1.5 py-0.5 rounded text-[10px]">
                        +{item.onOrderQuantity}
                      </span>
                    ) : (
                      '0'
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <div className="font-bold">
                      <span className={item.daysOfInventoryRemaining < item.leadTimeDays ? 'text-rose-600 font-bold' : item.daysOfInventoryRemaining < item.leadTimeDays * 1.5 ? 'text-amber-600 font-bold' : 'text-teal-700 font-medium'}>
                        {item.daysOfInventoryRemaining}d
                      </span>
                    </div>
                    <div className="text-[9px] text-slate-400">~{item.avgDailyDemand}/d</div>
                  </td>
                  <td className="py-2.5 px-3 text-right text-slate-700 font-medium">
                    {item.leadTimeDays}d
                  </td>
                  <td className="py-2.5 px-3 text-right text-slate-700">
                    {item.safetyStock}
                  </td>
                  <td className="py-2.5 px-3 text-right font-semibold text-slate-900">
                    {item.reorderPoint}
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    {getRiskBadge(item.riskLevel)}
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        id={`inspect-math-${item.productId}-${item.storeId}-btn`}
                        onClick={() => setActiveModalRisk(item)}
                        title="View Mathematical Derivation"
                        className="p-1 text-slate-500 hover:text-teal-600 hover:bg-teal-50 rounded transition cursor-pointer"
                      >
                        <Calculator className="w-3.5 h-3.5" />
                      </button>
                      <button
                        id={`forecast-row-${item.productId}-btn`}
                        onClick={() => onNavigateTab('forecast', { storeId: item.storeId, productId: item.productId })}
                        className="px-2 py-0.5 text-[10px] bg-teal-600 hover:bg-teal-700 text-white rounded font-bold transition cursor-pointer shadow-2xs"
                      >
                        Forecast
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mathematical Derivation Modal */}
      {activeModalRisk && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-lg w-full p-5 shadow-xl border border-slate-200 space-y-3.5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-start justify-between border-b border-slate-100 pb-2.5">
              <div>
                <span className="text-[10px] font-bold text-teal-600 uppercase tracking-wider flex items-center gap-1">
                  <Calculator className="w-3 h-3" />
                  Deterministic Inventory Math
                </span>
                <h3 className="text-sm font-bold text-slate-900 mt-0.5">
                  {activeModalRisk.productName} ({activeModalRisk.sku})
                </h3>
                <p className="text-[11px] text-slate-500">Location: {activeModalRisk.storeId} ({activeModalRisk.region})</p>
              </div>
              <button 
                onClick={() => setActiveModalRisk(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              {/* Formula 1: Lead Time Demand */}
              <div className="bg-slate-50 p-2.5 rounded border border-slate-200">
                <div className="font-semibold text-slate-800 mb-0.5 text-[11px]">1. Expected Lead-Time Demand (LTD)</div>
                <div className="font-mono text-[10px] text-slate-700 bg-white p-1.5 rounded border border-slate-200 mb-0.5">
                  LTD = Daily Demand Mean (μ_d) × Supplier Lead Time (L)
                </div>
                <div className="text-[11px] text-slate-600">
                  = {activeModalRisk.avgDailyDemand} units/day × {activeModalRisk.leadTimeDays} days = <strong>{activeModalRisk.expectedLeadTimeDemand} units</strong>
                </div>
              </div>

              {/* Formula 2: Safety Stock */}
              <div className="bg-slate-50 p-2.5 rounded border border-slate-200">
                <div className="font-semibold text-slate-800 mb-0.5 text-[11px]">2. Safety Stock (SS) for 95% Service Level</div>
                <div className="font-mono text-[10px] text-slate-700 bg-white p-1.5 rounded border border-slate-200 mb-0.5">
                  SS = Z (1.65) × σ_d × √L
                </div>
                <div className="text-[11px] text-slate-600">
                  = 1.65 × {activeModalRisk.dailyDemandStdDev} × √{activeModalRisk.leadTimeDays} = <strong>{activeModalRisk.safetyStock} units</strong>
                </div>
              </div>

              {/* Formula 3: Reorder Point */}
              <div className="bg-slate-50 p-2.5 rounded border border-slate-200">
                <div className="font-semibold text-slate-800 mb-0.5 text-[11px]">3. Reorder Point (ROP)</div>
                <div className="font-mono text-[10px] text-slate-700 bg-white p-1.5 rounded border border-slate-200 mb-0.5">
                  ROP = LTD + SS
                </div>
                <div className="text-[11px] text-slate-600">
                  = {activeModalRisk.expectedLeadTimeDemand} + {activeModalRisk.safetyStock} = <strong>{activeModalRisk.reorderPoint} units</strong>
                </div>
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
              <button
                onClick={() => {
                  const target = activeModalRisk;
                  setActiveModalRisk(null);
                  onNavigateTab('agent', { 
                    storeId: target.storeId, 
                    productId: target.productId,
                    autoRunQuery: `Analyze inventory risk and generate a replenishment recommendation for ${target.productName || target.productId} at store ${target.storeId}.`
                  });
                }}
                className="px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded text-xs font-bold transition flex items-center gap-1 cursor-pointer shadow-2xs"
              >
                <Sparkles className="w-3 h-3" />
                <span>Analyze with Agent</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
