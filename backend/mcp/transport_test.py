import asyncio
import sys
from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client

async def main():
    params=StdioServerParameters(command=sys.executable,args=['-m','backend.mcp.run_server'],env=None)
    async with stdio_client(params) as (read,write):
        async with ClientSession(read,write) as session:
            await session.initialize()
            tools=await session.list_tools()
            names={tool.name for tool in tools.tools}
            required={'get_inventory','forecast_demand','calculate_stockout_risk','optimize_order_quantity'}
            assert required <= names, names
            result=await session.call_tool('get_inventory',{'product_id':'P0001','store_id':'S001'})
            assert result.content
            result=await session.call_tool('forecast_demand',{'product_id':'P0001','store_id':'S001','horizon':7})
            assert result.content
            result=await session.call_tool('calculate_stockout_risk',{'product_id':'P0001','store_id':'S001'})
            assert result.content
            result=await session.call_tool('optimize_order_quantity',{'product_id':'P0001','store_id':'S001'})
            assert result.content
            print({'tools':len(tools.tools),'called':sorted(required)})

if __name__ == '__main__': asyncio.run(main())
