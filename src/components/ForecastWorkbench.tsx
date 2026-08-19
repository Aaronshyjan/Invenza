import React, { useState, useEffect } from 'react';
import { 
  LineChart, 
  Line, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer,
  ComposedChart
} from 'recharts';
import { 
  TrendingUp, 
  Calendar, 
  Layers, 
  Cpu, 
  RefreshCw, 
  Info,
  CheckCircle,
  AlertCircle
} from 'lucide-react';
import { ForecastModelType, ForecastResult, Product, Store } from '../types';

interface ForecastWorkbenchProps {
  stores: Store[];
  products: Product[];
  initialStoreId?: string;
  initialProductId?: string;
}

export const ForecastWorkbench: React.FC<ForecastWorkbenchProps> = ({
  stores,
  products,
  initialStoreId = 'S001',
  initialProductId = 'P0001'
}) => {
  const [selectedStore, setSelectedStore] = useState(initialStoreId);
  const [selectedProduct, setSelectedProduct] = useState(initialProductId);
  const [selectedHorizon, setSelectedHorizon] = useState<number>(14);
  const [selectedModel, setSelectedModel] = useState<ForecastModelType>('ensemble_regressor');
  const [forecastData, setForecastData] = useState<ForecastResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchForecast();
  }, [selectedStore, selectedProduct, selectedHorizon, selectedModel]);

  const fetchForecast = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/forecast?storeId=${selectedStore}&productId=${selectedProduct}&horizon=${selectedHorizon}&model=${selectedModel}`);
      if (!res.ok) throw new Error('Failed to fetch forecast from server');
      const data = await res.json();
      setForecastData(data);
    } catch (err: any) {
      setError(err.message || 'Error generating forecast');
    } finally {
      setLoading(false);
    }
  };

  const productObj = products.find(p => p.productId === selectedProduct);
  const storeObj = stores.find(s => s.storeId === selectedStore);

  const chartPoints = forecastData?.points.map(pt => ({
    date: pt.date.slice(5),
    fullDate: pt.date,
    actual: pt.historicalActual !== undefined ? pt.historicalActual : null,
    predicted: pt.predictedDemand,
    lower80: pt.lowerBound80,
    upper80: pt.upperBound80,
    lower95: pt.lowerBound95,
    upper95: pt.upperBound95
  })) || [];

  return (
    <div id="forecast-workbench" className="space-y-4">
      {/* High Density Controls Bar */}
      <div className="bg-white border border-slate-200 rounded-lg p-3.5 shadow-2xs">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5 w-full lg:w-auto flex-1">
            {/* Store Select */}
            <div>
              <label htmlFor="store-select" className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                Store Location
              </label>
              <select
                id="store-select"
                value={selectedStore}
                onChange={(e) => setSelectedStore(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded px-2.5 py-1.5 text-xs font-semibold text-slate-900 focus:ring-1 focus:ring-teal-500 focus:outline-hidden"
              >
                {stores.map(s => (
                  <option key={s.storeId} value={s.storeId}>
                    {s.storeId} - {s.name} ({s.region})
                  </option>
                ))}
              </select>
            </div>

            {/* Product Select */}
            <div>
              <label htmlFor="product-select" className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                Product SKU
              </label>
              <select
                id="product-select"
                value={selectedProduct}
                onChange={(e) => setSelectedProduct(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded px-2.5 py-1.5 text-xs font-semibold text-slate-900 focus:ring-1 focus:ring-teal-500 focus:outline-hidden"
              >
                {products.map(p => (
                  <option key={p.productId} value={p.productId}>
                    {p.sku} - {p.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Model Select */}
            <div>
              <label htmlFor="model-select" className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                Algorithm
              </label>
              <select
                id="model-select"
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value as ForecastModelType)}
                className="w-full bg-slate-50 border border-slate-300 rounded px-2.5 py-1.5 text-xs font-semibold text-slate-900 focus:ring-1 focus:ring-teal-500 focus:outline-hidden"
              >
                <option value="ensemble_regressor">Multi-Feature Ensemble Regressor</option>
                <option value="exponential_smoothing">Holt-Winters Triple Smoothing</option>
                <option value="arima_trend_seasonal">ARIMA (Trend + Season Decomp)</option>
                <option value="moving_average">7-Day Exponential Moving Avg</option>
                <option value="baseline">Historical Seasonal Naive</option>
              </select>
            </div>

            {/* Horizon Selector */}
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                Horizon
              </label>
              <div className="flex bg-slate-100 p-0.5 rounded border border-slate-200">
                {[7, 14, 30].map(h => (
                  <button
                    key={h}
                    id={`horizon-${h}d-btn`}
                    onClick={() => setSelectedHorizon(h)}
                    className={`flex-1 py-1 text-xs font-bold rounded transition cursor-pointer ${
                      selectedHorizon === h 
                        ? 'bg-teal-600 text-white shadow-2xs' 
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {h}D
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button
            id="refresh-forecast-btn"
            onClick={fetchForecast}
            disabled={loading}
            className="px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 rounded text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer shrink-0 shadow-2xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-teal-600' : ''}`} />
            <span>Recalculate</span>
          </button>
        </div>
      </div>

      {/* Main Forecast Chart & Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        {/* Left 3 Cols: Interactive Chart */}
        <div className="lg:col-span-3 bg-white border border-slate-200 rounded-lg p-4 shadow-2xs">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <span>{productObj?.name}</span>
                <span className="text-[11px] font-mono font-semibold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                  {productObj?.sku}
                </span>
              </h3>
              <p className="text-[11px] text-slate-500">
                Location: {storeObj?.name} ({storeObj?.region} Region) &bull; Model: {forecastData?.modelDisplayName}
              </p>
            </div>
            <div className="flex items-center gap-3 text-[10px] font-semibold">
              <span className="flex items-center gap-1 text-slate-600">
                <span className="w-2.5 h-2.5 bg-slate-400 inline-block rounded-xs"></span>
                <span>Historical</span>
              </span>
              <span className="flex items-center gap-1 text-teal-600">
                <span className="w-2.5 h-2.5 bg-teal-500 inline-block rounded-xs"></span>
                <span>Prediction</span>
              </span>
              <span className="flex items-center gap-1 text-slate-400">
                <span className="w-2.5 h-2 bg-teal-200/60 inline-block rounded-xs"></span>
                <span>95% CI Band</span>
              </span>
            </div>
          </div>

          {loading ? (
            <div className="h-72 flex items-center justify-center text-slate-400 text-xs">
              <RefreshCw className="w-5 h-5 animate-spin mr-2 text-teal-600" />
              <span>Generating time-series predictions...</span>
            </div>
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chartPoints} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#64748b' }} />
                  <YAxis tick={{ fontSize: 10, fill: '#64748b' }} domain={['auto', 'auto']} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '6px', color: '#fff', fontSize: '11px' }}
                    labelStyle={{ color: '#94a3b8', fontWeight: 600 }}
                  />
                  {/* Shaded 95% Confidence Interval Band */}
                  <Area
                    type="monotone"
                    dataKey="upper95"
                    stroke="none"
                    fill="#14b8a6"
                    fillOpacity={0.10}
                    name="95% Upper Bound"
                  />
                  <Area
                    type="monotone"
                    dataKey="lower95"
                    stroke="none"
                    fill="#ffffff"
                    fillOpacity={1}
                    name="95% Lower Bound"
                  />
                  {/* Historical Line */}
                  <Line
                    type="monotone"
                    dataKey="actual"
                    stroke="#64748b"
                    strokeWidth={2}
                    dot={{ r: 2.5, fill: '#64748b' }}
                    connectNulls={false}
                    name="Historical Sales (Actual)"
                  />
                  {/* Forecast Line */}
                  <Line
                    type="monotone"
                    dataKey="predicted"
                    stroke="#0d9488"
                    strokeWidth={2.5}
                    strokeDasharray="4 4"
                    dot={{ r: 3, fill: '#0d9488' }}
                    name="Predicted Demand"
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Right 1 Col: Summary Metrics & Holdout Accuracy */}
        <div className="space-y-4">
          {/* Forecast Summary Card */}
          <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-2xs">
            <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-3">
              Forecast Statistics ({selectedHorizon} Days)
            </h4>
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between py-1 border-b border-slate-100">
                <span className="text-slate-600">Total Horizon Demand</span>
                <span className="font-bold text-slate-900">
                  {forecastData?.summaryStats?.totalForecastDemand || 0} units
                </span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-slate-100">
                <span className="text-slate-600">Daily Demand Mean (μ)</span>
                <span className="font-bold text-slate-900">
                  {forecastData?.summaryStats?.avgDailyDemand || 0} units/day
                </span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-slate-100">
                <span className="text-slate-600">Peak Demand Spike</span>
                <span className="font-bold text-slate-900">
                  {forecastData?.summaryStats?.peakDailyDemand || 0} units
                </span>
              </div>
              <div className="flex items-center justify-between py-1">
                <span className="text-slate-600">Daily Demand Std Dev (σ)</span>
                <span className="font-bold text-slate-900">
                  {forecastData?.summaryStats?.dailyDemandStdDev || 0} units
                </span>
              </div>
            </div>
          </div>

          {/* Validation Metrics Card */}
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 shadow-2xs">
            <div className="flex items-center justify-between mb-2.5">
              <h4 className="text-[10px] font-bold text-slate-700 uppercase tracking-wider">
                Holdout Validation Errors
              </h4>
              <span className="text-[9px] font-bold bg-teal-100 text-teal-800 px-1.5 py-0.5 rounded">
                14d Backtest
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-center">
              <div className="bg-white p-2 rounded border border-slate-200">
                <div className="text-[10px] text-slate-400 font-bold">MAE</div>
                <div className="text-sm font-bold text-slate-900">{forecastData?.metrics.mae || '0.00'}</div>
                <div className="text-[9px] text-slate-400">Mean Abs Err</div>
              </div>
              <div className="bg-white p-2 rounded border border-slate-200">
                <div className="text-[10px] text-slate-400 font-bold">RMSE</div>
                <div className="text-sm font-bold text-teal-700">{forecastData?.metrics.rmse || '0.00'}</div>
                <div className="text-[9px] text-slate-400">Root Mean Sq</div>
              </div>
              <div className="bg-white p-2 rounded border border-slate-200">
                <div className="text-[10px] text-slate-400 font-bold">MAPE</div>
                <div className="text-sm font-bold text-slate-900">{forecastData?.metrics.mape || '0.00'}%</div>
                <div className="text-[9px] text-slate-400">Percent Err</div>
              </div>
              <div className="bg-white p-2 rounded border border-slate-200">
                <div className="text-[10px] text-slate-400 font-bold">sMAPE</div>
                <div className="text-sm font-bold text-slate-900">{forecastData?.metrics.smape || '0.00'}%</div>
                <div className="text-[9px] text-slate-400">Symmetric Err</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
