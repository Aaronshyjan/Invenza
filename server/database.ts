import { ApprovalRecord, InventoryRecord, Product, Recommendation, RiskAnalysis, SalesRecord, Store } from '../src/types';
import { generateRetailDataset, PRODUCTS_DATA, STORES_DATA } from './dataset';
import { calculateStockoutRisk, generateReplenishmentRecommendation } from './inventoryOptimization';

class DatabaseStore {
  public products: Product[] = [];
  public stores: Store[] = [];
  public sales: SalesRecord[] = [];
  public inventory: InventoryRecord[] = [];
  public riskAnalysis: RiskAnalysis[] = [];
  public recommendations: Recommendation[] = [];
  public approvals: ApprovalRecord[] = [];
  public initialized = false;

  constructor() {
    this.init();
  }

  public init() {
    if (this.initialized) return;

    this.products = [...PRODUCTS_DATA];
    this.stores = [...STORES_DATA];

    const { sales, inventory } = generateRetailDataset();
    this.sales = sales;
    this.inventory = inventory;

    this.refreshRisksAndRecommendations();
    this.initialized = true;
  }

  public refreshRisksAndRecommendations() {
    const risks: RiskAnalysis[] = [];
    const recs: Recommendation[] = [];

    for (const store of this.stores) {
      for (const product of this.products) {
        const inv = this.inventory.find(i => i.storeId === store.storeId && i.productId === product.productId);
        if (!inv) continue;

        const history = this.sales.filter(s => s.storeId === store.storeId && s.productId === product.productId);
        if (history.length === 0) continue;

        const risk = calculateStockoutRisk(product, store, inv, history);
        risks.push(risk);

        // Update inventory record with fresh computed ROP & SS
        inv.safetyStock = risk.safetyStock;
        inv.reorderPoint = risk.reorderPoint;

        // Generate recommendations for at-risk products
        if (risk.riskLevel === 'CRITICAL' || risk.riskLevel === 'HIGH' || risk.riskLevel === 'MEDIUM') {
          // Check if recommendation already exists to preserve approved status
          const existing = this.recommendations.find(r => r.storeId === store.storeId && r.productId === product.productId);
          if (existing && existing.status !== 'PENDING') {
            recs.push(existing);
          } else {
            const rec = generateReplenishmentRecommendation(product, store, inv, risk);
            recs.push(rec);
          }
        }
      }
    }

    this.riskAnalysis = risks;
    this.recommendations = recs;
  }

  public approveRecommendation(recId: string, approvedBy: string, comment: string, modifiedQuantity?: number): Recommendation {
    const rec = this.recommendations.find(r => r.id === recId);
    if (!rec) {
      throw new Error(`Recommendation ${recId} not found`);
    }

    const qty = modifiedQuantity && modifiedQuantity > 0 ? modifiedQuantity : rec.recommendedQuantity;
    rec.status = 'APPROVED';
    rec.approvedAt = new Date().toISOString();
    rec.approvedBy = approvedBy || 'Manager (User)';
    rec.managerComment = comment || 'Approved for procurement';
    rec.recommendedQuantity = qty;
    rec.totalEstimatedCost = Number((qty * rec.unitCost).toFixed(2));

    // Update inventory onOrderQuantity
    const inv = this.inventory.find(i => i.storeId === rec.storeId && i.productId === rec.productId);
    if (inv) {
      inv.onOrderQuantity += qty;
      inv.updatedAt = new Date().toISOString();
    }

    // Record in Approvals audit table
    const approval: ApprovalRecord = {
      id: `APP-${Date.now()}`,
      recommendationId: rec.id,
      decision: 'APPROVED',
      approvedQuantity: qty,
      approvedBy: rec.approvedBy,
      managerComment: rec.managerComment,
      timestamp: rec.approvedAt
    };
    this.approvals.push(approval);

    // Re-evaluate risk
    this.refreshRisksAndRecommendations();
    return rec;
  }

  public rejectRecommendation(recId: string, rejectedBy: string, reason: string): Recommendation {
    const rec = this.recommendations.find(r => r.id === recId);
    if (!rec) {
      throw new Error(`Recommendation ${recId} not found`);
    }

    rec.status = 'REJECTED';
    rec.approvedAt = new Date().toISOString();
    rec.approvedBy = rejectedBy || 'Manager (User)';
    rec.managerComment = reason || 'Rejected by human inventory supervisor';

    // Record in Approvals audit table
    const approval: ApprovalRecord = {
      id: `APP-${Date.now()}`,
      recommendationId: rec.id,
      decision: 'REJECTED',
      approvedQuantity: 0,
      approvedBy: rec.approvedBy,
      managerComment: rec.managerComment,
      timestamp: rec.approvedAt
    };
    this.approvals.push(approval);

    return rec;
  }
}

export const db = new DatabaseStore();
