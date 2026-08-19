from backend.app import create_app
from backend.extensions import db
from backend.models.entities import Recommendation

def full_clean_duplicates():
    app = create_app()
    with app.app_context():
        # Get all recommendations ordered by created_at desc (newest first)
        all_recs = Recommendation.query.order_by(Recommendation.created_at.desc()).all()
        seen = set()
        deleted_count = 0
        
        for r in all_recs:
            key = (r.product_id, r.store_id)
            if key in seen:
                # Delete foreign key constraints first
                from backend.models.entities import ApprovalHistory
                ApprovalHistory.query.filter_by(recommendation_id=r.id).delete()
                db.session.delete(r)
                deleted_count += 1
            else:
                seen.add(key)
                
        db.session.commit()
        print(f"Successfully completely wiped out {deleted_count} duplicates! {len(seen)} unique recommendations remain.")

if __name__ == '__main__':
    full_clean_duplicates()
