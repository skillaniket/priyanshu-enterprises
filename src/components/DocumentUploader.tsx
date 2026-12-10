import { CheckCircle2, FileText, Trash2, Upload } from 'lucide-react';
import React from 'react';
import { ServiceDefinition } from '../data/servicesData';
import { UploadedDocument } from '../types/portal';

interface DocumentUploaderProps {
  service: ServiceDefinition;
  uploadedDocs: Record<string, UploadedDocument>;
  onUploadFile: (slotKey: string, slotLabel: string, file: File) => void;
  onRemoveFile: (slotKey: string) => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function DocumentUploader({
  service,
  uploadedDocs,
  onUploadFile,
  onRemoveFile,
}: DocumentUploaderProps) {
  const handleFileChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    slotKey: string,
    slotLabel: string
  ) => {
    const file = e.target.files?.[0];
    if (file) {
      onUploadFile(slotKey, slotLabel, file);
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      {/* Required Documents Checklist */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900">
              Required Documents List
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Keep clear scanned copies or photos ready for {service.shortTitle}
            </p>
          </div>
          {service.pdfUrl && (
            <a
              href={service.pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-900 hover:underline whitespace-nowrap shrink-0"
            >
              <FileText className="w-3.5 h-3.5" />
              Blank PDF
            </a>
          )}
        </div>

        <div className="mt-4 space-y-4">
          {service.requiredDocuments.map((group) => (
            <div key={group.category} className="space-y-2">
              <p className="text-xs font-semibold text-slate-800">{group.category}</p>
              <ul className="space-y-1.5">
                {group.items.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2 text-xs text-slate-600 leading-relaxed"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* Interactive Document Upload Slots */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <div className="pb-4 border-b border-slate-100">
          <h3 className="font-display text-base font-bold text-slate-900">
            Upload Supporting Documents
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Attach PDF (up to 3.5 MB) or JPG/PNG scans (auto-compressed for cloud sync)
          </p>
        </div>

        <div className="mt-4 space-y-3">
          {service.uploadSlots.map((slot) => {
            const uploaded = uploadedDocs[slot.key];
            const inputId = `upload-${service.id}-${slot.key}`;
            return (
              <div
                key={slot.key}
                className="border border-slate-200 rounded-lg p-3.5 bg-slate-50/70 transition-colors"
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <label htmlFor={inputId} className="text-xs font-semibold text-slate-800">
                    {slot.label}{' '}
                    <span className={slot.required ? 'text-red-700' : 'text-slate-400 font-normal'}>
                      {slot.required ? '(Required)' : '(Optional)'}
                    </span>
                  </label>
                </div>

                {uploaded ? (
                  <div className="flex items-center justify-between gap-3 bg-white border border-emerald-200 rounded-md px-3 py-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {uploaded.dataUrl && uploaded.fileType.startsWith('image/') ? (
                        <img
                          src={uploaded.dataUrl}
                          alt={uploaded.fileName}
                          className="w-9 h-9 object-cover rounded border border-slate-200 shrink-0"
                        />
                      ) : (
                        <FileText className="w-5 h-5 text-blue-900 shrink-0" />
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-slate-900 truncate">
                          {uploaded.fileName}
                        </p>
                        <p className="text-[11px] font-mono text-slate-500">
                          {formatBytes(uploaded.fileSize)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveFile(slot.key)}
                      aria-label={`Remove ${uploaded.fileName}`}
                      className="p-1.5 text-slate-500 hover:text-red-700 rounded hover:bg-red-50 transition-colors cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <label
                    htmlFor={inputId}
                    className="flex items-center justify-center gap-2 border border-dashed border-slate-300 hover:border-blue-800 bg-white rounded-md px-3 py-2.5 text-xs font-medium text-slate-700 hover:text-blue-900 cursor-pointer transition-colors"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Select File ({slot.accept.replaceAll('image/*', 'JPG/PNG')})</span>
                    <input
                      id={inputId}
                      type="file"
                      accept={slot.accept}
                      onChange={(e) => handleFileChange(e, slot.key, slot.label)}
                      className="sr-only"
                    />
                  </label>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
