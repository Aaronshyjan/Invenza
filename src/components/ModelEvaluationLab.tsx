import React, { useState, useEffect } from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer 
} from 'recharts';
import { 
  Award, 
  BarChart3, 
  CheckCircle, 
  Cpu, 
  Layers, 
  RefreshCw, 
  TrendingUp, 
  Zap 
} from 'lucide-react';
import { ModelBenchmark, Product, Store } from '../types';

interface ModelEvaluationLabProps {
  stores: Store[];
  products: Product[];
}

export const ModelEvaluationLab: React.FC<ModelEvaluationLabProps> = ({ stores, products }) => {
  const [selectedStore, setSelectedStore] = useState('S001');
  const [selectedProduct, setSelectedProduct] = useState('P0001');
  const [benchmarks, setBenchmarks] = useState<ModelBenchmark[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    runEvaluation();
  }, [selectedStore, selectedProduct]);

  const runEvaluation = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/models/evaluate?storeId=${selectedStore}&productId=${selectedProduct}`);
      if (!res.ok) throw new Error('Evaluation request failed');
      const data = await res.json();
      setBenchmarks(data);
    } catch (err) {
      console.error('Model evaluation error:', err);
    } finally {
      setLoading(false);
    }
  };

  const chartData = benchmarks.map(b => ({
    name: b.modelName.replace('Triple Exponential Smoothing', 'Exp Smooth').replace('Trend + Seasonal Decomposition', 'Trend+Season'),
    RMSE: b.rmse,
    MAE: b.mae,
    MAPE: b.mape,
    Latency: b.latencyMs
  }));

  const bestModel = benchmarks.find(b => b.isBest);

  return (
    <div id="model-evaluation-lab" className="space-y-4">
      {/* Header Bar */}
      <div className="bg-white border border-slate-200 rounded-lg p-3.5 shadow-2xs">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5">
              <BarChart3 className="w-4 h-4 text-teal-600" />
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
                Forecasting Model Benchmark & Evaluation Lab
              </h3>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Comparative backtest metrics (MAE, RMSE, MAPE, sMAPE) evaluated on 14-day holdout validation sets.
            </p>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <select
              id="eval-store-select"
              value={selectedStore}
              onChange={(e) => setSelectedStore(e.target.value)}
              className="bg-slate-50 border border-slate-300 rounded px-2.5 py-1.5 text-xs text-slate-900 font-semibold focus:ring-1 focus:ring-teal-500"
            >
              {stores.map(s => (
                <option key={s.storeId} value={s.storeId}>{s.storeId} - {s.name}</option>
              ))}
            </select>

            <select
              id="eval-product-select"
              value={selectedProduct}
              onChange={(e) => setSelectedProduct(e.target.value)}
              className="bg-slate-50 border border-slate-300 rounded px-2.5 py-1.5 text-xs text-slate-900 font-semibold focus:ring-1 focus:ring-teal-500"
            >
              {products.map(p => (
                <option key={p.productId} value={p.productId}>{p.sku} - {p.name}</option>
              ))}
            </select>

            <button
              id="run-eval-btn"
              onClick={runEvaluation}
              disabled={loading}
              className="px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-2xs"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Benchmark</span>
            </button>
          </div>
        </div>
      </div>

      {/* Best Model Banner */}
      {bestModel && (
        <div className="bg-teal-50/80 border border-teal-200 rounded-lg p-3 flex items-center justify-between gap-3 text-teal-950 shadow-2xs">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded bg-teal-100 flex items-center justify-center text-teal-700 shrink-0">
              <Award className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-teal-700">Recommended Production Model</div>
              <div className="text-xs font-bold text-teal-950">{bestModel.modelName}</div>
              <p className="text-[11px] text-teal-900 mt-0.5">
                Lowest error on holdout validation: <strong>RMSE {bestModel.rmse}</strong> &bull; <strong>MAE {bestModel.mae}</strong> &bull; <strong>MAPE {bestModel.mape}%</strong> &bull; Latency: {bestModel.latencyMs}ms
              </p>
            </div>
          </div>
          <span className="px-2 py-0.5 bg-teal-600 text-white text-[10px] font-bold rounded shadow-2xs shrink-0">
            Active in Pipeline
          </span>
        </div>
      )}

      {/* Metrics Bar Chart & Benchmark Table */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Comparison Chart */}
        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-2xs">
          <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-3">
            Error Metric Comparison (Lower is Better)
          </h4>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 9, fill: '#64748b' }} interval={0} angle={-15} textAnchor="end" />
                <YAxis tick={{ fontSize: 10, fill: '#64748b' }} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '6px', color: '#fff', fontSize: '11px' }}
                />
                <Legend wrapperStyle={{ fontSize: '10px', paddingTop: '10px' }} />
                <Bar dataKey="RMSE" fill="#0d9488" name="RMSE (Units)" radius={[3, 3, 0, 0]} />
                <Bar dataKey="MAE" fill="#64748b" name="MAE (Units)" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Detailed Table */}
        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-2xs overflow-x-auto">
          <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-3">
            Model Benchmark Matrix
          </h4>
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-2 px-2.5">Model</th>
                <th className="py-2 px-2.5 text-right">MAE</th>
                <th className="py-2 px-2.5 text-right">RMSE</th>
                <th className="py-2 px-2.5 text-right">MAPE</th>
                <th className="py-2 px-2.5 text-right">Latency</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {benchmarks.map((b) => (
                <tr key={b.modelKey} className={b.isBest ? 'bg-teal-50/50 font-semibold' : 'hover:bg-slate-50'}>
                  <td className="py-2.5 px-2.5">
                    <div className="flex items-center gap-1">
                      {b.isBest && <Award className="w-3.5 h-3.5 text-teal-600 shrink-0" />}
                      <span className="text-slate-900">{b.modelName}</span>
                    </div>
                    <div className="text-[10px] text-slate-400 font-normal">{b.description}</div>
                  </td>
                  <td className="py-2.5 px-2.5 text-right text-slate-800">{b.mae}</td>
                  <td className="py-2.5 px-2.5 text-right text-teal-700 font-bold">{b.rmse}</td>
                  <td className="py-2.5 px-2.5 text-right text-slate-800">{b.mape}%</td>
                  <td className="py-2.5 px-2.5 text-right text-slate-400 font-mono text-[10px]">{b.latencyMs}ms</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
