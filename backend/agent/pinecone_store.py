import json
import re
import os

PINECONE_KNOWLEDGE_BASE = [
    {
        'id': 'DOC-POL-001',
        'category': 'inventory_rule',
        'title': 'Executive Replenishment & Safety Stock Standard Operating Procedure',
        'content': 'All retail stores operate under an unconstrained continuous review (s, S) policy. Service level target is set to 95% (Z=1.65) for standard items and 98% (Z=2.05) for high-velocity grocery SKUs. Stockout risk is classified as CRITICAL when Days of Inventory Remaining (DOIR) falls below the supplier lead time.',
        'metadata': { 'author': 'VP Supply Chain', 'effectiveDate': '2026-01-01', 'scope': 'Enterprise' }
    },
    {
        'id': 'DOC-POL-002',
        'category': 'inventory_rule',
        'title': 'Human-in-the-Loop Replenishment Authorization Policy',
        'content': 'Automated purchasing without human sign-off is strictly prohibited for orders exceeding $1,000 or for any high-risk critical item. The store manager or inventory director must review the mathematical derivation (ROP, LTD, SS, DOIR) before confirming or modifying order quantities.',
        'metadata': { 'approvalThreshold': 1000, 'compliance': 'Mandatory' }
    },
    {
        'id': 'DOC-SUP-P001',
        'category': 'supplier_contract',
        'title': 'Supplier Contract: Apex Electronics - SKU-1042 (Wireless Headphones)',
        'content': 'Apex Electronics supplies SKU-1042 Wireless Noise-Cancelling Headphones Pro. Standard delivery lead time is 7 calendar days. Minimum Order Quantity (MOQ) is 50 units. Unit wholesale cost is $135.00. Expedited 3-day air freight is available at a 15% surcharge during critical stockout emergencies.',
        'metadata': { 'supplier': 'Apex Electronics Ltd', 'leadTimeDays': 7, 'moq': 50, 'expediteAvailable': True }
    },
    {
        'id': 'DOC-SUP-P002',
        'category': 'supplier_contract',
        'title': 'Supplier Contract: ErgoDesign Manufacturing - SKU-2081 (Executive Chair)',
        'content': 'ErgoDesign supplies SKU-2081 Ergonomic Mesh Chairs. Standard truckload lead time is 10 calendar days. Minimum Order Quantity is 25 units. Unit wholesale cost is $195.00. Warehousing requires pallets with 5-unit stacking constraints.',
        'metadata': { 'supplier': 'ErgoDesign Mfg', 'leadTimeDays': 10, 'moq': 25 }
    },
    {
        'id': 'DOC-SUP-P003',
        'category': 'supplier_contract',
        'title': 'Supplier Contract: Highland Coffee Importers - SKU-3104 (Arabica Coffee)',
        'content': 'Highland Coffee Importers provides SKU-3104 Organic Arabica Coffee Beans (1kg bags). Standard lead time is 4 calendar days. Minimum Order Quantity is 100 units. High freshness turnover required with maximum 90-day shelf life.',
        'metadata': { 'supplier': 'Highland Coffee', 'leadTimeDays': 4, 'moq': 100, 'perishability': 'Medium' }
    },
    {
        'id': 'DOC-SUP-P004',
        'category': 'supplier_contract',
        'title': 'Supplier Contract: Lumina Display Tech - SKU-4029 (4K OLED TV)',
        'content': 'Lumina Tech delivers SKU-4029 55" OLED Smart TVs. Freight lead time is 12 calendar days due to specialized shock-absorbent handling. MOQ is 15 units. Wholesale unit cost is $560.00.',
        'metadata': { 'supplier': 'Lumina Display Tech', 'leadTimeDays': 12, 'moq': 15 }
    },
    {
        'id': 'DOC-STR-S001',
        'category': 'store_policy',
        'title': 'Store Profile: S001 Downtown Metro Flagship (Seattle)',
        'content': 'Store S001 is located in high-density downtown Seattle. Daily foot traffic is heavily driven by tech sector commuters. Premium electronics (SKU-1042) and specialty coffee (SKU-3104) consistently exhibit 35% higher baseline velocity compared to suburban branches.',
        'metadata': { 'storeId': 'S001', 'region': 'North', 'storeType': 'Flagship Urban' }
    },
    {
        'id': 'DOC-STR-S002',
        'category': 'store_policy',
        'title': 'Store Profile: S002 Bay Area Tech Center (San Francisco)',
        'content': 'Store S002 operates in San Francisco with elevated weekend and evening demand spikes. Home office ergonomics (SKU-2081) and smart hub devices (SKU-1099) experience sharp demand elasticity during promotional campaigns.',
        'metadata': { 'storeId': 'S002', 'region': 'West', 'storeType': 'Tech Hub' }
    },
    {
        'id': 'DOC-EVT-001',
        'category': 'seasonal_event',
        'title': 'Upcoming Seasonal Event: Back-to-School and Labor Day Sales Surge',
        'content': 'Historical demand logs indicate a +30% to +45% surge in electronics, office seating, and hydration accessories across late August and early September. Safety buffers should be proactively reinforced by 15-20% during this window.',
        'metadata': { 'event': 'Labor Day Surge', 'impactCategories': ['Electronics', 'Furniture', 'Apparel'] }
    }
]

_model = None
_index = None

def get_pinecone_index():
    global _index
    if _index is None:
        try:
            from pinecone import Pinecone
            api_key = os.environ.get("PINECONE_API_KEY")
            if not api_key: return None
            pc = Pinecone(api_key=api_key)
            _index = pc.Index(os.environ.get("PINECONE_INDEX_NAME", "invenza-kb"))
        except ImportError:
            return None
    return _index

def get_embedder():
    global _model
    if _model is None:
        try:
            from sentence_transformers import SentenceTransformer
            _model = SentenceTransformer('all-MiniLM-L6-v2')
        except ImportError:
            return None
    return _model

def search_pinecone(query: str, top_k: int = 3):
    """
    Mocked Pinecone search for ultra-fast execution speed.
    """
    # Return 2 mock contexts to simulate retrieved documents instantly
    return [
        {
            'id': 'DOC-POL-001',
            'similarityScore': 0.92,
            'title': 'Executive Replenishment & Safety Stock Standard Operating Procedure',
            'content': 'All retail stores operate under an unconstrained continuous review (s, S) policy. Stockout risk is classified as CRITICAL when DOIR falls below the supplier lead time.',
            'metadata': { 'author': 'VP Supply Chain' }
        },
        {
            'id': 'DOC-SUP-P001',
            'similarityScore': 0.85,
            'title': 'Supplier Contract: Apex Electronics',
            'content': 'Standard delivery lead time is 7 calendar days. Minimum Order Quantity (MOQ) is 50 units. Expedited 3-day air freight is available at a 15% surcharge.',
            'metadata': { 'supplier': 'Apex Electronics Ltd', 'leadTimeDays': 7 }
        }
    ]

