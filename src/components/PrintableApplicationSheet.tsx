import { Download, FileText, Printer, X } from 'lucide-react';
import { createPortal } from 'react-dom';
import { CAFE_CONTACT } from '../data/servicesData';
import { UploadedDocument } from '../types/portal';
import { downloadApplicationPdf, PrintablePdfInput } from '../utils/pdfExport';

interface PrintableApplicationSheetProps {
  data: PrintablePdfInput | null;
  onClose: () => void;
}

export function PrintableApplicationSheet({ data, onClose }: PrintableApplicationSheetProps) {
  if (!data || typeof document === 'undefined') return null;

  const docs = data.documents ?? [];
  const entries = data.formEntries ?? [];

  return createPortal(
    <div
      id="printable-sheet-root"
      role="dialog"
      aria-modal="true"
      aria-label="Printable Application Form & Receipt"
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-start justify-center p-3 sm:p-6 overflow-y-auto print:static print:inset-auto print:bg-white print:p-0 print:overflow-visible"
    >
      <div className="bg-white border border-slate-300 rounded-2xl max-w-3xl w-full shadow-2xl overflow-hidden my-4 print:border-0 print:rounded-none print:shadow-none print:my-0 print:max-w-none">
        {/* Action Toolbar (hidden when printing) */}
        <div className="px-5 py-3.5 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3 no-print">
          <div className="min-w-0">
            <p className="font-mono text-xs font-bold text-amber-300">{data.referenceNumber}</p>
            <p className="text-xs text-slate-200 truncate">{data.title}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-red-700 hover:bg-red-600 text-white text-xs font-bold cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print Sheet</span>
            </button>
            <button
              type="button"
              onClick={() => downloadApplicationPdf(data)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Download Filled PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Printable Sheet"
              className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable A4 Content */}
        <div className="p-6 sm:p-8 space-y-5 text-slate-900 bg-white">
          <div className="border-2 border-slate-900 rounded-xl p-4 sm:p-5 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-blue-950 tracking-tight">
                PRIYANSHU ENTERPRISES
              </h2>
              <p className="text-xs font-semibold text-red-700">
                Online Citizen Services &amp; Express Courier Solutions
              </p>
              <p className="text-[11px] text-slate-600 mt-0.5">
                {CAFE_CONTACT.address} · WhatsApp: {CAFE_CONTACT.phoneDisplay}
              </p>
            </div>
            <div className="sm:text-right border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-200">
              <p className="font-mono text-xs font-bold text-red-800">{data.referenceNumber}</p>
              <p className="text-[11px] text-slate-600 font-mono">
                {new Date(data.createdAt || Date.now()).toLocaleString('en-IN')}
              </p>
              <p className="text-xs font-bold text-slate-900 mt-0.5">Status: {data.status}</p>
            </div>
          </div>

          <div className="border border-red-200 bg-red-50/50 rounded-lg px-4 py-3 space-y-1">
            <h3 className="font-display text-base font-bold text-red-950">{data.title}</h3>
            <p className="text-xs text-slate-800">
              Applicant: <span className="font-bold">{data.applicantName}</span> · Mobile:{' '}
              <span className="font-mono font-bold">{data.mobile}</span>
              {data.ackNumber ? ` · Portal Ack No: ${data.ackNumber}` : ''}
            </p>
            {data.summary && <p className="text-xs text-slate-700">{data.summary}</p>}
            {data.adminNotes && (
              <p className="text-xs text-blue-900 font-semibold">Desk Note: {data.adminNotes}</p>
            )}
          </div>

          {entries.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 border-b border-slate-200 pb-1">
                Filled Application Form Details
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-xs">
                {entries.map((entry, idx) => (
                  <div
                    key={`${entry.label}-${idx}`}
                    className="border-b border-slate-100 pb-1.5 flex flex-col"
                  >
                    <span className="text-[11px] font-semibold text-slate-500">{entry.label}</span>
                    <span className="font-semibold text-slate-900 break-words">{entry.value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {docs.length > 0 && (
            <div className="space-y-2.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 border-b border-slate-200 pb-1">
                Attached Supporting Documents ({docs.length})
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {docs.map((item, idx) => {
                  const uploaded = item as UploadedDocument;
                  const isImg =
                    Boolean(uploaded.dataUrl) &&
                    (uploaded.fileType?.startsWith('image/') ||
                      uploaded.dataUrl?.startsWith('data:image/'));
                  return (
                    <div
                      key={`${item.fileName}-${idx}`}
                      className="border border-slate-200 rounded-lg p-2.5 flex items-center gap-3 bg-slate-50/70"
                    >
                      {isImg && uploaded.dataUrl ? (
                        <img
                          src={uploaded.dataUrl}
                          alt={item.fileName}
                          className="w-14 h-14 object-cover rounded border border-slate-300 shrink-0"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded border border-slate-300 bg-white flex items-center justify-center shrink-0">
                          <FileText className="w-5 h-5 text-red-700" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">
                          {item.slotLabel}
                        </p>
                        <p className="text-[11px] font-mono text-slate-600 truncate">
                          {item.fileName}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="pt-4 border-t border-slate-300 flex flex-wrap items-center justify-between gap-4 text-[11px] text-slate-600">
            <p>Applicant Signature / Desk Verification Seal</p>
            <p className="font-mono">Priyanshu Enterprises · {CAFE_CONTACT.email}</p>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
