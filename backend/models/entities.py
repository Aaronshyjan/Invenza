from datetime import datetime
from backend.extensions import db
class Recommendation(db.Model):
    __tablename__='recommendations'; id=db.Column(db.Integer,primary_key=True)
    product_id=db.Column(db.String(64),nullable=False); store_id=db.Column(db.String(64),nullable=False)
    risk_level=db.Column(db.String(16),nullable=False); priority=db.Column(db.String(16),nullable=False,default='MEDIUM')
    current_inventory=db.Column(db.Float,nullable=False); forecast_demand=db.Column(db.Float,nullable=False); safety_stock=db.Column(db.Float,nullable=False); reorder_point=db.Column(db.Float,nullable=False); recommended_quantity=db.Column(db.Integer,nullable=False); estimated_cost=db.Column(db.Float,nullable=False); reason=db.Column(db.Text,nullable=False)
    approval_status=db.Column(db.String(24),default='PENDING_APPROVAL',nullable=False); created_at=db.Column(db.DateTime,default=datetime.utcnow,nullable=False); updated_at=db.Column(db.DateTime,default=datetime.utcnow,onupdate=datetime.utcnow,nullable=False)
class ApprovalHistory(db.Model):
    __tablename__='approval_history'; id=db.Column(db.Integer,primary_key=True); recommendation_id=db.Column(db.Integer,db.ForeignKey('recommendations.id'),nullable=False)
    action=db.Column(db.String(24),nullable=False); user=db.Column(db.String(128),nullable=False); reason=db.Column(db.Text,default=''); previous_status=db.Column(db.String(24),nullable=False); new_status=db.Column(db.String(24),nullable=False); timestamp=db.Column(db.DateTime,default=datetime.utcnow,nullable=False)
