from alembic import op
import sqlalchemy as sa
revision='0002_operational_tables'; down_revision='0001_initial'; branch_labels=None; depends_on=None
TABLES=['products','stores','sales','inventory','forecasts','forecast_models','model_metrics','inventory_metrics','stockout_risks','optimization_runs','agent_sessions','agent_tool_calls']
def upgrade():
    for name in TABLES:
        op.create_table(name, sa.Column('id', sa.Integer, primary_key=True), sa.Column('product_id', sa.String(64)), sa.Column('store_id', sa.String(64)), sa.Column('created_at', sa.DateTime))
def downgrade():
    for name in reversed(TABLES): op.drop_table(name)