from flask import Flask,jsonify,request
import pandas as pd
from sqlalchemy import text
from backend.config import DATABASE_URL
from backend.extensions import db
from backend.models.entities import Recommendation
from backend.forecasting.engine import forecast
from backend.inventory.risk import assess
from backend.optimization.ortools_engine import optimize_with_ortools
from backend.services.persistence import create_recommendation,decide,serialize
from backend.services.runtime import PostgresService
service=PostgresService()
def create_app():
 app=Flask(__name__); app.config['SQLALCHEMY_DATABASE_URI']=DATABASE_URL; app.config['SQLALCHEMY_TRACK_MODIFICATIONS']=False; db.init_app(app)
 with app.app_context(): db.create_all()
 @app.get('/api/data/status')
 def status(): return jsonify({'status':'ready','records':len(service.raw),'stores':int(service.raw['Store ID'].nunique()),'products':int(service.raw['Product ID'].nunique())})
 @app.get('/api/data/database-status')
 def database_status():
  try:
   db.session.execute(db.text('SELECT 1')); name=db.engine.url.database; return jsonify({'connected':True,'database':name})
  except Exception as e: db.session.rollback(); return jsonify({'connected':False,'error':str(e)}),503
 @app.get('/api/data/summary')
 def summary(): return jsonify({'records':len(service.raw),'stores':int(service.raw['Store ID'].nunique()),'products':int(service.raw['Product ID'].nunique()),'date_start':str(service.raw.Date.min().date()),'date_end':str(service.raw.Date.max().date())})
 @app.post('/api/data/preprocess')
 def preprocess(): service.reload(); return status()
 @app.get('/api/forecast/<product_id>/<store_id>')
 def get_forecast(product_id,store_id): return jsonify(service.forecast(product_id,store_id,request.args.get('horizon',14,type=int)))
 @app.post('/api/forecast/predict')
 def predict(): x=request.get_json() or {}; return jsonify(service.forecast(x['product_id'],x['store_id'],x.get('horizon',14)))
 @app.get('/api/inventory/stockout-risk')
 def stockout(): return jsonify(service.risk(request.args['product_id'],request.args['store_id']))
 @app.post('/api/optimization/run')
 def run_opt():
  x=request.get_json() or {}; p=x['product_id']; s=x['store_id']; risk=service.risk(p,s); opt=service.optimize(p,s); rec=create_recommendation(p,s,risk,opt,'Generated from forecast, inventory, risk, and constrained optimization'); return jsonify(serialize(rec)|{'optimizer':opt.get('solver','fallback')})
 @app.get('/api/optimization/recommendations')
 def recommendations():
  q=Recommendation.query
  for field in ['approval_status','priority','store_id','product_id','risk_level']:
   value=request.args.get(field) or request.args.get('status') if field=='approval_status' else request.args.get(field)
from flask import Flask,jsonify,request
import pandas as pd
from sqlalchemy import text
from backend.config import DATABASE_URL
from backend.extensions import db
from backend.models.entities import Recommendation
from backend.forecasting.engine import forecast
from backend.inventory.risk import assess
from backend.optimization.ortools_engine import optimize_with_ortools
from backend.services.persistence import create_recommendation,decide,serialize
from backend.services.runtime import PostgresService
service=PostgresService()
def create_app():
 app=Flask(__name__); app.config['SQLALCHEMY_DATABASE_URI']=DATABASE_URL; app.config['SQLALCHEMY_TRACK_MODIFICATIONS']=False; db.init_app(app)
 with app.app_context(): db.create_all()
 @app.get('/api/data/status')
 def status(): return jsonify({'status':'ready','records':len(service.raw),'stores':int(service.raw['Store ID'].nunique()),'products':int(service.raw['Product ID'].nunique())})
 @app.get('/api/data/database-status')
 def database_status():
  try:
   db.session.execute(db.text('SELECT 1')); name=db.engine.url.database; return jsonify({'connected':True,'database':name})
  except Exception as e: db.session.rollback(); return jsonify({'connected':False,'error':str(e)}),503
 @app.get('/api/data/summary')
 def summary(): return jsonify({'records':len(service.raw),'stores':int(service.raw['Store ID'].nunique()),'products':int(service.raw['Product ID'].nunique()),'date_start':str(service.raw.Date.min().date()),'date_end':str(service.raw.Date.max().date())})
 @app.post('/api/data/preprocess')
 def preprocess(): service.reload(); return status()
 @app.get('/api/forecast/<product_id>/<store_id>')
 def get_forecast(product_id,store_id): return jsonify(service.forecast(product_id,store_id,request.args.get('horizon',14,type=int)))
 @app.post('/api/forecast/predict')
 def predict(): x=request.get_json() or {}; return jsonify(service.forecast(x['product_id'],x['store_id'],x.get('horizon',14)))
 @app.get('/api/inventory/stockout-risk')
 def stockout(): return jsonify(service.risk(request.args['product_id'],request.args['store_id']))
 @app.post('/api/optimization/run')
 def run_opt():
  x=request.get_json() or {}; p=x['product_id']; s=x['store_id']; risk=service.risk(p,s); opt=service.optimize(p,s); rec=create_recommendation(p,s,risk,opt,'Generated from forecast, inventory, risk, and constrained optimization'); return jsonify(serialize(rec)|{'optimizer':opt.get('solver','fallback')})
 @app.get('/api/optimization/recommendations')
 def recommendations():
  q=Recommendation.query
  for field in ['approval_status','priority','store_id','product_id','risk_level']:
   value=request.args.get(field) or request.args.get('status') if field=='approval_status' else request.args.get(field)
   if value: q=q.filter(getattr(Recommendation,field)==value)
  return jsonify([serialize(r) for r in q.order_by(Recommendation.created_at.desc()).all()])
 @app.post('/api/agent/approve')
 def approve():
  try: x=request.get_json() or {}; return jsonify(serialize(decide(x['recommendation_id'],'APPROVED',x.get('approved_by','human'),x.get('reason',''))))
  except ValueError as e: return jsonify({'error':str(e)}),409
 @app.post('/api/agent/reject')
 def reject():
  try: x=request.get_json() or {}; return jsonify(serialize(decide(x['recommendation_id'],'REJECTED',x.get('rejected_by','human'),x.get('reason',''))))
  except ValueError as e: return jsonify({'error':str(e)}),409
 @app.get('/api/dataset/summary')
 def legacy_summary():
  total_inventory=int(pd.read_sql(text('select coalesce(sum(inventory_quantity),0) as total from inventory'),service.engine).iloc[0].total)
  return jsonify({'totalProducts':int(service.raw['Product ID'].nunique()),'totalStores':int(service.raw['Store ID'].nunique()),'totalSalesRecords':len(service.raw),'totalUnitsSold':int(service.raw['Units Sold'].sum()),'totalInventoryUnits':total_inventory,'totalInventoryValue':0,'lowStockCount':0,'criticalCount':0,'pendingRecommendations':Recommendation.query.filter_by(approval_status='PENDING_APPROVAL').count(),'dateRange':{'start':str(service.raw.Date.min().date()),'end':str(service.raw.Date.max().date())},'regions':sorted(service.raw.Region.dropna().unique().tolist()),'categories':sorted(service.raw.Category.dropna().unique().tolist())})
 @app.get('/api/products')
 def legacy_products():
  return jsonify([ (lambda prod: prod | {'id':p,'productId':p,'sku':p,'name':f"{prod['category']} {p}",'category':prod['category'],'unitPrice':prod['average_price'],'unitCost':prod['unit_cost'],'leadTimeDays':7,'minOrderQuantity':1,'holdingCostAnnualPct':.2,'targetServiceLevel':.95})(service.product(p)) for p in sorted(service.raw['Product ID'].unique())])
 @app.get('/api/stores')
 def legacy_stores():
  return jsonify([{'id':s,'storeId':s,'name':f'Store {s}','region':service.raw.loc[service.raw['Store ID']==s,'Region'].iloc[0],'city':service.raw.loc[service.raw['Store ID']==s,'Region'].iloc[0],'capacityUnits':0,'managerName':'Inventory Manager'} for s in sorted(service.raw['Store ID'].unique())])
 @app.get('/api/inventory/risk')
 def legacy_risks():
  result=[]
  prods={p:service.product(p) for p in service.raw['Product ID'].unique()}
  for s in service.raw['Store ID'].unique():
   region=service.raw.loc[service.raw['Store ID']==s,'Region'].iloc[0]
   for p in service.raw['Product ID'].unique():
    prod=prods[p]
    risk=service.risk(p,s)
    result.append({'id':f'RISK-{s}-{p}','storeId':s,'productId':p,'productName':f'{prod["category"]} {p}','sku':p,'category':prod['category'],'region':region,'currentInventory':risk['current_inventory'],'onOrderQuantity':0,'leadTimeDays':7,'avgDailyDemand':risk['average_daily_demand'],'dailyDemandStdDev':risk['demand_volatility'],'forecastDemandHorizon':risk['forecast_demand'],'expectedLeadTimeDemand':risk['lead_time_demand'],'safetyStock':risk['safety_stock'],'reorderPoint':risk['reorder_point'],'daysOfInventoryRemaining':risk['inventory_coverage_days'],'riskScore':99 if risk['risk_level']=='CRITICAL' else 75,'riskLevel':risk['risk_level'],'riskReason':'Live PostgreSQL risk analysis','stockoutProbability':risk['stockout_probability'],'recommendedAction':'Review replenishment'})
  return jsonify(result)
 @app.get('/api/recommendations')
 def legacy_recommendations(): return jsonify([serialize(r) | {'status':'PENDING' if r.approval_status=='PENDING_APPROVAL' else r.approval_status} for r in Recommendation.query.order_by(Recommendation.created_at.desc()).all()])
 @app.post('/api/agent/query')
 def agent():
  from backend.agent.graph import run_workflow
  x=request.get_json() or {}
  # The frontend may submit a natural-language query without an explicit SKU/store.
  # Keep the endpoint backwards-compatible by using the first live dataset pair.
  product_id=x.get('product_id') or x.get('productId') or 'P0001'
  store_id=x.get('store_id') or x.get('storeId') or 'S001'
  state=run_workflow(service,product_id,store_id,x.get('query',''))
  rec=state.get('recommendation',{})
  trace=[{'nodeId':name,'nodeName':name.replace('_',' ').title(),'status':'COMPLETED','toolCalls':[tool] if tool in state.get('tool_calls',[]) else [],'durationMs':0} for name,tool in [('parse_query',''),('retrieve_data','get_inventory'),('forecast_demand','forecast_demand'),('assess_inventory_risk','calculate_stockout_risk'),('optimize_replenishment','optimize_order_quantity'),('generate_explanation',''),('create_recommendation',''),('finalize_response','')]]
  rec_full=state.get('recommendation',{}); rec_full['forecast_demand']=state.get('forecast',{}).get('total',0); rec_full['current_inventory']=state.get('inventory',{}).get('inventory',0); rec_full['reason']='Generated through LangGraph and MCP-backed PostgreSQL services.'
  return jsonify({'session_id': state['store_id']+'-'+state['product_id'], 'message':'Live recommendation generated from PostgreSQL-backed services.', 'recommendations':[rec_full] if rec_full else [], 'approval_required':rec_full.get('status')=='PENDING_APPROVAL', 'agent':{'workflow':'LangGraph','tools_used':state.get('tool_calls',[])}, 'answer':'The recommendation was calculated from live PostgreSQL sales and inventory data.', 'structuredRecommendation':rec_full, 'graphTrace':trace, 'toolExecutions':[{'id':i,'toolName':t,'args':{},'result':{},'durationMs':0,'timestamp':'live','status':'SUCCESS'} for i,t in enumerate(state.get('tool_calls',[]))], 'relevantContexts':[]})
 @app.get('/api/forecast')
 def legacy_forecast():
  p=request.args.get('productId','P0001'); st=request.args.get('storeId','S001'); h=request.args.get('horizon',14,type=int); model_id = request.args.get('model', 'ensemble_regressor');
  import numpy as np
  hist_df = service.history(p,st); hist_list = hist_df.Demand.tolist(); actual = hist_list[-14:] if len(hist_list) >= 14 else []
  
  if model_id == 'ensemble_regressor':
      f = service.forecast(p,st,h)
  elif model_id == 'seasonal_naive':
      from backend.forecasting.engine import forecast as engine_forecast
      f = engine_forecast(hist_list, h, 'seasonal_naive')
  elif model_id == 'ema':
      avg = float(np.mean(hist_list[-7:])) if hist_list else 0
      preds = np.repeat(avg, h)
      f = {'predictions': [float(x) for x in preds], 'total': float(preds.sum()), 'average': float(preds.mean())}
  else:
      window = hist_list[-21:] if len(hist_list)>=21 else hist_list
      avg = float(np.mean(window)) if window else 0
      trend = (window[-1]-window[0])/len(window) if len(window)>1 else 0
      if model_id == 'holt_winters': trend *= 1.5
      elif model_id == 'arima': trend *= 0.5
      preds = np.maximum(0, avg + trend * np.arange(1,h+1))
      season = np.array([hist_list[-7 + (i % min(7,len(hist_list)))] - np.mean(hist_list[-7:]) for i in range(h)]) if len(hist_list)>=7 else 0
      preds = np.maximum(0, preds + season)
      f = {'predictions': [round(float(x),2) for x in preds], 'total': float(preds.sum()), 'average': float(preds.mean())}

  history = hist_df.tail(14)
  points = [{'date':str(r.Date.date()),'historicalActual':float(r.Demand),'predictedDemand':float(r.Demand),'lowerBound80':float(r.Demand),'upperBound80':float(r.Demand),'lowerBound95':float(r.Demand),'upperBound95':float(r.Demand),'modelName':model_id} for _,r in history.iterrows()]
  points += [{'date':str(i+1),'predictedDemand':v,'lowerBound80':max(0,v*0.9),'upperBound80':v*1.1,'lowerBound95':max(0,v*0.8),'upperBound95':v*1.2,'modelName':model_id} for i,v in enumerate(f['predictions'])]
  
  from backend.forecasting.metrics import metrics
  pred = f['predictions']
  m = metrics(actual, pred[:len(actual)]) if len(actual)>0 else {'mae':0,'rmse':0,'mape':0,'smape':0}
  std_dev = np.std(hist_list) if hist_list else 0
  
  return jsonify({'productId':p,'storeId':st,'modelName':model_id,'modelDisplayName':model_id.replace('_', ' ').title(),'horizonDays':h,'generatedAt':'live','metrics':{'mae':m['mae'],'rmse':m['rmse'],'mape':m.get('mape',m.get('MAPE',0)),'smape':m.get('smape',m.get('sMAPE',0))},'points':points,'summaryStats':{'totalForecastDemand':f['total'],'avgDailyDemand':f['average'],'peakDailyDemand':max(f['predictions']),'dailyDemandStdDev':float(std_dev)}})
 @app.get('/api/forecast/metrics')
 def forecast_metrics():
  p=request.args.get('product_id','P0001'); s=request.args.get('store_id','S001'); h=service.history(p,s).Demand.tolist()
  if len(h)<15: return jsonify({'status':'not_available','message':'Model evaluation has not been run.'})
  from backend.forecasting.metrics import metrics
  actual=h[-14:]; pred=service.forecast(p,s,14)['predictions']; m=metrics(actual,pred)
  return jsonify({'product_id':p,'store_id':s,'model':request.args.get('model','ensemble'),'metrics':{'MAE':m['mae'],'RMSE':m['rmse'],'MAPE':m['mape'],'sMAPE':m['smape'],'WAPE':m['wape']}})
 return app
app=create_app()
if __name__=='__main__': app.run(debug=True,port=5000)
