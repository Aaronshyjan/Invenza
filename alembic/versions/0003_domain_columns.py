from alembic import op
import sqlalchemy as sa
revision='0003_domain_columns'; down_revision='0002_operational_tables'; branch_labels=None; depends_on=None
def upgrade():
 for col,typ in [('date',sa.DateTime()),('demand',sa.Float()),('sales_quantity',sa.Float()),('price',sa.Float()),('promotion',sa.Boolean()),('region',sa.String(64)),('updated_at',sa.DateTime())]:
  op.add_column('sales',sa.Column(col,typ))
 for col,typ in [('product_name',sa.String(255)),('category',sa.String(128)),('region',sa.String(64)),('updated_at',sa.DateTime())]: op.add_column('products',sa.Column(col,typ))
 for col,typ in [('store_name',sa.String(255)),('region',sa.String(64)),('updated_at',sa.DateTime())]: op.add_column('stores',sa.Column(col,typ))
 for col,typ in [('inventory_quantity',sa.Float()),('inventory_date',sa.DateTime()),('updated_at',sa.DateTime())]: op.add_column('inventory',sa.Column(col,typ))
 op.create_index('ix_sales_store_id','sales',['store_id']); op.create_index('ix_sales_product_id','sales',['product_id']); op.create_index('ix_sales_date','sales',['date']); op.create_index('ix_sales_store_product_date','sales',['store_id','product_id','date']); op.create_index('ix_inventory_store_product_date','inventory',['store_id','product_id','inventory_date'])
def downgrade(): pass