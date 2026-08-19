from sqlalchemy import create_engine,text
import pandas as pd, numpy as np, joblib
from datetime import timedelta,datetime
from pathlib import Path
from backend.config import DATABASE_URL
from backend.preprocessing.pipeline import engineer_features
from backend.inventory.risk import assess
from backend.optimization.ortools_engine import optimize_with_ortools
class PostgresService:
 def __init__(self):
  self.engine=create_engine(DATABASE_URL); self.model_bundle=joblib.load(Path(__file__).resolve().parents[2]/'models/demand_lightgbm.joblib'); self._forecast_cache={}; self._shap_explainer=None; self.reload()
 def reload(self):
  self.raw=pd.read_sql(text('select date as "Date", store_id as "Store ID", product_id as "Product ID", region as "Region", demand as "Demand", sales_quantity as "Units Sold", price as "Price", promotion as "Promotion" from sales order by date'),self.engine)
  cats=pd.read_sql(text('select product_id,category from products'),self.engine); self.raw['Category']=self.raw['Product ID'].map(dict(cats.values)); self.data=engineer_features(self.raw)
 def history(self,p,s): return self.raw[(self.raw['Product ID']==p)&(self.raw['Store ID']==s)].sort_values('Date')
 def product(self,p):
  d=pd.read_sql(text('select product_id,product_name,category,region from products where product_id=:p'),self.engine,params={'p':p}); row=d.iloc[0]; prices=self.raw[self.raw['Product ID']==p].Price; return {'product_id':p,'category':row.category,'average_price':float(prices.mean()),'unit_cost':float(prices.mean()*.55),'moq':1}
 def inventory(self,p,s):
  row=pd.read_sql(text('select inventory_quantity from inventory where product_id=:p and store_id=:s order by inventory_date desc limit 1'),self.engine,params={'p':p,'s':s}).iloc[0]; return {'product_id':p,'store_id':s,'inventory':int(row.inventory_quantity),'on_order':0}
 def _model_rows(self,p,s,h):
  history=self.history(p,s); last=history.iloc[-1]; values=history.Demand.astype(float).tolist(); rows=[]
  for step in range(1,h+1):
   date=pd.Timestamp(last.Date)+timedelta(days=step); prev=values[-1]; lag7=values[-7] if len(values)>=7 else prev; lag14=values[-14] if len(values)>=14 else prev; lag28=values[-28] if len(values)>=28 else prev
   row={'store_code':self.model_bundle['stores'].index(s),'product_code':self.model_bundle['products'].index(p),'category_code':self.model_bundle['categories'].index(last.Category),'year':date.year,'month':date.month,'week':int(date.isocalendar().week),'day':date.day,'day_of_week':date.dayofweek,'quarter':date.quarter,'weekend':int(date.dayofweek>=5),'Price':float(last.Price),'Promotion':0,'lag_1':prev,'lag_7':lag7,'lag_14':lag14,'lag_28':lag28,'rolling_mean_7':float(np.mean(values[-7:])), 'rolling_mean_14':float(np.mean(values[-14:])), 'rolling_mean_28':float(np.mean(values[-28:])), 'rolling_std_7':float(np.std(values[-7:])), 'rolling_std_28':float(np.std(values[-28:])), 'demand_change':0.0,'price_change':0.0}
   rows.append((date,row)); values.append(float(self.model_bundle['model'].predict(pd.DataFrame([row])[self.model_bundle['features']])[0]))
  return rows
 def forecast(self,p,s,h=14):
  h=int(h); cache_key=(p,s,h)
  if cache_key in self._forecast_cache: return self._forecast_cache[cache_key]
  rows=self._model_rows(p,s,h); values=np.round(np.maximum(0,[self.model_bundle['model'].predict(pd.DataFrame([r[1]])[self.model_bundle['features']])[0] for r in rows]),2)
  explanation='LightGBM forecast using leakage-safe calendar, lag, rolling, price, and promotion features.'
  try:
   if self._shap_explainer is None:
    import shap
    self._shap_explainer=shap.TreeExplainer(self.model_bundle['model'])
   sample=pd.DataFrame([rows[0][1]])[self.model_bundle['features']]; impacts=self._shap_explainer(sample).values[0]; top=np.argsort(np.abs(impacts))[-3:][::-1]; explanation += ' Top drivers: ' + ', '.join(self.model_bundle['features'][i] for i in top) + '.'
  except Exception: pass
  now=datetime.utcnow()
  with self.engine.begin() as c:
   for i,((date,_),value) in enumerate(zip(rows,values),1): c.execute(text('insert into forecasts (product_id,store_id,forecast_date,horizon_day,predicted_demand,model,created_at,updated_at,explanation) values (:p,:s,:d,:h,:v,:m,:now,:now,:e)'),{'p':p,'s':s,'d':date.to_pydatetime(),'h':i,'v':float(value),'m':'LightGBM','now':now,'e':explanation})
  result={'model':'LightGBM','horizon':h,'predictions':values.tolist(),'total':round(float(values.sum()),2),'average':round(float(values.mean()),2),'explanation':explanation}
  self._forecast_cache[cache_key]=result
  return result
 def risk(self,p,s):
  inv=self.inventory(p,s); f=self.forecast(p,s,14); return assess(inv['inventory'],self.history(p,s).Demand.tolist(),forecast_demand=f['total'])
 def optimize(self,p,s):
  r=self.risk(p,s); product=self.product(p); return optimize_with_ortools(r,product['unit_cost'],product['moq'])
