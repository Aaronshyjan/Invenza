from pathlib import Path
import pandas as pd
import numpy as np

REQUIRED = ['Date','Store ID','Product ID','Category','Region','Inventory Level','Units Sold','Units Ordered','Price','Discount','Weather Condition','Promotion','Competitor Pricing','Seasonality','Epidemic','Demand']

def load_and_validate(path: Path):
    df = pd.read_csv(path)
    missing = [c for c in REQUIRED if c not in df.columns]
    if missing: raise ValueError(f'Missing required columns: {missing}')
    df = df[REQUIRED].copy()
    df['Date'] = pd.to_datetime(df['Date'], errors='coerce')
    numeric = ['Inventory Level','Units Sold','Units Ordered','Price','Discount','Promotion','Competitor Pricing','Epidemic','Demand']
    for col in numeric: df[col] = pd.to_numeric(df[col], errors='coerce')
    df = df.dropna(subset=['Date','Store ID','Product ID','Demand']).drop_duplicates()
    for col in numeric: df[col] = df[col].fillna(0).clip(lower=0)
    df = df.sort_values(['Store ID','Product ID','Date']).reset_index(drop=True)
    return df

def engineer_features(df):
    result = df.copy()
    result['year'] = result.Date.dt.year; result['month'] = result.Date.dt.month
    result['week'] = result.Date.dt.isocalendar().week.astype(int); result['day'] = result.Date.dt.day
    result['day_of_week'] = result.Date.dt.dayofweek; result['quarter'] = result.Date.dt.quarter
    result['weekend'] = (result.day_of_week >= 5).astype(int)
    group = result.groupby(['Store ID','Product ID'], group_keys=False)
    for lag in [1,7,14,28]: result[f'lag_{lag}'] = group['Demand'].shift(lag)
    for window in [7,14,28]:
        result[f'rolling_mean_{window}'] = group['Demand'].transform(lambda s: s.shift(1).rolling(window, min_periods=1).mean())
    for window in [7,28]: result[f'rolling_std_{window}'] = group['Demand'].transform(lambda s: s.shift(1).rolling(window, min_periods=2).std())
    result['demand_change'] = group['Demand'].pct_change().replace([np.inf,-np.inf], 0)
    result['price_change'] = group['Price'].pct_change().replace([np.inf,-np.inf], 0)
    result['promotion_flag'] = result['Promotion'].astype(int)
    feature_cols = [c for c in result.columns if c.startswith(('lag_','rolling_')) or c in ['demand_change','price_change']]
    result[feature_cols] = result[feature_cols].replace([np.inf,-np.inf], np.nan).fillna(0)
    return result
