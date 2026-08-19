import React, { useState } from 'react';
import { 
  CheckCircle, 
  XCircle, 
  Clock, 
  ShieldCheck, 
  UserCheck, 
  FileText, 
  DollarSign, 
  Package, 
  AlertTriangle,
  Send,
  Edit3,
  X,
  History,
  Sparkles
} from 'lucide-react';
import { ApprovalRecord, Recommendation } from '../types';
import { formatINR } from '../utils/currency';

interface RecommendationsQueueProps {
  recommendations: Recommendation[];
  approvals: ApprovalRecord[];
  onRefresh: () => void;
  onNavigateTab: (tab: string, context?: { storeId?: string; productId?: string }) => void;
  highlightedId?: string;
}

export const RecommendationsQueue: React.FC<RecommendationsQueueProps> = ({
  recommendations,
  approvals,
  onRefresh,
  onNavigateTab,
  highlightedId
}) => {
  const [selectedStatusTab, setSelectedStatusTab] = useState<'PENDING' | 'APPROVED' | 'REJECTED'>('PENDING');
  const [activeApprovalModal, setActiveApprovalModal] = useState<Recommendation | null>(null);
  const [activeRejectModal, setActiveRejectModal] = useState<Recommendation | null>(null);
  const [managerName, setManagerName] = useState('Inventory Manager');
  const [managerComment, setManagerComment] = useState('Approved based on safety stock threshold and lead time demand.');
  const [modifiedQuantity, setModifiedQuantity] = useState<number>(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showAuditHistory, setShowAuditHistory] = useState(false);

  React.useEffect(() => {
    if (highlightedId) {
      const el = document.getElementById(`rec-${highlightedId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }, [highlightedId]);

  const pendingRecs = recommendations.filter(r => r.status === 'PENDING');
  const approvedRecs = recommendations.filter(r => r.status === 'APPROVED');
  const rejectedRecs = recommendations.filter(r => r.status === 'REJECTED');

  const displayedRecs = selectedStatusTab === 'PENDING' 
    ? pendingRecs 
    : selectedStatusTab === 'APPROVED' 
    ? approvedRecs 
    : rejectedRecs;

  const handleOpenApproveModal = (rec: Recommendation) => {
    setActiveApprovalModal(rec);
    setModifiedQuantity(rec.recommendedQuantity);
    setManagerComment(`Approved order of ${rec.recommendedQuantity} units to recover safety stock (${rec.safetyStock} units).`);
  };

  const handleConfirmApproval = async () => {
    if (!activeApprovalModal) return;
    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/agent/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recommendation_id: activeApprovalModal.id,
          approved_by: managerName,
          reason: managerComment,
          modifiedQuantity: modifiedQuantity
        })
      });
      if (!res.ok) throw new Error('Failed to approve recommendation');
      setActiveApprovalModal(null);
      onRefresh();
    } catch (err: any) {
      alert(err.message || 'Error approving order');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmRejection = async () => {
    if (!activeRejectModal) return;
    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/agent/reject`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recommendation_id: activeRejectModal.id,
          rejected_by: managerName,
          reason: managerComment || 'Rejected by supervisor due to holding constraints.'
        })
      });
      if (!res.ok) throw new Error('Failed to reject recommendation');
      setActiveRejectModal(null);
      onRefresh();
    } catch (err: any) {
      alert(err.message || 'Error rejecting order');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div id="recommendations-queue" className="space-y-4">
      {/* Header & Controls */}
      <div className="bg-white border border-slate-200 rounded-lg p-3.5 shadow-2xs">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-teal-600" />
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
                Replenishment Authorization Queue
              </h3>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Human-in-the-Loop Gate: Recommended replenishment orders require manager sign-off before dispatch.
            </p>
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            {/* Status Tabs */}
            <div className="flex bg-slate-100 p-0.5 rounded border border-slate-200 text-xs font-bold">
              <button
                id="tab-pending-recs-btn"
                onClick={() => setSelectedStatusTab('PENDING')}
                className={`px-2.5 py-1 rounded transition cursor-pointer flex items-center gap-1 ${
                  selectedStatusTab === 'PENDING'
                    ? 'bg-teal-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Clock className="w-3 h-3" />
                <span>Pending ({pendingRecs.length})</span>
              </button>

              <button
                id="tab-approved-recs-btn"
                onClick={() => setSelectedStatusTab('APPROVED')}
                className={`px-2.5 py-1 rounded transition cursor-pointer flex items-center gap-1 ${
                  selectedStatusTab === 'APPROVED'
                    ? 'bg-teal-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <CheckCircle className="w-3 h-3" />
                <span>Approved ({approvedRecs.length})</span>
              </button>

              <button
                id="tab-rejected-recs-btn"
                onClick={() => setSelectedStatusTab('REJECTED')}
                className={`px-2.5 py-1 rounded transition cursor-pointer flex items-center gap-1 ${
                  selectedStatusTab === 'REJECTED'
                    ? 'bg-teal-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <XCircle className="w-3 h-3" />
                <span>Rejected ({rejectedRecs.length})</span>
              </button>
            </div>

            <button
              id="view-audit-trail-btn"
              onClick={() => setShowAuditHistory(!showAuditHistory)}
              className="px-2.5 py-1 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 rounded text-xs font-semibold transition flex items-center gap-1 cursor-pointer shadow-2xs shrink-0"
            >
              <History className="w-3.5 h-3.5" />
              <span>Audit Trail</span>
            </button>
          </div>
        </div>
      </div>

      {/* Audit History Drawer if Open */}
      {showAuditHistory && (
        <div className="bg-slate-900 text-white rounded-lg p-3.5 border border-slate-800 shadow-sm space-y-2.5">
          <div className="flex items-center justify-between">
            <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <History className="w-3.5 h-3.5 text-teal-400" />
              <span>Supervisor Authorization Audit Trail</span>
            </h4>
            <button onClick={() => setShowAuditHistory(false)} className="text-slate-400 hover:text-white text-xs cursor-pointer">
              Close
            </button>
          </div>
          {approvals.length === 0 ? (
            <p className="text-xs text-slate-400">No decisions recorded yet in this session.</p>
          ) : (
            <div className="space-y-1.5 max-h-48 overflow-y-auto">
              {approvals.map(a => (
                <div key={a.id} className="bg-slate-800/80 p-2.5 rounded border border-slate-700 text-xs flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className={`px-1.5 py-0.2 rounded text-[9px] font-bold ${a.decision === 'APPROVED' ? 'bg-teal-900 text-teal-300' : 'bg-rose-900 text-rose-300'}`}>
                        {a.decision}
                      </span>
                      <span className="font-semibold text-slate-200">Ref: {a.recommendationId}</span>
                    </div>
                    <p className="text-slate-400 mt-0.5 text-[11px]">"{a.managerComment}" &bull; Signed by: <span className="text-slate-200 font-medium">{a.approvedBy}</span></p>
                  </div>
                  <div className="text-right text-[10px] text-slate-400 font-mono">
                    <div>{new Date(a.timestamp).toLocaleTimeString()}</div>
                    {a.decision === 'APPROVED' && <div className="text-teal-400 font-bold">+{a.approvedQuantity} units</div>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* High Density Table & Cards */}
      {displayedRecs.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg p-10 text-center text-slate-500">
          <CheckCircle className="w-8 h-8 text-teal-600 mx-auto mb-2" />
          <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Queue is Clear</h4>
          <p className="text-xs text-slate-500 mt-0.5">No replenishment orders in {selectedStatusTab.toLowerCase()} status.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {displayedRecs.map((rec) => {
            const isHighlighted = rec.id.toString() === highlightedId;
            return (
            <div 
              id={`rec-${rec.id}`}
              key={rec.id} 
              className={`bg-white border rounded-lg p-4 flex flex-col justify-between transition-all duration-500 ${
                isHighlighted ? 'ring-4 ring-teal-400 shadow-2xl scale-[1.02] border-teal-500 z-10' : 
                rec.riskLevel === 'CRITICAL' ? 'border-rose-200 hover:border-rose-300 shadow-2xs' : 'border-slate-200 hover:border-slate-300 shadow-2xs'
              }`}
            >
              <div>
                {/* Header */}
                <div className="flex items-start justify-between gap-2 mb-2.5">
                  <div>
                    <span className="text-[10px] font-mono text-slate-400">{rec.id}</span>
                    <h4 className="text-xs font-bold text-slate-900">{rec.productName}</h4>
                    <p className="text-[11px] text-slate-500">{rec.storeName} ({rec.storeId}) &bull; SKU: {rec.sku}</p>
                  </div>
                  <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                    rec.riskLevel === 'CRITICAL' ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-700'
                  }`}>
                    {rec.riskLevel}
                  </span>
                </div>

                {/* Key Metrics Grid */}
                <div className="grid grid-cols-3 gap-2 bg-slate-50 p-2 rounded border border-slate-100 text-xs mb-2.5">
                  <div>
                    <div className="text-[9px] text-slate-400 font-bold uppercase">Current Stock</div>
                    <div className="font-bold text-slate-900">{rec.currentInventory} units</div>
                  </div>
                  <div>
                    <div className="text-[9px] text-slate-400 font-bold uppercase">Reorder Point</div>
                    <div className="font-bold text-slate-900">{rec.reorderPoint} units</div>
                  </div>
                  <div>
                    <div className="text-[9px] text-slate-400 font-bold uppercase">Safety Buffer</div>
                    <div className="font-bold text-teal-700">{rec.safetyStock} units</div>
                  </div>
                </div>

                {/* Recommendation Box */}
                <div className="bg-teal-50/60 border border-teal-100 rounded p-2.5 text-xs text-teal-950 mb-2.5 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-teal-900">Recommended Order:</span>
                    <span className="text-sm font-extrabold text-teal-800">
                      {rec.recommendedQuantity} units
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-teal-900">
                    <span>Estimated Cost:</span>
                    <span className="font-semibold">{formatINR(rec.totalEstimatedCost)} ({formatINR(rec.unitCost)}/unit)</span>
                  </div>
                  <p className="text-[10px] text-teal-900/80 pt-1 border-t border-teal-100 leading-relaxed">
                    {rec.reason}
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                {rec.status === 'PENDING' ? (
                  <>
                    <button
                      id={`reject-rec-${rec.id}-btn`}
                      onClick={() => { setActiveRejectModal(rec); setManagerComment('Rejected due to budget constraints.'); }}
                      className="px-2.5 py-1 bg-slate-100 hover:bg-rose-50 hover:text-rose-700 text-slate-600 rounded text-xs font-bold transition cursor-pointer border border-slate-200"
                    >
                      Reject
                    </button>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => onNavigateTab('agent', { 
                          storeId: rec.storeId, 
                          productId: rec.productId,
                          autoRunQuery: `Analyze inventory risk and generate a replenishment recommendation for ${rec.productId} at store ${rec.storeId}.`
                        })}
                        className="p-1 text-slate-400 hover:text-teal-600 rounded hover:bg-teal-50 transition cursor-pointer"
                        title="Analyze with AI Agent"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                      </button>
                      <button
                        id={`approve-rec-${rec.id}-btn`}
                        onClick={() => handleOpenApproveModal(rec)}
                        className="px-3 py-1 bg-teal-600 hover:bg-teal-700 text-white rounded text-xs font-bold transition shadow-2xs flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCircle className="w-3 h-3" />
                        <span>Approve</span>
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="w-full flex items-center justify-between text-xs text-slate-500">
                    <span>Decision: <strong className={rec.status === 'APPROVED' ? 'text-teal-700' : 'text-rose-700'}>{rec.status}</strong></span>
                    <span>Signed by: <strong className="text-slate-800">{rec.approvedBy}</strong></span>
                  </div>
                )}
              </div>
            </div>
          )})}
        </div>
      )}

      {/* Approval Confirmation Modal */}
      {activeApprovalModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-5 shadow-xl border border-slate-200 space-y-3 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-start justify-between border-b border-slate-100 pb-2">
              <div>
                <span className="text-[10px] font-bold text-teal-600 uppercase tracking-wider flex items-center gap-1">
                  <UserCheck className="w-3 h-3" />
                  Supervisor Authorization Sign-Off
                </span>
                <h3 className="text-sm font-bold text-slate-900 mt-0.5">
                  Approve Order: {activeApprovalModal.productName}
                </h3>
                <p className="text-[11px] text-slate-500">{activeApprovalModal.storeName} &bull; SKU: {activeApprovalModal.sku}</p>
              </div>
              <button 
                onClick={() => setActiveApprovalModal(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1 text-[11px]">
                  Replenishment Quantity (Units)
                </label>
                <input
                  id="approve-quantity-input"
                  type="number"
                  value={modifiedQuantity}
                  onChange={(e) => setModifiedQuantity(parseInt(e.target.value) || 0)}
                  className="w-full bg-slate-50 border border-slate-300 rounded px-2.5 py-1.5 text-xs font-bold text-slate-900 focus:ring-1 focus:ring-teal-500 focus:outline-hidden"
                />
                <p className="text-[10px] text-slate-500 mt-0.5">
                  Total Order Value: <strong>{formatINR(modifiedQuantity * activeApprovalModal.unitCost)}</strong>
                </p>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1 text-[11px]">
                  Supervisor Signature / Name
                </label>
                <input
                  id="approve-manager-name-input"
                  type="text"
                  value={managerName}
                  onChange={(e) => setManagerName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded px-2.5 py-1.5 text-xs text-slate-900 focus:ring-1 focus:ring-teal-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1 text-[11px]">
                  Approval Notes / Rationale
                </label>
                <textarea
                  id="approve-comment-input"
                  rows={2}
                  value={managerComment}
                  onChange={(e) => setManagerComment(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded px-2.5 py-1.5 text-xs text-slate-900 focus:ring-1 focus:ring-teal-500 focus:outline-hidden"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
              <button
                onClick={() => setActiveApprovalModal(null)}
                className="px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-100 rounded transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                id="confirm-approval-submit-btn"
                onClick={handleConfirmApproval}
                disabled={isSubmitting}
                className="px-3.5 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded text-xs font-bold transition flex items-center gap-1 cursor-pointer shadow-2xs"
              >
                <CheckCircle className="w-3 h-3" />
                <span>{isSubmitting ? 'Recording...' : 'Authorize Purchase Order'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {activeRejectModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-sm w-full p-5 shadow-xl border border-slate-200 space-y-3 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-start justify-between border-b border-slate-100 pb-2">
              <div>
                <h3 className="text-sm font-bold text-rose-950">
                  Reject Replenishment Order
                </h3>
                <p className="text-[11px] text-slate-500">{activeRejectModal.productName} ({activeRejectModal.storeId})</p>
              </div>
              <button onClick={() => setActiveRejectModal(null)} className="p-1 text-slate-400 hover:text-slate-600 rounded cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1 text-[11px]">
                  Reason for Rejection
                </label>
                <textarea
                  id="reject-reason-input"
                  rows={2}
                  value={managerComment}
                  onChange={(e) => setManagerComment(e.target.value)}
                  placeholder="State reason for rejecting recommendation..."
                  className="w-full bg-slate-50 border border-slate-300 rounded px-2.5 py-1.5 text-xs text-slate-900 focus:ring-1 focus:ring-rose-500 focus:outline-hidden"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
              <button onClick={() => setActiveRejectModal(null)} className="px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-100 rounded cursor-pointer">
                Cancel
              </button>
              <button
                id="confirm-rejection-submit-btn"
                onClick={handleConfirmRejection}
                disabled={isSubmitting}
                className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded text-xs font-bold transition cursor-pointer"
              >
                {isSubmitting ? 'Rejecting...' : 'Confirm Rejection'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};



