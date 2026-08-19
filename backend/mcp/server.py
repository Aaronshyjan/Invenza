from backend.mcp.tools import MCPTools

def build_mcp_server(service):
    try:
        from mcp.server.fastmcp import FastMCP
    except ImportError as exc:
        raise RuntimeError('Install mcp to run the MCP server') from exc
    mcp=FastMCP('demand-forecasting')
    tools=MCPTools(service)
    @mcp.tool()
    def forecast_demand(product_id:str,store_id:str,horizon:int=14): return tools.forecast_demand(product_id,store_id,horizon)
    @mcp.tool()
    def get_sales_history(product_id:str,store_id:str,limit:int=90): return tools.get_sales_history(product_id,store_id,limit)
    @mcp.tool()
    def get_inventory(product_id:str,store_id:str): return tools.get_inventory(product_id,store_id)
    @mcp.tool()
    def get_product_details(product_id:str): return tools.get_product_details(product_id)
    @mcp.tool()
    def calculate_stockout_risk(product_id:str,store_id:str): return tools.calculate_stockout_risk(product_id,store_id)
    @mcp.tool()
    def calculate_safety_stock(product_id:str,store_id:str): return tools.calculate_safety_stock(product_id,store_id)
    @mcp.tool()
    def calculate_reorder_point(product_id:str,store_id:str): return tools.calculate_reorder_point(product_id,store_id)
    @mcp.tool()
    def optimize_order_quantity(product_id:str,store_id:str): return tools.optimize_order_quantity(product_id,store_id)
    @mcp.tool()
    def explain_forecast(product_id:str,store_id:str): return tools.explain_forecast(product_id,store_id)
    return mcp
