def optimize(risk, unit_cost=0, moq=1, capacity=None):
    target = risk['lead_time_demand'] + risk['safety_stock'] + risk['forecast_demand'] / 2
    quantity = max(0, target - risk['current_inventory'])
    quantity = max(moq, quantity) if quantity > 0 else 0
    if capacity is not None: quantity = min(quantity, max(0, capacity-risk['current_inventory']))
    quantity = int(round(quantity / max(moq,1)) * max(moq,1))
    return {'recommended_quantity':quantity,'estimated_cost':round(quantity*unit_cost,2),'objective':'minimize holding cost + stockout penalty + ordering cost','deterministic':True}
