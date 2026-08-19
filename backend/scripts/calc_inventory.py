import pandas as pd
from sqlalchemy import create_engine, text
from backend.config import DATABASE_URL

engine = create_engine(DATABASE_URL)
with engine.connect() as conn:
    df = pd.read_sql(text("""
        SELECT i.inventory_quantity, p.price
        FROM inventory i
        JOIN products p ON i.product_id = p.product_id
    """), conn)
    
    # Unit cost is 55% of price based on runtime.py
    df['unit_cost'] = df['price'] * 0.55
    total_value = (df['inventory_quantity'] * df['unit_cost']).sum()
    total_units = df['inventory_quantity'].sum()
    print(f"Total Value: {total_value}")
    print(f"Total Units: {total_units}")
