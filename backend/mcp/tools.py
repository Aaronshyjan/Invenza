class MCPTools:
    def __init__(self, service): self.service=service
    def get_sales_history(self, product_id, store_id, limit=90): return self.service.history(product_id,store_id).tail(limit).to_dict('records')
    def get_inventory(self, product_id, store_id): return self.service.inventory(product_id,store_id)
    def get_product_details(self, product_id): return self.service.product(product_id)
    def forecast_demand(self, product_id, store_id, horizon=14): return self.service.forecast(product_id,store_id,horizon)
    def calculate_stockout_risk(self, product_id, store_id): return self.service.risk(product_id,store_id)
    def calculate_safety_stock(self, product_id, store_id): return {'safety_stock':self.service.risk(product_id,store_id)['safety_stock']}
    def calculate_reorder_point(self, product_id, store_id): return {'reorder_point':self.service.risk(product_id,store_id)['reorder_point']}
    def optimize_order_quantity(self, product_id, store_id): return self.service.optimize(product_id,store_id)
    def explain_forecast(self, product_id, store_id): return {'explanation':'Forecast uses leakage-safe lag, rolling, calendar, price, and promotion features.'}
