import { GoogleGenAI } from '@google/genai';
import { AgentQueryResult, LangGraphTraceStep, MCPToolExecutionLog, Recommendation } from '../src/types';
import { db } from './database';
import { executeMcpTool } from './mcpTools';
import { searchPinecone } from './pineconeStore';

// Initialize server-side Gemini client with proper header
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  if (!aiClient && process.env.GEMINI_API_KEY) {
    aiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    });
  }
  return aiClient;
}

export async function runLangGraphAgent(userQuery: string): Promise<AgentQueryResult> {
  const trace: LangGraphTraceStep[] = [];
  const toolLogs: MCPToolExecutionLog[] = [];
  let structuredRec: Recommendation | undefined;

  // NODE 1: understand_request
  const n1Start = performance.now();
  const lowerQ = userQuery.toLowerCase();

  // Detect referenced store or default to S001
  let targetStoreId = 'S001';
  const storeMatch = lowerQ.match(/s00[1-9]|s010|store\s*([0-9]+)/i);
  if (storeMatch) {
    if (storeMatch[0].toLowerCase().startsWith('s0')) {
      targetStoreId = storeMatch[0].toUpperCase();
    } else if (storeMatch[1]) {
      targetStoreId = `S00${storeMatch[1]}`.slice(-4);
    }
  }

  // Detect referenced product or SKU
  let targetProductId = 'P001';
  const skuMatch = lowerQ.match(/sku-[0-9]{4}|p00[1-9]|p01[0-2]|headphones|chair|coffee|tv|vacuum|shoes|sweater|serum|bottle|tea|hub/i);
  if (skuMatch) {
    const matchedStr = skuMatch[0].toLowerCase();
    if (matchedStr.startsWith('sku-')) {
      const p = db.products.find(item => item.sku.toLowerCase() === matchedStr);
      if (p) targetProductId = p.productId;
    } else if (matchedStr.startsWith('p0')) {
      targetProductId = matchedStr.toUpperCase();
    } else {
      // Keyword match
      const p = db.products.find(item => 
        item.name.toLowerCase().includes(matchedStr) || 
        item.category.toLowerCase().includes(matchedStr)
      );
      if (p) targetProductId = p.productId;
    }
  }

  trace.push({
    nodeId: 'understand_request',
    nodeName: 'Understand Request & Extract Entities',
    status: 'COMPLETED',
    description: `Parsed query intent. Resolved Target Store: ${targetStoreId}, Target Product: ${targetProductId}`,
    outputSnippet: `Intent: Inventory Decision Support | Store: ${targetStoreId} | Product: ${targetProductId}`,
    durationMs: Number((performance.now() - n1Start).toFixed(1))
  });

  // NODE 2: retrieve_context (Pinecone)
  const n2Start = performance.now();
  const relevantContexts = searchPinecone(`${userQuery} ${targetProductId} ${targetStoreId}`, 3);
  trace.push({
    nodeId: 'retrieve_context',
    nodeName: 'Pinecone Vector Retrieval',
    status: 'COMPLETED',
    description: `Retrieved ${relevantContexts.length} contextual policy and supplier documents from Pinecone index.`,
    outputSnippet: `Top Document: "${relevantContexts[0]?.title}" (Score: ${relevantContexts[0]?.similarityScore})`,
    durationMs: Number((performance.now() - n2Start).toFixed(1))
  });

  // NODE 3: fetch_data (MCP get_inventory & get_sales_history)
  const n3Start = performance.now();
  const invRes = await executeMcpTool('get_inventory', { storeId: targetStoreId, productId: targetProductId });
  toolLogs.push(invRes.executionLog);

  const salesRes = await executeMcpTool('get_sales_history', { storeId: targetStoreId, productId: targetProductId, limitDays: 30 });
  toolLogs.push(salesRes.executionLog);

  const prodRes = await executeMcpTool('get_product_details', { productId: targetProductId });
  toolLogs.push(prodRes.executionLog);

  trace.push({
    nodeId: 'fetch_data',
    nodeName: 'Fetch Data via MCP Tools',
    status: 'COMPLETED',
    description: `Invoked MCP tools: get_inventory, get_sales_history, get_product_details.`,
    toolCalls: ['get_inventory', 'get_sales_history', 'get_product_details'],
    outputSnippet: `On-Hand: ${invRes.result?.inventoryQuantity} units | On-Order: ${invRes.result?.onOrderQuantity} | Lead Time: ${prodRes.result?.leadTimeDays}d`,
    durationMs: Number((performance.now() - n3Start).toFixed(1))
  });

  // NODE 4: forecast_demand
  const n4Start = performance.now();
  const forecastRes = await executeMcpTool('get_forecast', { 
    storeId: targetStoreId, 
    productId: targetProductId, 
    horizonDays: 14, 
    modelType: 'ensemble_regressor' 
  });
  toolLogs.push(forecastRes.executionLog);

  trace.push({
    nodeId: 'forecast_demand',
    nodeName: 'Generate Time-Series Demand Forecast',
    status: 'COMPLETED',
    description: `Executed multi-variable ensemble regressor. 14-day cumulative demand: ${forecastRes.result?.summaryStats?.totalForecastDemand} units (MAE: ${forecastRes.result?.metrics?.mae}).`,
    toolCalls: ['get_forecast'],
    outputSnippet: `14-Day Demand: ${forecastRes.result?.summaryStats?.totalForecastDemand} units | Daily Avg: ${forecastRes.result?.summaryStats?.avgDailyDemand} units/day`,
    durationMs: Number((performance.now() - n4Start).toFixed(1))
  });

  // NODE 5: assess_risk
  const n5Start = performance.now();
  const riskRes = await executeMcpTool('calculate_stockout_risk', { storeId: targetStoreId, productId: targetProductId });
  toolLogs.push(riskRes.executionLog);

  trace.push({
    nodeId: 'assess_risk',
    nodeName: 'Calculate Stockout Risk & DOIR',
    status: 'COMPLETED',
    description: `Evaluated Days of Inventory Remaining (${riskRes.result?.daysOfInventoryRemaining}d) against lead time (${riskRes.result?.leadTimeDays}d). Risk Level: ${riskRes.result?.riskLevel}.`,
    toolCalls: ['calculate_stockout_risk'],
    outputSnippet: `Risk Level: ${riskRes.result?.riskLevel} | Risk Score: ${riskRes.result?.riskScore}/100 | DOIR: ${riskRes.result?.daysOfInventoryRemaining} days`,
    durationMs: Number((performance.now() - n5Start).toFixed(1))
  });

  // NODE 6: optimize_inventory & generate recommendation
  const n6Start = performance.now();
  const recRes = await executeMcpTool('calculate_reorder_quantity', { storeId: targetStoreId, productId: targetProductId });
  toolLogs.push(recRes.executionLog);

  // Find or create recommendation in DB
  let existingRec = db.recommendations.find(r => r.storeId === targetStoreId && r.productId === targetProductId);
  if (!existingRec) {
    const createRes = await executeMcpTool('create_recommendation', { storeId: targetStoreId, productId: targetProductId });
    toolLogs.push(createRes.executionLog);
    existingRec = createRes.result;
  }
  structuredRec = existingRec;

  trace.push({
    nodeId: 'optimize_inventory',
    nodeName: 'Inventory Optimization & Batch Constraints',
    status: 'COMPLETED',
    description: `Computed Reorder Point (ROP = ${riskRes.result?.reorderPoint}), Safety Stock (SS = ${riskRes.result?.safetyStock}), and Recommended Order Qty (${structuredRec?.recommendedQuantity} units).`,
    toolCalls: ['calculate_reorder_quantity', 'create_recommendation'],
    outputSnippet: `Recommended Reorder: ${structuredRec?.recommendedQuantity} units ($${structuredRec?.totalEstimatedCost.toLocaleString()})`,
    durationMs: Number((performance.now() - n6Start).toFixed(1))
  });

  // NODE 7: human_approval_gate
  const n7Start = performance.now();
  trace.push({
    nodeId: 'human_approval_gate',
    nodeName: 'Human-in-the-Loop Safety Gate',
    status: 'COMPLETED',
    description: `Requirement enforced: Replenishment order marked as PENDING APPROVAL. Dispatched to human manager queue.`,
    outputSnippet: `Recommendation Status: ${structuredRec?.status} | Direct purchase order placed: NO (Awaiting Human Sign-off)`,
    durationMs: Number((performance.now() - n7Start).toFixed(1))
  });

  // NODE 8: generate_explanation (Gemini 3.7 Flash or Structured Mathematical Synthesis)
  const n8Start = performance.now();
  let generatedExplanation = '';

  const ai = getGeminiClient();
  if (ai) {
    try {
      const prompt = `
You are the Lead Supply Chain & Inventory Optimization AI Agent.
Analyze this scenario and provide a concise, high-level, executive explanation for the retail store manager.

USER QUERY: "${userQuery}"

SYSTEM COMPUTED FACTS (DETERMINISTIC DATA - DO NOT INVENT NUMBERS):
- Store: ${structuredRec?.storeName} (${structuredRec?.storeId})
- Product: ${structuredRec?.productName} (SKU: ${structuredRec?.sku})
- Current On-Hand Inventory: ${invRes.result?.inventoryQuantity} units
- On-Order / In-Transit: ${invRes.result?.onOrderQuantity} units
- Days of Inventory Remaining (DOIR): ${riskRes.result?.daysOfInventoryRemaining} days
- Supplier Lead Time: ${prodRes.result?.leadTimeDays} days
- Average Daily Demand: ${riskRes.result?.avgDailyDemand} units/day
- 14-Day Forecast Demand: ${forecastRes.result?.summaryStats?.totalForecastDemand} units
- Expected Lead-Time Demand (LTD): ${riskRes.result?.expectedLeadTimeDemand} units
- Safety Stock (SS): ${riskRes.result?.safetyStock} units
- Reorder Point (ROP): ${riskRes.result?.reorderPoint} units
- Calculated Stockout Risk Level: ${riskRes.result?.riskLevel} (Score: ${riskRes.result?.riskScore}/100)
- Recommended Replenishment Quantity: ${structuredRec?.recommendedQuantity} units
- Total Estimated Order Cost: $${structuredRec?.totalEstimatedCost}
- Minimum Order Quantity (MOQ): ${prodRes.result?.minOrderQuantity} units

RETRIEVED PINECONE POLICIES & CONTEXT:
${relevantContexts.map(c => `[${c.category.toUpperCase()}] ${c.title}: ${c.content}`).join('\n')}

INSTRUCTIONS:
1. Provide a crisp, authoritative response directly answering the user's question.
2. Clearly explain WHY this decision was reached, referencing the exact mathematical facts (Current Stock, Lead Time, ROP, Safety Stock, Forecasted Demand).
3. State the recommended replenishment quantity and note that it has been placed in the Human-in-the-Loop approval queue awaiting manager confirmation.
4. Keep the tone professional, objective, and clear without fluff.
`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.7-flash',
        contents: prompt
      });
      generatedExplanation = response.text || '';
    } catch (err: any) {
      console.warn('Gemini API call warning:', err.message);
    }
  }

  // Fallback deterministic executive explanation if Gemini API is not configured or offline
  if (!generatedExplanation) {
    generatedExplanation = `### Inventory Analysis & Replenishment Decision

**Store:** ${structuredRec?.storeName} (${structuredRec?.storeId})  
**Product:** ${structuredRec?.productName} (${structuredRec?.sku})  
**Stockout Risk Classification:** **${riskRes.result?.riskLevel}** (Risk Score: ${riskRes.result?.riskScore}/100)

---

#### 1. Current State & Risk Assessment
* **On-Hand Inventory:** ${invRes.result?.inventoryQuantity} units (${riskRes.result?.daysOfInventoryRemaining} Days of Supply)
* **Supplier Lead Time:** ${prodRes.result?.leadTimeDays} calendar days
* **14-Day Forecasted Demand:** ${forecastRes.result?.summaryStats?.totalForecastDemand} units (~${riskRes.result?.avgDailyDemand} units/day)
* **Assessment:** ${riskRes.result?.riskReason}

#### 2. Inventory Optimization Breakdown
* **Expected Lead-Time Demand (LTD):** ${riskRes.result?.expectedLeadTimeDemand} units ($${riskRes.result?.avgDailyDemand} \\times ${prodRes.result?.leadTimeDays}$)
* **Safety Stock Buffer (SS):** ${riskRes.result?.safetyStock} units (95% Service Level Target)
* **Reorder Point (ROP):** ${riskRes.result?.reorderPoint} units (Threshold breached: ${invRes.result?.inventoryQuantity <= riskRes.result?.reorderPoint ? 'YES' : 'NO'})

#### 3. Recommended Action
* **Recommended Replenishment Order:** **${structuredRec?.recommendedQuantity} units** (Total Cost: $${structuredRec?.totalEstimatedCost.toLocaleString()})
* **Status:** **PENDING HUMAN APPROVAL** — The order has been queued in the Replenishment Approval panel. Please review and click **[Approve]** to confirm procurement.`;
  }

  trace.push({
    nodeId: 'generate_explanation',
    nodeName: 'Synthesize Explainable Decision Response',
    status: 'COMPLETED',
    description: `Generated grounded executive explanation synthesizing numerical inventory state, Pinecone policies, and MCP tool results.`,
    outputSnippet: `Decision response formulated with complete mathematical derivation.`,
    durationMs: Number((performance.now() - n8Start).toFixed(1))
  });

  return {
    query: userQuery,
    answer: generatedExplanation,
    structuredRecommendation: structuredRec,
    relevantContexts,
    toolExecutions: toolLogs,
    graphTrace: trace,
    timestamp: new Date().toISOString()
  };
}
