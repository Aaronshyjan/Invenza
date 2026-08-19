from alembic import op
import sqlalchemy as sa
revision='0005_forecast_updated_at'; down_revision='0004_forecast_explanations'; branch_labels=None; depends_on=None
def upgrade(): op.add_column('forecasts',sa.Column('updated_at',sa.DateTime()))
def downgrade(): pass