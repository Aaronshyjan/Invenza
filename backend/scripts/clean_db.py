from backend.app import create_app
from backend.extensions import db
from backend.models.entities import Recommendation

def clean_duplicates():
    app = create_app()
    with app.app_context():
        # Get all pending recommendations ordered by created_at desc
        all_pending = Recommendation.query.filter_by(approval_status='PENDING_APPROVAL').order_by(Recommendation.created_at.desc()).all()
        seen = set()
        for r in all_pending:
            key = (r.product_id, r.store_id)
            if key in seen:
                db.session.delete(r)
            else:
                seen.add(key)
        db.session.commit()
        print(f"Cleaned up duplicates. {len(seen)} unique pending recommendations remain.")

if __name__ == '__main__':
    clean_duplicates()
