import pytest
from backend.app import app
from backend.config import DATABASE_URL
from sqlalchemy import create_engine,text

@pytest.fixture
def client():
    app.config['TESTING']=True
    return app.test_client()

def test_app_and_database(client):
    assert client.get('/api/data/database-status').json['connected'] is True

def test_status_summary(client):
    assert client.get('/api/data/status').json['records']==76000
    assert client.get('/api/data/summary').json['stores']==5

def test_forecast_risk_optimization(client):
    assert client.get('/api/forecast/P0001/S001?horizon=7').status_code==200
    assert client.get('/api/inventory/stockout-risk?product_id=P0001&store_id=S001').status_code==200
    response=client.post('/api/optimization/run',json={'product_id':'P0010','store_id':'S002'})
    assert response.status_code==200 and response.json['optimizer']=='ortools'

def test_recommendation_approval_rejection_and_duplicate(client):
    first=client.post('/api/optimization/run',json={'product_id':'P0011','store_id':'S003'}).json
    assert first['status']=='PENDING_APPROVAL'
    assert any(r['id']==first['id'] for r in client.get('/api/optimization/recommendations').json)
    assert client.post('/api/agent/approve',json={'recommendation_id':first['id'],'approved_by':'pytest'}).json['status']=='APPROVED'
    assert client.post('/api/agent/approve',json={'recommendation_id':first['id'],'approved_by':'pytest'}).status_code==409
    second=client.post('/api/optimization/run',json={'product_id':'P0012','store_id':'S004'}).json
    assert client.post('/api/agent/reject',json={'recommendation_id':second['id'],'rejected_by':'pytest','reason':'test rejection'}).json['status']=='REJECTED'
    with create_engine(DATABASE_URL).connect() as conn:
        rows=conn.execute(text('select action,reason from approval_history where recommendation_id in (:a,:b)'),{'a':first['id'],'b':second['id']}).fetchall()
        assert len(rows)==2 and any(r[0]=='REJECTED' and r[1]=='test rejection' for r in rows)

def test_database_domain_counts(client):
    data=client.get('/api/data/summary').json
    assert data['records']==76000 and data['stores']==5 and data['products']==20

def test_metrics_endpoint(client):
    r=client.get('/api/forecast/metrics?product_id=P0001&store_id=S001')
    assert r.status_code==200 and 'MAE' in r.json['metrics']

def test_legacy_frontend_contract(client):
    assert client.get('/api/dataset/summary').json['totalProducts']==20
    assert len(client.get('/api/products').json)==20
    assert len(client.get('/api/stores').json)==5

def test_mcp_and_langgraph_agent(client):
    r=client.post('/api/agent/query',json={'query':'Which products need replenishment?','product_id':'P0001','store_id':'S001'})
    assert r.status_code==200 and r.json['agent']['workflow']=='LangGraph'
    assert 'forecast_demand' in r.json['agent']['tools_used']
    assert r.json['recommendations'][0]['risk_level'] in {'LOW','MEDIUM','HIGH','CRITICAL'}

def test_database_status_and_inventory(client):
    assert client.get('/api/data/database-status').json['connected'] is True
    assert client.get('/api/inventory/stockout-risk?product_id=P0001&store_id=S001').json['current_inventory'] > 0

def test_ortools_optimizer_marker(client):
    r=client.post('/api/optimization/run',json={'product_id':'P0013','store_id':'S005'})
    assert r.json['optimizer']=='ortools'

def test_postgres_sales_query(client):
    from backend.app import service
    assert len(service.history('P0001','S001')) > 0
    assert 'Demand' in service.history('P0001','S001').columns

def test_postgres_inventory_query(client):
    from backend.app import service
    inventory=service.inventory('P0001','S001')
    assert inventory['inventory'] > 0 and inventory['product_id']=='P0001'

def test_agent_stategraph_execution(client):
    from backend.app import service
    from backend.agent.graph import run_workflow
    with app.app_context():
        result=run_workflow(service,'P0001','S001','Which products need replenishment?')
    assert result['tool_calls'][:3]==['get_inventory','forecast_demand','calculate_stockout_risk']
    assert result['recommendation']['status']=='PENDING_APPROVAL'

def test_mcp_tool_invocation(client):
    from backend.app import service
    from backend.mcp.client import MCPClient
    result=MCPClient(service).call_tool('forecast_demand',{'product_id':'P0001','store_id':'S001','horizon':7})
    assert len(result['predictions'])==7 and result['total']>0

def test_mcp_tool_discovery(client):
    from backend.app import service
    from backend.mcp.server import build_mcp_server
    server=build_mcp_server(service)
    import asyncio
    tools=asyncio.run(server.list_tools())
    names={tool.name for tool in tools}
    assert {'get_inventory','forecast_demand','calculate_stockout_risk','optimize_order_quantity'} <= names


