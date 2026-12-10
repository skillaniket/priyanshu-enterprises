import {
  CheckCircle2,
  Cloud,
  Copy,
  Download,
  ExternalLink,
  FileText,
  LogIn,
  MessageCircle,
  Printer,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { CAFE_CONTACT, ONLINE_SERVICES, ServiceDefinition } from '../data/servicesData';
import { User } from '../firebase';
import {
  FormEntry,
  NewPanFormData,
  OnlineServiceId,
  PanCorrectionFormData,
  SavedSubmission,
  ServiceDocumentMeta,
  SimpleServiceFormData,
  UploadedDocument,
} from '../types/portal';
import { buildWhatsAppUrl } from '../utils/courierLogic';
import { prepareUploadedDocument } from '../utils/fileProcessor';
import { saveServiceRequestToCloud } from '../utils/firestoreService';
import {
  buildNewPanFormEntries,
  buildPanCorrectionFormEntries,
  buildSimpleServiceFormEntries,
} from '../utils/formEntries';
import { buildServiceWhatsAppMessage } from '../utils/formValidation';
import { saveLocalAttachments } from '../utils/localDocsStore';
import { downloadApplicationPdf, PrintablePdfInput } from '../utils/pdfExport';
import { DocumentUploader } from './DocumentUploader';
import { NewPanForm93 } from './NewPanForm93';
import { OtherServiceForm } from './OtherServiceForm';
import { PanCorrectionFormCR01 } from './PanCorrectionFormCR01';
import { PrintableApplicationSheet } from './PrintableApplicationSheet';

interface ServicesPageProps {
  activeService: OnlineServiceId;
  onChangeService: (serviceId: OnlineServiceId) => void;
  onSubmissionSaved: (submission: SavedSubmission) => void;
  currentUser?: User | null;
  onSignIn?: () => Promise<void>;
  servicesList?: ServiceDefinition[];
}

export function ServicesPage({
  activeService,
  onChangeService,
  onSubmissionSaved,
  currentUser = null,
  onSignIn,
  servicesList = ONLINE_SERVICES,
}: ServicesPageProps) {
  const [uploadsByService, setUploadsByService] = useState<
    Record<OnlineServiceId, Record<string, UploadedDocument>>
  >({
    'new-pan': {},
    'pan-correction': {},
    'instant-epan': {},
    'pan-aadhaar-link': {},
    itr: {},
    gst: {},
    'aadhaar-udyam': {},
    'food-license': {},
  });

  const [lastSubmitted, setLastSubmitted] = useState<SavedSubmission | null>(null);
  const [lastAttachments, setLastAttachments] = useState<UploadedDocument[]>([]);
  const [printPreviewData, setPrintPreviewData] = useState<PrintablePdfInput | null>(null);
  const [cloudSynced, setCloudSynced] = useState(false);
  const [cloudNote, setCloudNote] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [syncingNow, setSyncingNow] = useState(false);
  const [copiedWa, setCopiedWa] = useState(false);

  const serviceDef =
    servicesList.find((s) => s.id === activeService) ?? servicesList[0];
  const currentUploads = uploadsByService[activeService] ?? {};

  const handleUploadFile = async (slotKey: string, slotLabel: string, file: File) => {
    setUploadError('');
    try {
      const processed = await prepareUploadedDocument(slotKey, slotLabel, file);
      setUploadsByService((prev) => ({
        ...prev,
        [activeService]: {
          ...prev[activeService],
          [slotKey]: processed,
        },
      }));
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : `Could not attach "${file.name}". Please try a smaller file.`
      );
    }
  };

  const handleRemoveFile = (slotKey: string) => {
    setUploadsByService((prev) => {
      const nextServiceDocs = { ...prev[activeService] };
      delete nextServiceDocs[slotKey];
      return {
        ...prev,
        [activeService]: nextServiceDocs,
      };
    });
  };

  const syncSubmissionToCloud = async (
    submission: SavedSubmission,
    attachments: UploadedDocument[],
    user: User
  ) => {
    setSyncingNow(true);
    setCloudNote('');
    try {
      const res = await saveServiceRequestToCloud(
        {
          id: submission.id,
          referenceNumber: submission.referenceNumber,
          serviceId: submission.serviceId ?? activeService,
          title: submission.title,
          applicantName: submission.applicantName,
          mobile: submission.mobile,
          summary: submission.summary,
          whatsappMessage: submission.whatsappMessage,
          documents: submission.documents,
          formEntries: submission.formEntries,
          attachments,
          status: 'Submitted',
        },
        user
      );
      setCloudSynced(true);
      if (res.skippedOversizedDocs.length > 0) {
        setCloudNote(
          `Saved to Admin Desk. Note: ${res.skippedOversizedDocs.join(', ')} exceeded 3.5 MB cloud limit and stayed saved locally.`
        );
      }
    } catch {
      setCloudNote('Saved locally on this device. Open Admin Dashboard later to sync to cloud.');
    } finally {
      setSyncingNow(false);
    }
  };

  useEffect(() => {
    if (lastSubmitted && !cloudSynced && !syncingNow && currentUser?.emailVerified) {
      void syncSubmissionToCloud(lastSubmitted, lastAttachments, currentUser);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser, lastSubmitted?.id]);

  const finalizeSubmission = async (params: {
    applicantName: string;
    mobile: string;
    summary: string;
    keyDetails: string[];
    formEntries: FormEntry[];
  }) => {
    const refNo = `PE-${serviceDef.id.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4)}-${Math.floor(1000 + Math.random() * 9000)}`;
    const uploadedAttachments = Object.values(currentUploads);
    const uploadedDocsMeta: ServiceDocumentMeta[] = uploadedAttachments.map((d) => ({
      id: d.id,
      slotLabel: d.slotLabel,
      fileName: d.fileName,
      fileType: d.fileType,
      fileSize: d.fileSize,
    }));

    const whatsappMessage = buildServiceWhatsAppMessage({
      serviceTitle: `${serviceDef.title} (${serviceDef.formCode})`,
      referenceNumber: refNo,
      applicantName: params.applicantName,
      mobile: params.mobile,
      keyDetails: params.keyDetails,
      uploadedDocs: uploadedDocsMeta,
    });

    const submission: SavedSubmission = {
      id: `svc-${Date.now()}`,
      referenceNumber: refNo,
      category: 'service',
      serviceId: activeService,
      title: `${serviceDef.title} (${serviceDef.formCode})`,
      applicantName: params.applicantName,
      mobile: params.mobile,
      summary: params.summary,
      whatsappMessage,
      documents: uploadedDocsMeta,
      formEntries: params.formEntries,
      createdAt: new Date().toISOString(),
      status: 'Submitted · Ready for Desk Review',
    };

    await saveLocalAttachments(submission.id, uploadedAttachments);

    setLastSubmitted(submission);
    setLastAttachments(uploadedAttachments);
    setCloudSynced(false);
    setCloudNote('');
    onSubmissionSaved(submission);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (currentUser?.emailVerified) {
      await syncSubmissionToCloud(submission, uploadedAttachments, currentUser);
    }
  };

  const handleNewPanSubmit = (data: NewPanFormData) => {
    const fullName = [data.firstName, data.middleName, data.lastName]
      .filter(Boolean)
      .join(' ')
      .trim();
    finalizeSubmission({
      applicantName: fullName || data.nameAsPerAadhaar,
      mobile: data.mobileNumber,
      summary: `Form No. 93 · Aadhaar: ${data.aadhaarNumber} · City: ${data.residenceAddress.areaLocalityCity}, ${data.residenceAddress.pinCode}`,
      keyDetails: [
        `Name on Aadhaar: ${data.nameAsPerAadhaar}`,
        `DOB: ${data.dobDay}/${data.dobMonth}/${data.dobYear} | Gender: ${data.gender}`,
        `Aadhaar: ${data.aadhaarNumber}`,
        `Father: ${[data.fatherFirstName, data.fatherLastName].filter(Boolean).join(' ')}`,
        `Address PIN: ${data.residenceAddress.pinCode} (${data.residenceAddress.district})`,
      ],
      formEntries: buildNewPanFormEntries(data),
    });
  };

  const handlePanCorrectionSubmit = (data: PanCorrectionFormData) => {
    const changes: string[] = [];
    if (data.tickName) changes.push('Name');
    if (data.tickGender) changes.push('Gender');
    if (data.tickDob) changes.push('DOB');
    if (data.tickAddress) changes.push('Address');
    if (data.tickContact) changes.push('Contact');
    if (data.tickFatherName) changes.push('Father Name');
    if (data.tickMotherName) changes.push('Mother Name');

    finalizeSubmission({
      applicantName: data.verifierName,
      mobile: data.mobileNumber || 'On File',
      summary: `PAN CR-01 · PAN: ${data.existingPan} · Fields: ${changes.join(', ')}`,
      keyDetails: [
        `Existing PAN: ${data.existingPan}`,
        `Aadhaar: ${data.aadhaarNumber}`,
        `Corrections Requested: ${changes.join(', ')}`,
      ],
      formEntries: buildPanCorrectionFormEntries(data),
    });
  };

  const handleOtherServiceSubmit = (data: SimpleServiceFormData) => {
    const extras: string[] = [];
    if (data.panNumber) extras.push(`PAN: ${data.panNumber}`);
    if (data.aadhaarNumber) extras.push(`Aadhaar: ${data.aadhaarNumber}`);
    if (data.dob) extras.push(`DOB: ${data.dob}`);
    if (activeService === 'itr') {
      extras.push(`Assessment Year: ${data.assessmentYear}`);
      extras.push(`Category: ${data.incomeCategory}`);
    }
    if (activeService === 'gst') {
      extras.push(`GST Service: ${data.gstServiceType}`);
      extras.push(`Business: ${data.businessName} (${data.businessConstitution})`);
      extras.push(`PIN: ${data.pinCode}`);
    }
    if (activeService === 'aadhaar-udyam') {
      extras.push(`Enterprise: ${data.businessName} (${data.businessConstitution})`);
      extras.push(`Major Activity: ${data.udyamActivity}`);
      extras.push(`PIN: ${data.pinCode}`);
    }
    if (activeService === 'food-license') {
      extras.push(`FSSAI Tier: ${data.fssaiCategory}`);
      extras.push(`Food Business: ${data.businessName} (${data.businessConstitution})`);
      extras.push(`PIN: ${data.pinCode}`);
    }

    finalizeSubmission({
      applicantName: data.fullName,
      mobile: data.mobileNumber,
      summary: extras.join(' · '),
      keyDetails: extras,
      formEntries: buildSimpleServiceFormEntries(activeService, data),
    });
  };

  const copyWa = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedWa(true);
      setTimeout(() => setCopiedWa(false), 2000);
    } catch {
      // Clipboard fallback ignored cleanly
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      {/* Page Title & Indian Govt Visual Header */}
      <section className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-900 min-h-[200px] flex items-end no-print">
        <img
          src="/src/assets/images/banner_indian_govt_desk_1796887057286.jpg"
          alt="Indian Citizen Online Services Desk at Priyanshu Enterprises"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/75 to-slate-950/35" />
        <div className="relative z-10 p-6 sm:p-8 max-w-3xl space-y-1.5">
          <p className="text-xs font-semibold text-amber-300">
            Priyanshu Enterprises · Digital Citizen Facilitation
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Online Services, PAN Forms &amp; Document Upload Desk
          </h1>
          <p className="text-sm text-slate-200">
            Select a service below to review the required documents list, fill out the official
            application form, upload scanned proofs, and forward to WhatsApp.
          </p>
        </div>
      </section>

      {/* Submission Confirmation Banner */}
      {lastSubmitted && (
        <section
          aria-live="polite"
          className="bg-emerald-50 border border-emerald-300 rounded-2xl p-6 space-y-4 no-print"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-6 h-6 text-emerald-700 shrink-0 mt-0.5" />
              <div>
                <p className="font-mono text-xs font-bold text-emerald-900 flex flex-wrap items-center gap-2">
                  <span>APPLICATION SAVED · {lastSubmitted.referenceNumber}</span>
                  {cloudSynced && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-sans font-semibold text-blue-900 bg-blue-100/80 px-2 py-0.5 rounded">
                      <Cloud className="w-3 h-3" />
                      Synced to Desk Admin (with Docs)
                    </span>
                  )}
                </p>
                <h2 className="font-display text-lg font-bold text-slate-900 mt-0.5">
                  {lastSubmitted.title}
                </h2>
                <p className="text-xs text-slate-700 mt-0.5">
                  Applicant: {lastSubmitted.applicantName} · {lastSubmitted.summary}
                </p>
                {cloudNote && (
                  <p className="text-[11px] text-amber-800 font-medium mt-1">{cloudNote}</p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setLastSubmitted(null)}
              className="text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              Dismiss
            </button>
          </div>

          <pre className="bg-white border border-emerald-200 rounded-lg p-3.5 text-xs font-mono text-slate-800 whitespace-pre-wrap">
            {lastSubmitted.whatsappMessage}
          </pre>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                const sheetData: PrintablePdfInput = {
                  referenceNumber: lastSubmitted.referenceNumber,
                  title: lastSubmitted.title,
                  applicantName: lastSubmitted.applicantName,
                  mobile: lastSubmitted.mobile,
                  status: lastSubmitted.status,
                  createdAt: lastSubmitted.createdAt,
                  summary: lastSubmitted.summary,
                  formEntries: lastSubmitted.formEntries,
                  documents:
                    lastAttachments.length > 0 ? lastAttachments : lastSubmitted.documents,
                };
                setPrintPreviewData(sheetData);
                setTimeout(() => window.print(), 120);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-red-700 hover:bg-red-800 text-white text-xs font-bold cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print Form &amp; Receipt</span>
            </button>

            <button
              type="button"
              onClick={() =>
                downloadApplicationPdf({
                  referenceNumber: lastSubmitted.referenceNumber,
                  title: lastSubmitted.title,
                  applicantName: lastSubmitted.applicantName,
                  mobile: lastSubmitted.mobile,
                  status: lastSubmitted.status,
                  createdAt: lastSubmitted.createdAt,
                  summary: lastSubmitted.summary,
                  formEntries: lastSubmitted.formEntries,
                  documents:
                    lastAttachments.length > 0 ? lastAttachments : lastSubmitted.documents,
                })
              }
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-900 hover:bg-blue-800 text-white text-xs font-bold cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Download Filled PDF</span>
            </button>

            <a
              href={buildWhatsAppUrl(CAFE_CONTACT.whatsappNumber, lastSubmitted.whatsappMessage)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Send on WhatsApp</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>

            <button
              type="button"
              onClick={() => copyWa(lastSubmitted.whatsappMessage)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>{copiedWa ? 'Copied' : 'Copy Summary'}</span>
            </button>

            {!cloudSynced && onSignIn && (
              <button
                type="button"
                disabled={syncingNow}
                onClick={async () => {
                  try {
                    if (!currentUser) {
                      await onSignIn();
                    } else if (currentUser.emailVerified) {
                      await syncSubmissionToCloud(lastSubmitted, lastAttachments, currentUser);
                    }
                  } catch {
                    // Sign-in cancelled cleanly
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-blue-900/30 bg-white hover:bg-blue-50 text-blue-900 text-xs font-semibold cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>
                  {syncingNow
                    ? 'Syncing...'
                    : currentUser
                      ? 'Sync PDF & Docs to Admin'
                      : 'Sign In to Save to Admin Cloud'}
                </span>
              </button>
            )}
          </div>
        </section>
      )}

      {/* Segmented Service Tabs (All 8 Services — Compact Red & Bold Boxes) */}
      <nav aria-label="Online Services Selector" className="no-print">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {servicesList.map((svc) => {
            const isActive = svc.id === activeService;
            return (
              <button
                key={svc.id}
                type="button"
                onClick={() => {
                  onChangeService(svc.id);
                  setLastSubmitted(null);
                }}
                aria-pressed={isActive}
                className={`text-left px-3 py-2 rounded-lg border-2 cursor-pointer ${
                  isActive
                    ? 'bg-red-700 text-white border-red-900 shadow-xs'
                    : 'bg-red-50 text-red-950 border-red-200 hover:border-red-600 hover:bg-red-100'
                }`}
              >
                <span
                  className={`block font-mono text-[10px] font-bold tracking-wide ${
                    isActive ? 'text-red-100' : 'text-red-700'
                  }`}
                >
                  {svc.number}. {svc.formCode}
                </span>
                <span className="block text-xs sm:text-sm font-bold mt-0.5 truncate">
                  {svc.shortTitle}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Active Service Header Info Strip */}
      <div className="bg-white border border-red-200 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 no-print">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
            <span className="font-mono font-bold text-red-700">{serviceDef.formCode}</span>
            <span aria-hidden="true">·</span>
            <span className="font-semibold">{serviceDef.processingTime}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono font-bold text-slate-900">
              {serviceDef.govtAndServiceFee}
            </span>
          </div>
          <h2 className="font-display text-xl font-bold text-slate-900">{serviceDef.title}</h2>
          <p className="text-xs text-slate-600">{serviceDef.subtitle}</p>
        </div>

        {serviceDef.pdfUrl && (
          <a
            href={serviceDef.pdfUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-blue-900/30 bg-blue-50/70 hover:bg-blue-100/70 text-blue-900 text-xs font-semibold whitespace-nowrap shrink-0"
          >
            <FileText className="w-4 h-4" />
            <span>{serviceDef.pdfLabel}</span>
          </a>
        )}
      </div>

      {/* Main Split Workspace: Left = Interactive Form, Right = Documents List & Upload */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8">
          {activeService === 'new-pan' && (
            <NewPanForm93 uploadedDocs={currentUploads} onSubmitSuccess={handleNewPanSubmit} />
          )}
          {activeService === 'pan-correction' && (
            <PanCorrectionFormCR01
              uploadedDocs={currentUploads}
              onSubmitSuccess={handlePanCorrectionSubmit}
            />
          )}
          {activeService !== 'new-pan' && activeService !== 'pan-correction' && (
            <OtherServiceForm
              key={activeService}
              serviceId={activeService}
              serviceTitle={serviceDef.title}
              onSubmitSuccess={handleOtherServiceSubmit}
            />
          )}
        </div>

        <aside className="lg:col-span-4 lg:sticky lg:top-20 no-print space-y-3">
          {uploadError && (
            <div
              role="alert"
              className="bg-red-50 border border-red-300 text-red-900 rounded-xl px-4 py-3 text-xs font-medium"
            >
              {uploadError}
            </div>
          )}
          <DocumentUploader
            service={serviceDef}
            uploadedDocs={currentUploads}
            onUploadFile={handleUploadFile}
            onRemoveFile={handleRemoveFile}
          />
        </aside>
      </div>

      <PrintableApplicationSheet
        data={printPreviewData}
        onClose={() => setPrintPreviewData(null)}
      />
    </main>
  );
}
