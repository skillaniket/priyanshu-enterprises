import { Download, MessageCircle, Printer, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { CAFE_CONTACT } from '../data/servicesData';
import { SavedSubmission } from '../types/portal';
import { buildWhatsAppUrl } from '../utils/courierLogic';
import { getLocalAttachments } from '../utils/localDocsStore';
import { downloadApplicationPdf, PrintablePdfInput } from '../utils/pdfExport';
import { PrintableApplicationSheet } from './PrintableApplicationSheet';

interface SavedRequestsModalProps {
  isOpen: boolean;
  onClose: () => void;
  submissions: SavedSubmission[];
  onDeleteSubmission: (id: string) => void;
}

export function SavedRequestsModal({
  isOpen,
  onClose,
  submissions,
  onDeleteSubmission,
}: SavedRequestsModalProps) {
  const [printData, setPrintData] = useState<PrintablePdfInput | null>(null);

  if (!isOpen) return null;

  const loadFullInput = async (sub: SavedSubmission): Promise<PrintablePdfInput> => {
    const localDocs = await getLocalAttachments(sub.id);
    return {
      referenceNumber: sub.referenceNumber,
      title: sub.title,
      applicantName: sub.applicantName,
      mobile: sub.mobile,
      status: sub.status,
      createdAt: sub.createdAt,
      summary: sub.summary,
      formEntries: sub.formEntries,
      documents: localDocs.length > 0 ? localDocs : sub.documents,
    };
  };

  const handlePrint = async (sub: SavedSubmission) => {
    const input = await loadFullInput(sub);
    setPrintData(input);
    setTimeout(() => window.print(), 120);
  };

  const handleDownloadPdf = async (sub: SavedSubmission) => {
    const input = await loadFullInput(sub);
    downloadApplicationPdf(input);
  };

  return (
    <>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="saved-requests-title"
        className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4 no-print"
      >
        <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-xl">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h2 id="saved-requests-title" className="font-display text-lg font-bold text-slate-900">
                Saved Service &amp; Courier Requests ({submissions.length})
              </h2>
              <p className="text-xs text-slate-500">
                Stored locally in your browser · Print, download PDF, or send directly on WhatsApp
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Saved Requests modal"
              className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {submissions.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-8">
                No forms or courier bookings submitted yet.
              </p>
            ) : (
              submissions.map((sub) => (
                <div
                  key={sub.id}
                  className="border border-slate-200 rounded-xl p-4 space-y-3 bg-slate-50/60"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-mono text-xs font-semibold text-blue-900">
                        {sub.referenceNumber} · {sub.status}
                      </p>
                      <h3 className="text-sm font-bold text-slate-900 mt-0.5">{sub.title}</h3>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {sub.applicantName} · {sub.mobile}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteSubmission(sub.id)}
                      aria-label={`Delete ${sub.referenceNumber}`}
                      className="p-1.5 text-slate-400 hover:text-red-700 rounded hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <p className="text-xs text-slate-700">{sub.summary}</p>

                  {sub.documents.length > 0 && (
                    <p className="text-xs text-slate-500">
                      Attached: {sub.documents.map((d) => d.fileName).join(', ')}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => void handlePrint(sub)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-700 hover:bg-red-800 text-white text-xs font-semibold cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Print Form</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDownloadPdf(sub)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-900 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download PDF</span>
                    </button>
                    <a
                      href={buildWhatsAppUrl(CAFE_CONTACT.whatsappNumber, sub.whatsappMessage)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>Send on WhatsApp</span>
                    </a>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <PrintableApplicationSheet data={printData} onClose={() => setPrintData(null)} />
    </>
  );
}
