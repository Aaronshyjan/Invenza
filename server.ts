import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import { db } from './server/database';
import { compareAllModels, generateForecast } from './server/forecasting';
import { runLangGraphAgent } from './server/langGraphAgent';
import { MCP_TOOLS_REGISTRY, executeMcpTool } from './server/mcpTools';
import { PINECONE_KNOWLEDGE_BASE, searchPinecone } from './server/pineconeStore';
import { ForecastModelType } from './src/types';

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // 1. Health Endpoint
  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      service: 'Demand Forecasting & Inventory Optimization Agent',
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
      databaseInitialized: db.initialized,
      totalProducts: db.products.length,
      totalStores: db.stores.length,
      totalSalesRecords: db.sales.length,
      timestamp: new Date().toISOString()
    });
  });

  // 2. Dataset & Summary Endpoints
  app.get('/api/dataset/summary', (req, res) => {
    const totalUnitsSold = db.sales.reduce((sum, s) => sum + s.unitsSold, 0);
    const totalInventoryUnits = db.inventory.reduce((sum, i) => sum + i.inventoryQuantity, 0);
    const totalInventoryValue = db.inventory.reduce((sum, i) => {
      const p = db.products.find(prod => prod.productId === i.productId);
      return sum + i.inventoryQuantity * (p?.unitCost || 0);
    }, 0);

    const lowStockCount = db.riskAnalysis.filter(r => r.riskLevel === 'HIGH' || r.riskLevel === 'CRITICAL').length;
    const criticalCount = db.riskAnalysis.filter(r => r.riskLevel === 'CRITICAL').length;
    const pendingRecommendations = db.recommendations.filter(r => r.status === 'PENDING').length;

    res.json({
      totalProducts: db.products.length,
      totalStores: db.stores.length,
      totalSalesRecords: db.sales.length,
      totalUnitsSold,
      totalInventoryUnits,
      totalInventoryValue: Math.round(totalInventoryValue),
      lowStockCount,
      criticalCount,
      pendingRecommendations,
      dateRange: {
        start: db.sales[0]?.date || '2026-05-20',
        end: db.sales[db.sales.length - 1]?.date || '2026-08-18'
      },
      regions: Array.from(new Set(db.stores.map(s => s.region))),
      categories: Array.from(new Set(db.products.map(p => p.category)))
    });
  });

  app.post('/api/dataset/reload', (req, res) => {
    db.initialized = false;
    db.init();
    res.json({ message: 'Dataset re-ingested, cleaned, and synced with database.', status: 'ok' });
  });

  // 3. Products & Stores
  app.get('/api/products', (req, res) => {
    res.json(db.products);
  });

  app.get('/api/stores', (req, res) => {
    res.json(db.stores);
  });

  // 4. Sales History
  app.get('/api/sales', (req, res) => {
    const storeId = req.query.storeId as string;
    const productId = req.query.productId as string;
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 100;

    let filtered = db.sales;
    if (storeId) filtered = filtered.filter(s => s.storeId === storeId);
    if (productId) filtered = filtered.filter(s => s.productId === productId);

    res.json(filtered.slice(-limit));
  });

  // 5. Inventory & Stockout Risk
  app.get('/api/inventory', (req, res) => {
    const storeId = req.query.storeId as string;
    let inv = db.inventory;
    if (storeId) inv = inv.filter(i => i.storeId === storeId);
    res.json(inv);
  });

  app.get('/api/inventory/risk', (req, res) => {
    const storeId = req.query.storeId as string;
    const riskLevel = req.query.riskLevel as string;
    let risks = db.riskAnalysis;
    if (storeId) risks = risks.filter(r => r.storeId === storeId);
    if (riskLevel) risks = risks.filter(r => r.riskLevel === riskLevel);
    res.json(risks);
  });

  // 6. Forecasting & Model Comparison
  app.get('/api/forecast', (req, res) => {
    const storeId = (req.query.storeId as string) || 'S001';
    const productId = (req.query.productId as string) || 'P001';
    const horizon = req.query.horizon ? parseInt(req.query.horizon as string) : 14;
    const model = ((req.query.model as string) || 'ensemble_regressor') as ForecastModelType;

    const history = db.sales.filter(s => s.storeId === storeId && s.productId === productId);
    if (history.length === 0) {
      return res.status(404).json({ error: 'No sales history found for requested store/product' });
    }

    const forecast = generateForecast(history, model, horizon);
    res.json(forecast);
  });

  app.get('/api/forecast/:productId', (req, res) => {
    const productId = req.params.productId;
    const storeId = (req.query.storeId as string) || 'S001';
    const horizon = req.query.horizon ? parseInt(req.query.horizon as string) : 14;
    const model = ((req.query.model as string) || 'ensemble_regressor') as ForecastModelType;

    const history = db.sales.filter(s => s.storeId === storeId && (s.productId === productId || productId.toUpperCase().includes(s.productId)));
    if (history.length === 0) {
      return res.status(404).json({ error: 'No sales history found for requested store/product' });
    }

    const forecast = generateForecast(history, model, horizon);
    res.json(forecast);
  });

  app.get('/api/models/evaluate', (req, res) => {
    const storeId = (req.query.storeId as string) || 'S001';
    const productId = (req.query.productId as string) || 'P001';

    const history = db.sales.filter(s => s.storeId === storeId && s.productId === productId);
    if (history.length === 0) {
      return res.status(404).json({ error: 'No sales history found for evaluation' });
    }

    const benchmarks = compareAllModels(history);
    res.json(benchmarks);
  });

  // 7. Recommendations & Human-in-the-Loop Approvals
  app.get('/api/recommendations', (req, res) => {
    const status = req.query.status as string;
    const riskLevel = req.query.riskLevel as string;

    let recs = db.recommendations;
    if (status) recs = recs.filter(r => r.status === status);
    if (riskLevel) recs = recs.filter(r => r.riskLevel === riskLevel);

    res.json(recs);
  });

  app.get('/api/recommendations/:id', (req, res) => {
    const rec = db.recommendations.find(r => r.id === req.params.id);
    if (!rec) return res.status(404).json({ error: 'Recommendation not found' });
    res.json(rec);
  });

  app.post('/api/recommendations/:id/approve', (req, res) => {
    try {
      const { approvedBy, comment, modifiedQuantity } = req.body || {};
      const updated = db.approveRecommendation(req.params.id, approvedBy, comment, modifiedQuantity);
      res.json({ message: 'Recommendation approved successfully', recommendation: updated });
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  app.post('/api/recommendations/:id/reject', (req, res) => {
    try {
      const { approvedBy, comment } = req.body || {};
      const updated = db.rejectRecommendation(req.params.id, approvedBy, comment);
      res.json({ message: 'Recommendation rejected', recommendation: updated });
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  // 8. LangGraph Agent Query
  app.post('/api/agent/query', async (req, res) => {
    try {
      const { query } = req.body;
      if (!query || typeof query !== 'string') {
        return res.status(400).json({ error: 'Query string is required' });
      }

      const result = await runLangGraphAgent(query);
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Agent processing error' });
    }
  });

  // 9. MCP Tools
  app.get('/api/mcp/tools', (req, res) => {
    res.json(MCP_TOOLS_REGISTRY);
  });

  app.post('/api/mcp/execute', async (req, res) => {
    try {
      const { toolName, args } = req.body;
      if (!toolName) return res.status(400).json({ error: 'toolName is required' });

      const output = await executeMcpTool(toolName, args || {});
      res.json(output);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // 10. Pinecone Context Search
  app.get('/api/pinecone/search', (req, res) => {
    const q = (req.query.q as string) || '';
    const topK = req.query.topK ? parseInt(req.query.topK as string) : 4;
    const results = searchPinecone(q, topK);
    res.json({
      query: q,
      totalIndexedDocs: PINECONE_KNOWLEDGE_BASE.length,
      results
    });
  });

  // 11. Relational Database Tables Inspector
  app.get('/api/database/tables', (req, res) => {
    res.json({
      tables: [
        { name: 'products', rowCount: db.products.length, columns: Object.keys(db.products[0] || {}) },
        { name: 'stores', rowCount: db.stores.length, columns: Object.keys(db.stores[0] || {}) },
        { name: 'sales', rowCount: db.sales.length, columns: Object.keys(db.sales[0] || {}) },
        { name: 'inventory', rowCount: db.inventory.length, columns: Object.keys(db.inventory[0] || {}) },
        { name: 'risk_analysis', rowCount: db.riskAnalysis.length, columns: Object.keys(db.riskAnalysis[0] || {}) },
        { name: 'recommendations', rowCount: db.recommendations.length, columns: Object.keys(db.recommendations[0] || {}) },
        { name: 'approvals', rowCount: db.approvals.length, columns: Object.keys(db.approvals[0] || {}) }
      ]
    });
  });

  // Vite middleware for development vs static build for production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Demand Forecasting Agent server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
