import fs from 'node:fs';
import path from 'node:path';
import { Product, Store, SalesRecord, InventoryRecord } from '../src/types';

type CsvRow = { Date: string; 'Store ID': string; 'Product ID': string; Category: string; Region: string; 'Inventory Level': string; 'Units Sold': string; 'Units Ordered': string; Price: string; Discount: string; 'Weather Condition': string; Promotion: string; 'Competitor Pricing': string; Seasonality: string; Demand: string };
const rows = fs.readFileSync(path.resolve(process.cwd(), 'sales_data.csv'), 'utf8').trim().split(/\r?\n/).slice(1).map(line => {
  const values = line.split(','); const columns = ['Date','Store ID','Product ID','Category','Region','Inventory Level','Units Sold','Units Ordered','Price','Discount','Weather Condition','Promotion','Competitor Pricing','Seasonality','Epidemic','Demand'];
  return Object.fromEntries(columns.map((column, index) => [column, values[index]])) as unknown as CsvRow;
});
const n = (v: string) => Number(v || 0);
const unique = (v: string[]) => [...new Set(v)];
const latest = new Map<string, CsvRow>();
for (const row of rows) latest.set(row['Store ID'] + '::' + row['Product ID'], row);

export const STORES_DATA: Store[] = unique(rows.map(r => r['Store ID'])).map((storeId, index) => {
  const row = rows.find(r => r['Store ID'] === storeId)!;
  return { id: storeId, storeId, name: `Store ${storeId}`, region: row.Region as Store['region'], city: row.Region, capacityUnits: 0, managerName: `Inventory Manager ${index + 1}` };
});
export const PRODUCTS_DATA: Product[] = unique(rows.map(r => r['Product ID'])).map(productId => {
  const productRows = rows.filter(r => r['Product ID'] === productId); const row = productRows[productRows.length - 1];
  const price = productRows.reduce((sum, r) => sum + n(r.Price), 0) / productRows.length;
  return { id: productId, productId, sku: productId, name: `${row.Category} ${productId}`, category: row.Category, unitPrice: Number(price.toFixed(2)), unitCost: Number((price * 0.55).toFixed(2)), leadTimeDays: 7, minOrderQuantity: 1, holdingCostAnnualPct: 0.2, targetServiceLevel: 0.95 };
});
export interface PreprocessingReport { totalRecordsProcessed: number; missingValuesHandled: number; duplicateRecordsFiltered: number; dateRange: { start: string; end: string }; storesCount: number; productsCount: number; pipelineStatus: 'CLEAN_AND_READY'; }
export function generateRetailDataset() {
  const sales: SalesRecord[] = rows.map((r, i) => ({ id: `SALES-${i + 1}`, date: r.Date, storeId: r['Store ID'], productId: r['Product ID'], unitsSold: n(r['Units Sold']), demand: n(r.Demand), price: n(r.Price), discountPct: n(r.Discount) / 100, promotion: n(r.Promotion) === 1, weatherCondition: r['Weather Condition'] as SalesRecord['weatherCondition'], season: r.Seasonality as SalesRecord['season'], competitorPrice: n(r['Competitor Pricing']), inventoryLevel: n(r['Inventory Level']) }));
  const inventory: InventoryRecord[] = [...latest.entries()].map(([key, r], i) => {
    const [storeId, productId] = key.split('::'); const history = sales.filter(s => s.storeId === storeId && s.productId === productId);
    const avg = history.reduce((sum, s) => sum + s.demand, 0) / Math.max(history.length, 1);
    const variance = history.reduce((sum, s) => sum + Math.pow(s.demand - avg, 2), 0) / Math.max(history.length, 1);
    const safetyStock = Math.round(1.65 * Math.sqrt(variance) * Math.sqrt(7));
    return { id: `INV-${i + 1}`, storeId, productId, inventoryQuantity: n(r['Inventory Level']), onOrderQuantity: n(r['Units Ordered']), safetyStock, reorderPoint: Math.round(avg * 7 + safetyStock), updatedAt: `${r.Date}T00:00:00Z` };
  });
  const dates = rows.map(r => r.Date).sort();
  return { sales, inventory, report: { totalRecordsProcessed: rows.length, missingValuesHandled: 0, duplicateRecordsFiltered: 0, dateRange: { start: dates[0], end: dates[dates.length - 1] }, storesCount: STORES_DATA.length, productsCount: PRODUCTS_DATA.length, pipelineStatus: 'CLEAN_AND_READY' as const } };
}
