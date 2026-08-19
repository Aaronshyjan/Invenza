import { InventoryRecord, Product, Recommendation, RiskAnalysis, RiskLevel, SalesRecord, Store } from '../src/types';
import { generateForecast } from './forecasting';

export function calculateStockoutRisk(
  product: Product,
  store: Store,
  inventory: InventoryRecord,
  history: SalesRecord[]
): RiskAnalysis {
  const recentHistory = history.slice(-30);
  const totalDemand = recentHistory.reduce((sum, s) => sum + s.demand, 0);
  const avgDailyDemand = Math.max(1, totalDemand / Math.max(1, recentHistory.length));

  // Variance & Standard Deviation of daily demand
  const variance = recentHistory.reduce((sum, s) => sum + Math.pow(s.demand - avgDailyDemand, 2), 0) / Math.max(1, recentHistory.length);
  const dailyDemandStdDev = Math.max(0.5, Math.sqrt(variance));

  const leadTimeDays = product.leadTimeDays;
  const targetServiceLevel = product.targetServiceLevel || 0.95;

  // Z-Score for standard normal distribution
  let zScore = 1.65; // 95% default
  if (targetServiceLevel >= 0.99) zScore = 2.33;
  else if (targetServiceLevel >= 0.98) zScore = 2.05;
  else if (targetServiceLevel <= 0.90) zScore = 1.28;

  // 1. Expected Lead-Time Demand (LTD)
  const expectedLeadTimeDemand = Math.round(avgDailyDemand * leadTimeDays);

  // 2. Safety Stock (SS) = Z * sigma * sqrt(LeadTime)
  const safetyStock = Math.round(zScore * dailyDemandStdDev * Math.sqrt(leadTimeDays));

  // 3. Reorder Point (ROP) = LTD + SS
  const reorderPoint = Math.round(expectedLeadTimeDemand + safetyStock);

  // 4. Forecast 14-day horizon demand
  const forecast = generateForecast(history, 'ensemble_regressor', 14);
  const forecastDemandHorizon = forecast.summaryStats.totalForecastDemand;

  // 5. Days of Inventory Remaining (DOIR)
  const currentInventory = inventory.inventoryQuantity;
  const onOrderQuantity = inventory.onOrderQuantity;
  const effectiveInventory = currentInventory + onOrderQuantity;
  const daysOfInventoryRemaining = Number((currentInventory / avgDailyDemand).toFixed(1));

  // 6. Risk Level & Score Calculation
  let riskLevel: RiskLevel = 'LOW';
  let riskScore = 10;
  let riskReason = 'Inventory levels are healthy above safety thresholds.';
  let recommendedAction = 'Maintain standard monitoring. No immediate purchase order required.';

  // Stockout probability based on CDF approximation
  const demandDuringLeadTimeStdDev = dailyDemandStdDev * Math.sqrt(leadTimeDays);
  const bufferUnits = effectiveInventory - expectedLeadTimeDemand;
  const standardizedBuffer = bufferUnits / Math.max(1, demandDuringLeadTimeStdDev);
  
  // Logistic approximation of normal CDF for stockout probability
  const stockoutProbRaw = 1 / (1 + Math.exp(1.7 * standardizedBuffer));
  const stockoutProbability = Number(Math.min(0.99, Math.max(0.01, stockoutProbRaw)).toFixed(2));

  if (currentInventory <= 0 || daysOfInventoryRemaining < leadTimeDays * 0.75) {
    riskLevel = 'CRITICAL';
    riskScore = Math.min(99, Math.round(85 + (1 - daysOfInventoryRemaining / leadTimeDays) * 15));
    riskReason = `Critical stockout imminent. Days of Inventory Remaining (${daysOfInventoryRemaining}d) is strictly less than supplier Lead Time (${leadTimeDays}d). Store will stock out before new replenishment can physically arrive.`;
    recommendedAction = `Trigger emergency expedited replenishment PO immediately. Reallocate buffer stock from regional hub if available.`;
  } else if (currentInventory <= reorderPoint) {
    riskLevel = 'HIGH';
    riskScore = Math.round(65 + ((reorderPoint - currentInventory) / Math.max(1, reorderPoint)) * 20);
    riskReason = `Current inventory (${currentInventory} units) has breached the Reorder Point (${reorderPoint} units). Safety stock buffer (${safetyStock} units) is actively depleting under expected demand.`;
    recommendedAction = `Issue standard replenishment purchase order for target safety buffer.`;
  } else if (currentInventory <= reorderPoint * 1.25) {
    riskLevel = 'MEDIUM';
    riskScore = Math.round(35 + ((reorderPoint * 1.25 - currentInventory) / Math.max(1, reorderPoint * 0.25)) * 25);
    riskReason = `Inventory is within 25% of Reorder Point threshold (${reorderPoint} units). Demand surge or promotion could trigger stockout within the next 5-7 days.`;
    recommendedAction = `Prepare replenishment draft order for upcoming weekly review cycle.`;
  } else {
    riskLevel = 'LOW';
    riskScore = Math.max(5, Math.round(25 - (currentInventory / reorderPoint) * 5));
    riskReason = `Stock level (${currentInventory} units) comfortably exceeds Reorder Point (${reorderPoint} units) with ${daysOfInventoryRemaining} days of supply.`;
    recommendedAction = `No reorder required. Review in next scheduled replenishment cycle.`;
  }

  return {
    id: `RISK-${store.storeId}-${product.productId}`,
    storeId: store.storeId,
    productId: product.productId,
    productName: product.name,
    sku: product.sku,
    category: product.category,
    region: store.region,
    currentInventory,
    onOrderQuantity,
    leadTimeDays,
    avgDailyDemand: Number(avgDailyDemand.toFixed(1)),
    dailyDemandStdDev: Number(dailyDemandStdDev.toFixed(2)),
    forecastDemandHorizon,
    expectedLeadTimeDemand,
    safetyStock,
    reorderPoint,
    daysOfInventoryRemaining,
    riskScore,
    riskLevel,
    riskReason,
    stockoutProbability,
    recommendedAction
  };
}

export function generateReplenishmentRecommendation(
  product: Product,
  store: Store,
  inventory: InventoryRecord,
  risk: RiskAnalysis
): Recommendation {
  // Target Stock Level (Order-Up-To Level): S = LeadTimeDemand + SafetyStock + ReviewPeriodDemand (7d)
  const reviewPeriodDemand = Math.round(risk.avgDailyDemand * 7);
  const targetStockLevel = risk.expectedLeadTimeDemand + risk.safetyStock + reviewPeriodDemand;

  // Raw Net Order Requirement = TargetStockLevel - CurrentInventory - OnOrderQuantity
  const rawRequirement = Math.max(0, targetStockLevel - inventory.inventoryQuantity - inventory.onOrderQuantity);

  // Apply supplier MOQ (Minimum Order Quantity) and batch rounding
  let recommendedQuantity = 0;
  if (rawRequirement > 0 || risk.riskLevel === 'HIGH' || risk.riskLevel === 'CRITICAL') {
    recommendedQuantity = Math.max(product.minOrderQuantity, rawRequirement);
    // Round to nearest multiple of 5 or MOQ increments
    const batchSize = Math.max(5, Math.floor(product.minOrderQuantity / 2));
    recommendedQuantity = Math.ceil(recommendedQuantity / batchSize) * batchSize;
  }

  const totalEstimatedCost = Number((recommendedQuantity * product.unitCost).toFixed(2));

  let reason = '';
  if (risk.riskLevel === 'CRITICAL') {
    reason = `CRITICAL STOCKOUT RISK: On-hand inventory (${inventory.inventoryQuantity} units) covers only ${risk.daysOfInventoryRemaining} days of sales, which is less than the ${product.leadTimeDays}-day supplier lead time. Recommending an urgent order of ${recommendedQuantity} units to recover safety stock (${risk.safetyStock} units) and meet forecasted demand (${risk.forecastDemandHorizon} units over 14 days).`;
  } else if (risk.riskLevel === 'HIGH') {
    reason = `REORDER POINT BREACHED: Current stock (${inventory.inventoryQuantity} units) is below the calculated Reorder Point of ${risk.reorderPoint} units. Replenishment of ${recommendedQuantity} units (satisfying MOQ of ${product.minOrderQuantity}) is needed to prevent safety buffer erosion.`;
  } else {
    reason = `PREVENTATIVE REPLENISHMENT: Recommending replenishment of ${recommendedQuantity} units to maintain service level target of ${(product.targetServiceLevel * 100).toFixed(0)}% through the upcoming review cycle.`;
  }

  return {
    id: `REC-${store.storeId}-${product.productId}-${Date.now().toString().slice(-4)}`,
    storeId: store.storeId,
    storeName: store.name,
    productId: product.productId,
    productName: product.name,
    sku: product.sku,
    currentInventory: inventory.inventoryQuantity,
    forecastDemand: risk.forecastDemandHorizon,
    leadTimeDays: product.leadTimeDays,
    expectedLeadTimeDemand: risk.expectedLeadTimeDemand,
    safetyStock: risk.safetyStock,
    reorderPoint: risk.reorderPoint,
    recommendedQuantity,
    unitCost: product.unitCost,
    totalEstimatedCost,
    riskLevel: risk.riskLevel,
    reason,
    numericalExplanation: {
      leadTimeDemandFormula: `LTD = Average Daily Demand (${risk.avgDailyDemand}) × Lead Time (${product.leadTimeDays}d) = ${risk.expectedLeadTimeDemand} units`,
      safetyStockFormula: `SS = Z (${product.targetServiceLevel >= 0.98 ? '2.05' : '1.65'} for ${(product.targetServiceLevel * 100).toFixed(0)}% SL) × σ_d (${risk.dailyDemandStdDev}) × √${product.leadTimeDays} = ${risk.safetyStock} units`,
      reorderPointFormula: `ROP = Expected Lead-Time Demand (${risk.expectedLeadTimeDemand}) + Safety Stock (${risk.safetyStock}) = ${risk.reorderPoint} units`,
      orderQuantityFormula: `Order Qty = Target Inventory (${targetStockLevel}) - Current Stock (${inventory.inventoryQuantity}) - On Order (${inventory.onOrderQuantity}) = ${rawRequirement} units → Rounded with MOQ (${product.minOrderQuantity}) = ${recommendedQuantity} units`
    },
    status: 'PENDING',
    createdAt: new Date().toISOString()
  };
}
