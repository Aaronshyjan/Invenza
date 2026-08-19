from alembic import op
import sqlalchemy as sa
revision='0004_forecast_explanations'; down_revision='0003_domain_columns'; branch_labels=None; depends_on=None
def upgrade():
 for col,typ in [('forecast_date',sa.DateTime()),('horizon_day',sa.Integer()),('predicted_demand',sa.Float()),('model',sa.String(64)),('lower_bound',sa.Float()),('upper_bound',sa.Float())]: op.add_column('forecasts',sa.Column(col,typ))
 op.add_column('forecasts',sa.Column('explanation',sa.Text()))
 op.create_index('ix_forecasts_product_store_date','forecasts',['product_id','store_id','forecast_date'])
def downgrade(): pass