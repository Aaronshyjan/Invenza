from backend.app import create_app
from backend.extensions import db
from backend.models.entities import Recommendation

def reset_status():
    app = create_app()
    with app.app_context():
        # Update all approved and rejected recommendations to pending
        updated = Recommendation.query.filter(Recommendation.approval_status.in_(['APPROVED', 'REJECTED'])).update({'approval_status': 'PENDING_APPROVAL'}, synchronize_session=False)
        db.session.commit()
        print(f"Successfully reset {updated} recommendations back to PENDING.")

if __name__ == '__main__':
    reset_status()
