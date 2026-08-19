from pathlib import Path
import json
import joblib
import numpy as np
import pandas as pd
from lightgbm import LGBMRegressor
from sqlalchemy import create_engine, text
from backend.config import DATABASE_URL
from backend.preprocessing.pipeline import engineer_features
from backend.forecasting.metrics import metrics

MODEL_DIR=Path(__file__).resolve().parents[2]/'models'
MODEL_PATH=MODEL_DIR/'demand_lightgbm.joblib'
METRICS_PATH=MODEL_DIR/'demand_lightgbm_metrics.json'

def load_sales():
    engine=create_engine(DATABASE_URL)
    df=pd.read_sql(text('select date as "Date", store_id as "Store ID", product_id as "Product ID", region as "Region", demand as "Demand", sales_quantity as "Units Sold", price as "Price", promotion as "Promotion" from sales order by date'),engine)
    cats=pd.read_sql(text('select product_id,category from products'),engine)
    df['Category']=df['Product ID'].map(dict(cats.values))
    return engineer_features(df)

def train():
    df=load_sales()
    stores=sorted(df['Store ID'].dropna().unique().tolist()); products=sorted(df['Product ID'].dropna().unique().tolist()); categories=sorted(df['Category'].dropna().unique().tolist())
    df['store_code']=df['Store ID'].map({v:i for i,v in enumerate(stores)})
    df['product_code']=df['Product ID'].map({v:i for i,v in enumerate(products)})
    df['category_code']=df['Category'].map({v:i for i,v in enumerate(categories)})
    features=['store_code','product_code','category_code','year','month','week','day','day_of_week','quarter','weekend','Price','Promotion','lag_1','lag_7','lag_14','lag_28','rolling_mean_7','rolling_mean_14','rolling_mean_28','rolling_std_7','rolling_std_28','demand_change','price_change']
    df=df.replace([np.inf,-np.inf],np.nan).dropna(subset=features+['Demand'])
    cutoff=df['Date'].quantile(.8)
    train_df=df[df['Date']<cutoff]; test_df=df[df['Date']>=cutoff]
    model=LGBMRegressor(n_estimators=300,learning_rate=.05,num_leaves=31,subsample=.9,colsample_bytree=.9,random_state=42,verbosity=-1)
    model.fit(train_df[features],train_df['Demand'])
    pred=np.maximum(0,model.predict(test_df[features]))
    result={'model':'LightGBM','features':features,'train_rows':len(train_df),'test_rows':len(test_df),'cutoff':str(cutoff.date()),'metrics':metrics(test_df['Demand'].to_numpy(),pred)}
    MODEL_DIR.mkdir(exist_ok=True); joblib.dump({'model':model,'features':features,'stores':stores,'products':products,'categories':categories},MODEL_PATH); METRICS_PATH.write_text(json.dumps(result,indent=2))
    print(json.dumps(result,indent=2)); return result
if __name__=='__main__': train()

