from backend.mcp.tools import MCPTools
class MCPClient:
 def __init__(self,service): self.tools=MCPTools(service)
 def call_tool(self,name,arguments):
  allowed={'get_inventory':self.tools.get_inventory,'forecast_demand':self.tools.forecast_demand,'calculate_stockout_risk':self.tools.calculate_stockout_risk,'optimize_order_quantity':self.tools.optimize_order_quantity,'get_sales_history':self.tools.get_sales_history,'get_product_details':self.tools.get_product_details,'calculate_safety_stock':self.tools.calculate_safety_stock,'calculate_reorder_point':self.tools.calculate_reorder_point,'explain_forecast':self.tools.explain_forecast}
  if name not in allowed: raise ValueError(f'Unknown MCP tool: {name}')
  return allowed[name](**arguments)