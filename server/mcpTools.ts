import { MCPToolDeclaration, MCPToolExecutionLog } from '../src/types';
import { db } from './database';
import { compareAllModels, generateForecast } from './forecasting';
import { calculateStockoutRisk, generateReplenishmentRecommendation } from './inventoryOptimization';

export const MCP_TOOLS_REGISTRY: MCPToolDeclaration[] = [
  {
    name: 'get_sales_history',
    description: 'Retrieve daily historical sales and demand records for a given store and product, optionally filtered by days count.',
    parameters: {
      type: 'object',
      properties: {
        storeId: { type: 'string', description: 'Store ID (e.g. S001, S002)' },
        productId: { type: 'string', description: 'Product ID (e.g. P001, P002) or SKU (e.g. SKU-1042)' },
        limitDays: { type: 'number', description: 'Number of recent historical days to fetch (e.g. 14, 30, 90)' }
      },
      required: ['storeId', 'productId']
    }
  },
  {
    name: 'get_inventory',
    description: 'Fetch current on-hand inventory, on-order quantity, safety stock, and reorder point for a product at a store.',
    parameters: {
      type: 'object',
      properties: {
        storeId: { type: 'string', description: 'Store identifier (e.g. S001)' },
        productId: { type: 'string', description: 'Product identifier (e.g. P001)' }
      },
      required: ['storeId', 'productId']
    }
  },
  {
    name: 'get_product_details',
    description: 'Retrieve master catalog details for a product including lead time, unit cost, price, MOQ, and target service level.',
    parameters: {
      type: 'object',
      properties: {
        productId: { type: 'string', description: 'Product ID or SKU string' }
      },
      required: ['productId']
    }
  },
  {
    name: 'get_store_data',
    description: 'Retrieve store profile including region, city, capacity, and manager name.',
    parameters: {
      type: 'object',
      properties: {
        storeId: { type: 'string', description: 'Store identifier' }
      },
      required: ['storeId']
    }
  },
  {
    name: 'get_forecast',
    description: 'Generate multi-day time-series demand predictions with 80% and 95% uncertainty confidence intervals.',
    parameters: {
      type: 'object',
      properties: {
        storeId: { type: 'string', description: 'Store ID' },
        productId: { type: 'string', description: 'Product ID or SKU' },
        horizonDays: { type: 'number', description: 'Forecast horizon (7, 14, or 30 days)' },
        modelType: { 
          type: 'string', 
          description: 'Forecasting model algorithm', 
          enum: ['baseline', 'moving_average', 'exponential_smoothing', 'arima_trend_seasonal', 'ensemble_regressor'] 
        }
      },
      required: ['storeId', 'productId']
    }
  },
  {
    name: 'calculate_stockout_risk',
    description: 'Calculate deterministic stockout risk metrics including Days of Inventory Remaining (DOIR), stockout probability, and risk classification (LOW, MEDIUM, HIGH, CRITICAL).',
    parameters: {
      type: 'object',
      properties: {
        storeId: { type: 'string', description: 'Store ID' },
        productId: { type: 'string', description: 'Product ID' }
      },
      required: ['storeId', 'productId']
    }
  },
  {
    name: 'calculate_reorder_point',
    description: 'Compute Expected Lead-Time Demand (LTD) and Safety Stock (SS) to derive exact Reorder Point (ROP = LTD + SS).',
    parameters: {
      type: 'object',
      properties: {
        storeId: { type: 'string', description: 'Store ID' },
        productId: { type: 'string', description: 'Product ID' }
      },
      required: ['storeId', 'productId']
    }
  },
  {
    name: 'calculate_reorder_quantity',
    description: 'Calculate optimal replenishment batch size based on Order-Up-To Level, on-hand stock, on-order stock, and supplier MOQ constraints.',
    parameters: {
      type: 'object',
      properties: {
        storeId: { type: 'string', description: 'Store ID' },
        productId: { type: 'string', description: 'Product ID' }
      },
      required: ['storeId', 'productId']
    }
  },
  {
    name: 'get_inventory_recommendations',
    description: 'Fetch all active replenishment recommendations across stores filtered by risk level or status.',
    parameters: {
      type: 'object',
      properties: {
        status: { type: 'string', description: 'Recommendation status filter (PENDING, APPROVED, REJECTED)', enum: ['PENDING', 'APPROVED', 'REJECTED'] },
        riskLevel: { type: 'string', description: 'Filter by risk level', enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] }
      },
      required: []
    }
  },
  {
    name: 'create_recommendation',
    description: 'Generate a new draft replenishment recommendation proposal for human manager review.',
    parameters: {
      type: 'object',
      properties: {
        storeId: { type: 'string', description: 'Store ID' },
        productId: { type: 'string', description: 'Product ID' }
      },
      required: ['storeId', 'productId']
    }
  },
  {
    name: 'record_human_approval',
    description: 'Commit a human manager decision (APPROVE or REJECT) with signature and optional modified quantity to the database.',
    parameters: {
      type: 'object',
      properties: {
        recommendationId: { type: 'string', description: 'Recommendation ID' },
        decision: { type: 'string', description: 'Decision (APPROVED or REJECTED)', enum: ['APPROVED', 'REJECTED'] },
        approvedBy: { type: 'string', description: 'Name of the approving supervisor' },
        comment: { type: 'string', description: 'Manager rationale or comment' },
        modifiedQuantity: { type: 'number', description: 'Optional custom override order quantity' }
      },
      required: ['recommendationId', 'decision']
    }
  },
  {
    name: 'evaluate_models',
    description: 'Run benchmark comparison on all 5 forecasting models against test holdout set to report MAE, RMSE, MAPE, sMAPE, and latency.',
    parameters: {
      type: 'object',
      properties: {
        storeId: { type: 'string', description: 'Store ID' },
        productId: { type: 'string', description: 'Product ID' }
      },
      required: ['storeId', 'productId']
    }
  }
];

export async function executeMcpTool(
  toolName: string,
  args: Record<string, any>
): Promise<{ result: any; executionLog: MCPToolExecutionLog }> {
  const startTime = performance.now();
  let result: any = null;
  let status: 'SUCCESS' | 'ERROR' = 'SUCCESS';

  try {
    // Resolve product ID if SKU was provided
    let prodId = args.productId;
    if (prodId) {
      const p = db.products.find(item => item.productId.toLowerCase() === prodId.toLowerCase() || item.sku.toLowerCase() === prodId.toLowerCase());
      if (p) prodId = p.productId;
    }

    const storeId = args.storeId || 'S001';

    switch (toolName) {
      case 'get_sales_history': {
        const limit = args.limitDays || 30;
        const history = db.sales
          .filter(s => s.storeId === storeId && s.productId === prodId)
          .slice(-limit);
        result = {
          count: history.length,
          storeId,
          productId: prodId,
          recentRecords: history.slice(-7),
          summary: {
            avgDailyDemand: Number((history.reduce((a, b) => a + b.demand, 0) / Math.max(1, history.length)).toFixed(1)),
            totalUnitsSold: history.reduce((a, b) => a + b.unitsSold, 0)
          }
        };
        break;
      }

      case 'get_inventory': {
        const inv = db.inventory.find(i => i.storeId === storeId && i.productId === prodId);
        if (!inv) throw new Error(`Inventory not found for ${storeId} / ${prodId}`);
        result = inv;
        break;
      }

      case 'get_product_details': {
        const product = db.products.find(p => p.productId === prodId || p.sku === prodId);
        if (!product) throw new Error(`Product ${prodId} not found`);
        result = product;
        break;
      }

      case 'get_store_data': {
        const store = db.stores.find(s => s.storeId === storeId);
        if (!store) throw new Error(`Store ${storeId} not found`);
        result = store;
        break;
      }

      case 'get_forecast': {
        const history = db.sales.filter(s => s.storeId === storeId && s.productId === prodId);
        const horizon = args.horizonDays || 14;
        const model = args.modelType || 'ensemble_regressor';
        result = generateForecast(history, model, horizon);
        break;
      }

      case 'calculate_stockout_risk': {
        const product = db.products.find(p => p.productId === prodId);
        const store = db.stores.find(s => s.storeId === storeId);
        const inv = db.inventory.find(i => i.storeId === storeId && i.productId === prodId);
        const history = db.sales.filter(s => s.storeId === storeId && s.productId === prodId);
        if (!product || !store || !inv) throw new Error('Entity records missing');
        result = calculateStockoutRisk(product, store, inv, history);
        break;
      }

      case 'calculate_reorder_point': {
        const product = db.products.find(p => p.productId === prodId);
        const store = db.stores.find(s => s.storeId === storeId);
        const inv = db.inventory.find(i => i.storeId === storeId && i.productId === prodId);
        const history = db.sales.filter(s => s.storeId === storeId && s.productId === prodId);
        if (!product || !store || !inv) throw new Error('Entity records missing');
        const risk = calculateStockoutRisk(product, store, inv, history);
        result = {
          expectedLeadTimeDemand: risk.expectedLeadTimeDemand,
          safetyStock: risk.safetyStock,
          reorderPoint: risk.reorderPoint,
          currentInventory: risk.currentInventory,
          isReorderRequired: risk.currentInventory <= risk.reorderPoint,
          formula: `ROP = (Average Daily Demand ${risk.avgDailyDemand} * Lead Time ${product.leadTimeDays}d) + Safety Stock ${risk.safetyStock} = ${risk.reorderPoint}`
        };
        break;
      }

      case 'calculate_reorder_quantity': {
        const product = db.products.find(p => p.productId === prodId);
        const store = db.stores.find(s => s.storeId === storeId);
        const inv = db.inventory.find(i => i.storeId === storeId && i.productId === prodId);
        const history = db.sales.filter(s => s.storeId === storeId && s.productId === prodId);
        if (!product || !store || !inv) throw new Error('Entity records missing');
        const risk = calculateStockoutRisk(product, store, inv, history);
        const rec = generateReplenishmentRecommendation(product, store, inv, risk);
        result = {
          recommendedQuantity: rec.recommendedQuantity,
          unitCost: rec.unitCost,
          totalEstimatedCost: rec.totalEstimatedCost,
          moq: product.minOrderQuantity,
          explanation: rec.numericalExplanation
        };
        break;
      }

      case 'get_inventory_recommendations': {
        let recs = [...db.recommendations];
        if (args.status) recs = recs.filter(r => r.status === args.status);
        if (args.riskLevel) recs = recs.filter(r => r.riskLevel === args.riskLevel);
        result = { total: recs.length, recommendations: recs };
        break;
      }

      case 'create_recommendation': {
        const product = db.products.find(p => p.productId === prodId);
        const store = db.stores.find(s => s.storeId === storeId);
        const inv = db.inventory.find(i => i.storeId === storeId && i.productId === prodId);
        const history = db.sales.filter(s => s.storeId === storeId && s.productId === prodId);
        if (!product || !store || !inv) throw new Error('Entity records missing');
        const risk = calculateStockoutRisk(product, store, inv, history);
        const rec = generateReplenishmentRecommendation(product, store, inv, risk);
        db.recommendations.push(rec);
        result = rec;
        break;
      }

      case 'record_human_approval': {
        if (args.decision === 'APPROVED') {
          result = db.approveRecommendation(args.recommendationId, args.approvedBy, args.comment, args.modifiedQuantity);
        } else {
          result = db.rejectRecommendation(args.recommendationId, args.approvedBy, args.comment);
        }
        break;
      }

      case 'evaluate_models': {
        const history = db.sales.filter(s => s.storeId === storeId && s.productId === prodId);
        result = compareAllModels(history);
        break;
      }

      default:
        throw new Error(`Unrecognized MCP tool: ${toolName}`);
    }
  } catch (err: any) {
    status = 'ERROR';
    result = { error: err.message || 'Execution error' };
  }

  const durationMs = Number((performance.now() - startTime).toFixed(1));

  const executionLog: MCPToolExecutionLog = {
    id: `MCP-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    toolName,
    args,
    result,
    durationMs,
    timestamp: new Date().toISOString(),
    status
  };

  return { result, executionLog };
}
