import math
def assess(inventory, demand, lead_time=7, service_level=.95, forecast_demand=0):
    avg=max(float(sum(demand)/max(len(demand),1)),1); std=math.sqrt(sum((x-avg)**2 for x in demand)/max(len(demand),1)); z=2.33 if service_level>=.99 else 2.05 if service_level>=.98 else 1.65
    ltd=avg*lead_time; safety=z*std*math.sqrt(lead_time); rop=ltd+safety; coverage=inventory/avg
    if inventory <= 0 or coverage < lead_time*.75: level='CRITICAL'
    elif inventory <= rop: level='HIGH'
    elif inventory <= rop*1.25: level='MEDIUM'
    else: level='LOW'
    return {'current_inventory':inventory,'average_daily_demand':round(avg,2),'demand_volatility':round(std,2),'inventory_coverage_days':round(coverage,2),'lead_time_demand':round(ltd,2),'safety_stock':round(safety,2),'reorder_point':round(rop,2),'forecast_demand':round(forecast_demand,2),'risk_level':level,'stockout_probability':round(min(.99,max(.01,1/(1+math.exp(1.7*(inventory-ltd)/max(std*math.sqrt(lead_time),1))))),4),'overstock': inventory > rop*2}
