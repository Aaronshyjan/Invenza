from backend.extensions import db
from backend.models.entities import Recommendation,ApprovalHistory

def create_recommendation(product_id,store_id,risk,optimization,reason='Deterministic inventory recommendation'):
    existing = Recommendation.query.filter_by(product_id=product_id, store_id=store_id, approval_status='PENDING_APPROVAL').first()
    if existing:
        existing.risk_level = risk['risk_level']
        existing.priority = 'CRITICAL' if risk['risk_level']=='CRITICAL' else 'HIGH' if risk['risk_level']=='HIGH' else 'MEDIUM'
        existing.current_inventory = risk['current_inventory']
        existing.forecast_demand = risk['forecast_demand']
        existing.safety_stock = risk['safety_stock']
        existing.reorder_point = risk['reorder_point']
        existing.recommended_quantity = optimization['recommended_quantity']
        existing.estimated_cost = optimization['estimated_cost']
        existing.reason = reason
        db.session.commit()
        return existing
    
    rec=Recommendation(product_id=product_id,store_id=store_id,risk_level=risk['risk_level'],priority='CRITICAL' if risk['risk_level']=='CRITICAL' else 'HIGH' if risk['risk_level']=='HIGH' else 'MEDIUM',current_inventory=risk['current_inventory'],forecast_demand=risk['forecast_demand'],safety_stock=risk['safety_stock'],reorder_point=risk['reorder_point'],recommended_quantity=optimization['recommended_quantity'],estimated_cost=optimization['estimated_cost'],reason=reason)
    db.session.add(rec); db.session.commit(); return rec

def decide(recommendation_id,new_status,user,reason=''):
    rec=db.session.get(Recommendation,recommendation_id)
    if not rec: raise ValueError('Recommendation not found')
    if rec.approval_status != 'PENDING_APPROVAL': raise ValueError(f'Invalid state transition from {rec.approval_status}')
    if new_status not in {'APPROVED','REJECTED'}: raise ValueError('Invalid approval status')
    previous=rec.approval_status; rec.approval_status=new_status
    db.session.add(ApprovalHistory(recommendation_id=rec.id,action=new_status,user=user,reason=reason,previous_status=previous,new_status=new_status)); db.session.commit(); return rec

def serialize(rec):
    cost = getattr(rec, 'estimated_cost', 0)
    qty = getattr(rec, 'recommended_quantity', 1)
    return {
        'id': rec.id,
        'productId': rec.product_id,
        'productName': f'Product {rec.product_id}',
        'sku': rec.product_id,
        'storeId': rec.store_id,
        'storeName': f'Store {rec.store_id}',
        'riskLevel': rec.risk_level,
        'priority': rec.priority,
        'currentInventory': rec.current_inventory,
        'forecastDemand': rec.forecast_demand,
        'leadTimeDays': 7,
        'expectedLeadTimeDemand': getattr(rec, 'forecast_demand', 0),
        'safetyStock': rec.safety_stock,
        'reorderPoint': rec.reorder_point,
        'recommendedQuantity': qty,
        'unitCost': cost / max(qty, 1),
        'totalEstimatedCost': cost,
        'reason': rec.reason,
        'status': rec.approval_status,
        'createdAt': rec.created_at.isoformat(),
        'updatedAt': rec.updated_at.isoformat()
    }
