export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type ForecastModelType = 
  | 'baseline' 
  | 'moving_average' 
  | 'exponential_smoothing' 
  | 'arima_trend_seasonal' 
  | 'ensemble_regressor';

export interface Product {
  id: string;
  productId: string;
  sku: string;
  name: string;
  category: string;
  unitPrice: number;
  unitCost: number;
  leadTimeDays: number;
  minOrderQuantity: number;
  holdingCostAnnualPct: number;
  targetServiceLevel: number; // e.g. 0.95 (95%)
  created_at?: string;
}

export interface Store {
  id: string;
  storeId: string;
  name: string;
  region: 'North' | 'South' | 'East' | 'West';
  city: string;
  capacityUnits: number;
  managerName: string;
}

export interface SalesRecord {
  id: string;
  date: string;
  storeId: string;
  productId: string;
  unitsSold: number;
  demand: number;
  price: number;
  discountPct: number;
  promotion: boolean;
  weatherCondition: 'Sunny' | 'Rainy' | 'Snowy' | 'Cloudy' | 'Stormy';
  season: 'Spring' | 'Summer' | 'Autumn' | 'Winter';
  competitorPrice: number;
  inventoryLevel: number;
}

export interface InventoryRecord {
  id: string;
  storeId: string;
  productId: string;
  inventoryQuantity: number;
  onOrderQuantity: number;
  safetyStock: number;
  reorderPoint: number;
  updatedAt: string;
}

export interface ForecastPoint {
  date: string;
  historicalActual?: number;
  predictedDemand: number;
  lowerBound80: number;
  upperBound80: number;
  lowerBound95: number;
  upperBound95: number;
  modelName: string;
}

export interface ForecastResult {
  productId: string;
  storeId: string;
  modelName: ForecastModelType;
  modelDisplayName: string;
  horizonDays: number;
  generatedAt: string;
  metrics: {
    mae: number;
    rmse: number;
    mape: number;
    smape: number;
  };
  points: ForecastPoint[];
  summaryStats: {
    totalForecastDemand: number;
    avgDailyDemand: number;
    peakDailyDemand: number;
    dailyDemandStdDev: number;
  };
}

export interface RiskAnalysis {
  id: string;
  storeId: string;
  productId: string;
  productName: string;
  sku: string;
  category: string;
  region: string;
  currentInventory: number;
  onOrderQuantity: number;
  leadTimeDays: number;
  avgDailyDemand: number;
  dailyDemandStdDev: number;
  forecastDemandHorizon: number; // e.g. next 14 days
  expectedLeadTimeDemand: number;
  safetyStock: number;
  reorderPoint: number;
  daysOfInventoryRemaining: number;
  riskScore: number; // 0 to 100
  riskLevel: RiskLevel;
  riskReason: string;
  stockoutProbability: number;
  recommendedAction: string;
}

export interface Recommendation {
  id: string;
  storeId: string;
  storeName: string;
  productId: string;
  productName: string;
  sku: string;
  currentInventory: number;
  forecastDemand: number;
  leadTimeDays: number;
  expectedLeadTimeDemand: number;
  safetyStock: number;
  reorderPoint: number;
  recommendedQuantity: number;
  unitCost: number;
  totalEstimatedCost: number;
  riskLevel: RiskLevel;
  reason: string;
  numericalExplanation: {
    leadTimeDemandFormula: string;
    safetyStockFormula: string;
    reorderPointFormula: string;
    orderQuantityFormula: string;
  };
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt: string;
  approvedAt?: string;
  approvedBy?: string;
  managerComment?: string;
}

export interface ApprovalRecord {
  id: string;
  recommendationId: string;
  decision: 'APPROVED' | 'REJECTED';
  approvedQuantity: number;
  approvedBy: string;
  managerComment: string;
  timestamp: string;
}

export interface ModelBenchmark {
  modelKey: ForecastModelType;
  modelName: string;
  mae: number;
  rmse: number;
  mape: number;
  smape: number;
  latencyMs: number;
  isBest: boolean;
  description: string;
}

export interface MCPToolDeclaration {
  name: string;
  description: string;
  parameters: {
    type: 'object';
    properties: Record<string, { type: string; description: string; enum?: string[] }>;
    required: string[];
  };
}

export interface MCPToolExecutionLog {
  id: string;
  toolName: string;
  args: Record<string, any>;
  result: any;
  durationMs: number;
  timestamp: string;
  status: 'SUCCESS' | 'ERROR';
}

export interface PineconeDocument {
  id: string;
  category: 'product_spec' | 'store_policy' | 'supplier_contract' | 'seasonal_event' | 'inventory_rule';
  title: string;
  content: string;
  metadata: Record<string, any>;
  similarityScore?: number;
}

export interface LangGraphTraceStep {
  nodeId: string;
  nodeName: string;
  status: 'COMPLETED' | 'RUNNING' | 'FAILED' | 'SKIPPED';
  description: string;
  toolCalls?: string[];
  outputSnippet?: string;
  durationMs: number;
}

export interface AgentQueryResult {
  query: string;
  answer: string;
  structuredRecommendation?: Recommendation;
  relevantContexts: PineconeDocument[];
  toolExecutions: MCPToolExecutionLog[];
  graphTrace: LangGraphTraceStep[];
  timestamp: string;
}
