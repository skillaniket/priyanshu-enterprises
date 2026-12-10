import {
  CheckCircle2,
  Copy,
  Download,
  Eye,
  FileText,
  FolderOpen,
  IndianRupee,
  LogIn,
  LogOut,
  MapPin,
  MessageCircle,
  Package,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  Trash2,
  Truck,
  Upload,
  UploadCloud,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ONLINE_SERVICES } from '../data/servicesData';
import { User } from '../firebase';
import {
  AdminUserRecord,
  ContactInquiryRecord,
  ContactInquiryStatus,
  CourierRateRow,
  CourierServiceType,
  CourierShipment,
  CourierShipmentRecord,
  CourierZone,
  OnlineServiceId,
  PageRoute,
  SavedSubmission,
  ServiceAttachmentRecord,
  ServiceDocumentMeta,
  ServiceFeeConfig,
  ServiceRequestRecord,
  ServiceRequestStatus,
  UploadedDocument,
} from '../types/portal';
import {
  buildWhatsAppUrl,
  calculateCourierRate,
  COURIER_RATE_MATRIX,
  COURIER_ZONES,
  sanitizeCourierRates,
} from '../utils/courierLogic';
import {
  dataUrlToObjectUrl,
  downloadDataUrlFile,
  prepareUploadedDocument,
} from '../utils/fileProcessor';
import {
  addAdminStaffMember,
  addAttachmentToServiceRequestAdmin,
  deleteAttachmentFromServiceRequestAdmin,
  deleteContactInquiryAdmin,
  deleteCourierShipmentAdmin,
  deleteServiceRequestAdmin,
  fetchAdminDashboardData,
  fetchServiceAttachmentsFromCloud,
  PRIMARY_ADMIN_EMAIL,
  removeAdminStaffMember,
  saveCourierBookingToCloud,
  savePortalRatesAdmin,
  saveServiceRequestToCloud,
  updateContactInquiryAdmin,
  updateCourierTrackingAdmin,
  updateServiceRequestAdmin,
} from '../utils/firestoreService';
import { sanitizeMobile, sanitizePin, sanitizeTrackingId } from '../utils/firestorePayload';
import { getLocalAttachments } from '../utils/localDocsStore';
import { downloadApplicationPdf, PrintablePdfInput } from '../utils/pdfExport';
import { PrintableApplicationSheet } from './PrintableApplicationSheet';

interface AdminPageProps {
  authReady: boolean;
  currentUser: User | null;
  isAdmin: boolean;
  checkingAdmin: boolean;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  localSubmissions: SavedSubmission[];
  localShipments: CourierShipment[];
  courierRates: CourierRateRow[];
  serviceFees: ServiceFeeConfig[];
  ratesUpdatedAtIso?: string;
  onRatesSaved: (
    courierRates: CourierRateRow[],
    serviceFees: ServiceFeeConfig[],
    updatedAtIso: string
  ) => void;
  onNavigate: (page: PageRoute) => void;
  onQuickTrack: (trackingId: string) => void;
}

type AdminTab = 'services' | 'courier' | 'rates' | 'inquiries' | 'staff';

const SERVICE_STATUSES: ServiceRequestStatus[] = [
  'Submitted',
  'Under Review',
  'Processing',
  'Ready',
  'Completed',
];

const COURIER_STATUSES: CourierShipment['currentStatus'][] = [
  'Booked',
  'Dispatched',
  'In Transit',
  'Out for Delivery',
  'Delivered',
];

const INQUIRY_STATUSES: ContactInquiryStatus[] = ['New', 'Replied', 'Resolved'];

function statusBadgeTone(status: string): string {
  switch (status) {
    case 'Completed':
    case 'Delivered':
    case 'Resolved':
      return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    case 'Ready':
    case 'Out for Delivery':
    case 'Replied':
      return 'bg-blue-50 text-blue-900 border-blue-200';
    case 'Processing':
    case 'In Transit':
    case 'Dispatched':
      return 'bg-amber-50 text-amber-900 border-amber-200';
    default:
      return 'bg-slate-100 text-slate-800 border-slate-200';
  }
}

export function AdminPage({
  authReady,
  currentUser,
  isAdmin,
  checkingAdmin,
  onSignIn,
  onSignOut,
  localSubmissions,
  localShipments,
  courierRates,
  serviceFees,
  ratesUpdatedAtIso,
  onRatesSaved,
  onNavigate,
  onQuickTrack,
}: AdminPageProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('services');
  const [loadingData, setLoadingData] = useState(false);
  const [dashboardLoaded, setDashboardLoaded] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [copiedUid, setCopiedUid] = useState(false);

  const [serviceRequests, setServiceRequests] = useState<ServiceRequestRecord[]>([]);
  const [courierShipments, setCourierShipments] = useState<CourierShipmentRecord[]>([]);
  const [contactInquiries, setContactInquiries] = useState<ContactInquiryRecord[]>([]);
  const [admins, setAdmins] = useState<AdminUserRecord[]>([]);

  // Filters
  const [svcSearch, setSvcSearch] = useState('');
  const [svcStatusFilter, setSvcStatusFilter] = useState<string>('ALL');
  const [courierSearch, setCourierSearch] = useState('');
  const [inqSearch, setInqSearch] = useState('');
  const [inqStatusFilter, setInqStatusFilter] = useState<string>('ALL');

  // Inline edit drafts
  const [svcEdits, setSvcEdits] = useState<
    Record<string, { status: ServiceRequestStatus; ackNumber: string; adminNotes: string }>
  >({});
  const [inqEdits, setInqEdits] = useState<
    Record<string, { status: ContactInquiryStatus; adminReplyNote: string }>
  >({});
  const [selectedTrackingId, setSelectedTrackingId] = useState<string>('');
  const [courierStatusDraft, setCourierStatusDraft] =
    useState<CourierShipment['currentStatus']>('Booked');
  const [courierEtaDraft, setCourierEtaDraft] = useState('');
  const [milestoneLocation, setMilestoneLocation] = useState('Priyanshu Enterprises Desk, Prayagraj');
  const [milestoneStatus, setMilestoneStatus] = useState('Dispatched');
  const [milestoneDetail, setMilestoneDetail] = useState('');

  // Confirm delete state (no window.confirm)
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);
  const [savingKey, setSavingKey] = useState<string | null>(null);

  // Walk-in Service Application Form
  const [showAddSvc, setShowAddSvc] = useState(false);
  const [newSvcId, setNewSvcId] = useState<OnlineServiceId>('new-pan');
  const [newSvcName, setNewSvcName] = useState('');
  const [newSvcMobile, setNewSvcMobile] = useState('');
  const [newSvcSummary, setNewSvcSummary] = useState('');
  const [newSvcAck, setNewSvcAck] = useState('');
  const [newSvcStatus, setNewSvcStatus] = useState<ServiceRequestStatus>('Under Review');
  const [walkAttachments, setWalkAttachments] = useState<UploadedDocument[]>([]);

  // Per-row document viewer / attachments cache & Printable Sheet
  const [expandedDocsReqId, setExpandedDocsReqId] = useState<string | null>(null);
  const [attachmentsByReqId, setAttachmentsByReqId] = useState<
    Record<string, ServiceAttachmentRecord[]>
  >({});
  const [loadingDocsReqId, setLoadingDocsReqId] = useState<string | null>(null);
  const [rowDocSlotLabel, setRowDocSlotLabel] = useState<Record<string, string>>({});
  const [printSheetData, setPrintSheetData] = useState<PrintablePdfInput | null>(null);
  const [previewDoc, setPreviewDoc] = useState<{
    fileName: string;
    slotLabel: string;
    fileType: string;
    dataUrl: string;
    blobUrl: string;
  } | null>(null);
  const autoSyncedRef = useRef(false);

  // Walk-in Courier Consignment Form
  const [showAddCourier, setShowAddCourier] = useState(false);
  const [walkCourierSvc, setWalkCourierSvc] = useState<CourierServiceType>('dtdc-courier');
  const [walkCourierZone, setWalkCourierZone] = useState<CourierZone>('metro');
  const [walkWeight, setWalkWeight] = useState(250);
  const [walkCustomTracking, setWalkCustomTracking] = useState('');
  const [walkSenderName, setWalkSenderName] = useState('');
  const [walkSenderMobile, setWalkSenderMobile] = useState('');
  const [walkReceiverName, setWalkReceiverName] = useState('');
  const [walkReceiverMobile, setWalkReceiverMobile] = useState('');
  const [walkDestCity, setWalkDestCity] = useState('');
  const [walkDestPin, setWalkDestPin] = useState('');
  const [walkContents, setWalkContents] = useState('Official Documents');

  // Add Staff Form
  const [staffUid, setStaffUid] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffName, setStaffName] = useState('');
  const [staffRole, setStaffRole] = useState<'staff' | 'owner'>('staff');

  // Editable Rates & Fees State
  const [rateDrafts, setRateDrafts] = useState<CourierRateRow[]>(() =>
    sanitizeCourierRates(courierRates)
  );
  const [feeDrafts, setFeeDrafts] = useState<ServiceFeeConfig[]>(() =>
    ONLINE_SERVICES.map((base) => {
      const ov = serviceFees.find((f) => f.id === base.id);
      return {
        id: base.id,
        govtAndServiceFee: ov?.govtAndServiceFee ?? base.govtAndServiceFee,
        processingTime: ov?.processingTime ?? base.processingTime,
      };
    })
  );
  const [confirmResetRates, setConfirmResetRates] = useState(false);

  useEffect(() => {
    setRateDrafts(sanitizeCourierRates(courierRates));
  }, [courierRates]);

  useEffect(() => {
    setFeeDrafts(
      ONLINE_SERVICES.map((base) => {
        const ov = serviceFees.find((f) => f.id === base.id);
        return {
          id: base.id,
          govtAndServiceFee: ov?.govtAndServiceFee ?? base.govtAndServiceFee,
          processingTime: ov?.processingTime ?? base.processingTime,
        };
      })
    );
  }, [serviceFees]);

  const loadDashboard = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingData(true);
    try {
      const data = await fetchAdminDashboardData();
      setServiceRequests(data.serviceRequests);
      setCourierShipments(data.courierShipments);
      setContactInquiries(data.contactInquiries);
      setAdmins(data.admins);

      const nextSvcEdits: Record<
        string,
        { status: ServiceRequestStatus; ackNumber: string; adminNotes: string }
      > = {};
      for (const r of data.serviceRequests) {
        nextSvcEdits[r.id] = {
          status: r.status,
          ackNumber: r.ackNumber,
          adminNotes: r.adminNotes,
        };
      }
      setSvcEdits(nextSvcEdits);

      const nextInqEdits: Record<
        string,
        { status: ContactInquiryStatus; adminReplyNote: string }
      > = {};
      for (const inq of data.contactInquiries) {
        nextInqEdits[inq.id] = {
          status: inq.status,
          adminReplyNote: inq.adminReplyNote,
        };
      }
      setInqEdits(nextInqEdits);

      if (data.courierShipments.length > 0) {
        const active =
          data.courierShipments.find((c) => c.trackingId === selectedTrackingId) ??
          data.courierShipments[0];
        setSelectedTrackingId(active.trackingId);
        setCourierStatusDraft(active.currentStatus);
        setCourierEtaDraft(active.expectedDelivery);
      }
      setDashboardLoaded(true);

      // Prefetch uploaded attachments in the background for requests that have documents
      const withDocs = data.serviceRequests.filter((r) => r.documents.length > 0).slice(0, 25);
      if (withDocs.length > 0) {
        void Promise.all(
          withDocs.map(async (r) => {
            try {
              const cloudAtts = await fetchServiceAttachmentsFromCloud(r.id);
              if (cloudAtts.length > 0) {
                return { reqId: r.id, atts: cloudAtts };
              }
              const localById = await getLocalAttachments(r.id);
              const localMatch = localSubmissions.find(
                (s) => s.referenceNumber === r.referenceNumber
              );
              const localDocs =
                localById.length > 0
                  ? localById
                  : localMatch
                    ? await getLocalAttachments(localMatch.id)
                    : [];
              if (localDocs.length > 0) {
                return {
                  reqId: r.id,
                  atts: localDocs.map((a) => ({
                    id: a.id,
                    requestId: r.id,
                    slotLabel: a.slotLabel,
                    fileName: a.fileName,
                    fileType: a.fileType,
                    fileSize: a.fileSize,
                    dataUrl: a.dataUrl ?? '',
                    ownerId: r.ownerId,
                    createdAtIso: r.createdAtIso,
                  })),
                };
              }
              return null;
            } catch {
              return null;
            }
          })
        ).then((results) => {
          const updates: Record<string, ServiceAttachmentRecord[]> = {};
          for (const item of results) {
            if (item && item.atts.length > 0) {
              updates[item.reqId] = item.atts;
            }
          }
          if (Object.keys(updates).length > 0) {
            setAttachmentsByReqId((prev) => ({ ...prev, ...updates }));
          }
        });
      }
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to load desk records.',
      });
    } finally {
      setLoadingData(false);
    }
  }, [isAdmin, localSubmissions, selectedTrackingId]);

  useEffect(() => {
    if (isAdmin) {
      void loadDashboard();
    } else {
      setDashboardLoaded(false);
      autoSyncedRef.current = false;
    }
  }, [isAdmin, loadDashboard]);

  const selectedCourier = useMemo(
    () => courierShipments.find((c) => c.trackingId === selectedTrackingId) ?? null,
    [courierShipments, selectedTrackingId]
  );

  useEffect(() => {
    if (selectedCourier) {
      setCourierStatusDraft(selectedCourier.currentStatus);
      setCourierEtaDraft(selectedCourier.expectedDelivery);
    }
  }, [selectedCourier]);

  const unsyncedLocalServices = useMemo(() => {
    const cloudRefs = new Set(serviceRequests.map((r) => r.referenceNumber));
    const cloudIds = new Set(serviceRequests.map((r) => r.id));
    return localSubmissions.filter(
      (s) =>
        s.category === 'service' &&
        !cloudRefs.has(s.referenceNumber) &&
        !cloudIds.has(s.id)
    );
  }, [localSubmissions, serviceRequests]);

  const unsyncedLocalShipments = useMemo(() => {
    const cloudIds = new Set(courierShipments.map((c) => c.trackingId));
    return localShipments.filter((s) => !cloudIds.has(s.trackingId.toUpperCase()));
  }, [localShipments, courierShipments]);

  const totalUnsynced = unsyncedLocalServices.length + unsyncedLocalShipments.length;

  const filteredServices = useMemo(() => {
    const q = svcSearch.trim().toLowerCase();
    return serviceRequests.filter((r) => {
      if (svcStatusFilter !== 'ALL' && r.status !== svcStatusFilter) return false;
      if (!q) return true;
      return (
        r.referenceNumber.toLowerCase().includes(q) ||
        r.applicantName.toLowerCase().includes(q) ||
        r.mobile.toLowerCase().includes(q) ||
        r.title.toLowerCase().includes(q) ||
        r.ackNumber.toLowerCase().includes(q)
      );
    });
  }, [serviceRequests, svcSearch, svcStatusFilter]);

  const filteredCouriers = useMemo(() => {
    const q = courierSearch.trim().toLowerCase();
    return courierShipments.filter((c) => {
      if (!q) return true;
      return (
        c.trackingId.toLowerCase().includes(q) ||
        c.senderName.toLowerCase().includes(q) ||
        c.receiverName.toLowerCase().includes(q) ||
        c.destinationCity.toLowerCase().includes(q) ||
        c.destinationPin.includes(q)
      );
    });
  }, [courierShipments, courierSearch]);

  const filteredInquiries = useMemo(() => {
    const q = inqSearch.trim().toLowerCase();
    return contactInquiries.filter((i) => {
      if (inqStatusFilter !== 'ALL' && i.status !== inqStatusFilter) return false;
      if (!q) return true;
      return (
        i.name.toLowerCase().includes(q) ||
        i.mobile.toLowerCase().includes(q) ||
        i.topic.toLowerCase().includes(q) ||
        i.message.toLowerCase().includes(q)
      );
    });
  }, [contactInquiries, inqSearch, inqStatusFilter]);

  const handleGoogleLogin = async () => {
    setAuthBusy(true);
    setBanner(null);
    try {
      await onSignIn();
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Google sign-in was cancelled or failed.',
      });
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSyncLocalEntries = useCallback(async () => {
    if (!currentUser) return;
    setSavingKey('sync-local');
    setBanner(null);
    let syncedCount = 0;
    const skippedFiles: string[] = [];
    try {
      for (const sub of unsyncedLocalServices) {
        const localAttachments = await getLocalAttachments(sub.id);
        const res = await saveServiceRequestToCloud(
          {
            id: sub.id,
            referenceNumber: sub.referenceNumber,
            serviceId: sub.serviceId ?? 'new-pan',
            title: sub.title,
            applicantName: sub.applicantName,
            mobile: sub.mobile,
            summary: sub.summary,
            whatsappMessage: sub.whatsappMessage,
            documents:
              localAttachments.length > 0
                ? localAttachments.map((a) => ({
                    id: a.id,
                    slotLabel: a.slotLabel,
                    fileName: a.fileName,
                    fileType: a.fileType,
                    fileSize: a.fileSize,
                  }))
                : sub.documents,
            formEntries: sub.formEntries,
            attachments: localAttachments,
            status: 'Submitted',
          },
          currentUser
        );
        skippedFiles.push(...res.skippedOversizedDocs);
        syncedCount += 1;
      }

      for (const ship of unsyncedLocalShipments) {
        await saveCourierBookingToCloud(
          {
            shipment: ship,
            senderMobile: '8528458256',
            receiverMobile: '8528458256',
            totalAmount: 110,
            parcelContents: 'Desk Parcel',
          },
          currentUser
        );
        syncedCount += 1;
      }

      if (syncedCount > 0) {
        setBanner({
          type: 'success',
          text:
            skippedFiles.length > 0
              ? `Synced ${syncedCount} ${syncedCount === 1 ? 'record' : 'records'} to Firestore (large file(s) skipped: ${skippedFiles.join(', ')}).`
              : `Synced ${syncedCount} browser-local ${syncedCount === 1 ? 'record' : 'records'} (with PDFs & docs) to Firestore.`,
        });
        await loadDashboard();
      }
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to sync local entries.',
      });
    } finally {
      setSavingKey(null);
    }
  }, [currentUser, loadDashboard, unsyncedLocalServices, unsyncedLocalShipments]);

  // Automatically sync browser-local submissions + PDFs/docs once after dashboard loads
  useEffect(() => {
    if (
      isAdmin &&
      currentUser &&
      dashboardLoaded &&
      !loadingData &&
      !autoSyncedRef.current &&
      (unsyncedLocalServices.length > 0 || unsyncedLocalShipments.length > 0)
    ) {
      autoSyncedRef.current = true;
      void handleSyncLocalEntries();
    }
  }, [
    isAdmin,
    currentUser,
    dashboardLoaded,
    loadingData,
    unsyncedLocalServices.length,
    unsyncedLocalShipments.length,
    handleSyncLocalEntries,
  ]);

  const openPreviewModal = (att: {
    fileName: string;
    slotLabel: string;
    fileType: string;
    dataUrl: string;
  }) => {
    if (!att.dataUrl) return;
    setPreviewDoc((prev) => {
      if (prev?.blobUrl) URL.revokeObjectURL(prev.blobUrl);
      return {
        ...att,
        blobUrl: dataUrlToObjectUrl(att.dataUrl, att.fileType),
      };
    });
  };

  const closePreviewModal = () => {
    setPreviewDoc((prev) => {
      if (prev?.blobUrl) URL.revokeObjectURL(prev.blobUrl);
      return null;
    });
  };

  const loadAttachmentsForRow = async (rec: ServiceRequestRecord): Promise<UploadedDocument[]> => {
    const cached = attachmentsByReqId[rec.id];
    if (cached && cached.length > 0) {
      return cached.map((a) => ({
        id: a.id,
        slotLabel: a.slotLabel,
        fileName: a.fileName,
        fileSize: a.fileSize,
        fileType: a.fileType,
        dataUrl: a.dataUrl,
      }));
    }
    setLoadingDocsReqId(rec.id);
    try {
      const cloudAtts = await fetchServiceAttachmentsFromCloud(rec.id);
      if (cloudAtts.length > 0) {
        setAttachmentsByReqId((prev) => ({ ...prev, [rec.id]: cloudAtts }));
        return cloudAtts.map((a) => ({
          id: a.id,
          slotLabel: a.slotLabel,
          fileName: a.fileName,
          fileSize: a.fileSize,
          fileType: a.fileType,
          dataUrl: a.dataUrl,
        }));
      }
      const localById = await getLocalAttachments(rec.id);
      const localMatch = localSubmissions.find((s) => s.referenceNumber === rec.referenceNumber);
      const localAtts =
        localById.length > 0
          ? localById
          : localMatch
            ? await getLocalAttachments(localMatch.id)
            : [];
      if (localAtts.length > 0) {
        const mapped: ServiceAttachmentRecord[] = localAtts.map((a) => ({
          id: a.id,
          requestId: rec.id,
          slotLabel: a.slotLabel,
          fileName: a.fileName,
          fileType: a.fileType,
          fileSize: a.fileSize,
          dataUrl: a.dataUrl ?? '',
          ownerId: rec.ownerId,
          createdAtIso: rec.createdAtIso,
        }));
        setAttachmentsByReqId((prev) => ({ ...prev, [rec.id]: mapped }));
      }
      return localAtts;
    } catch {
      return await getLocalAttachments(rec.id);
    } finally {
      setLoadingDocsReqId(null);
    }
  };

  const handleToggleDocsDrawer = async (rec: ServiceRequestRecord) => {
    if (expandedDocsReqId === rec.id) {
      setExpandedDocsReqId(null);
      return;
    }
    setExpandedDocsReqId(rec.id);
    await loadAttachmentsForRow(rec);
  };

  const handleUploadAttachmentToRow = async (
    rec: ServiceRequestRecord,
    file: File
  ) => {
    if (!currentUser) return;
    setSavingKey(`upload-doc-${rec.id}`);
    setBanner(null);
    try {
      const slotLabel = (rowDocSlotLabel[rec.id] || 'Desk PDF / Document').trim();
      const processed = await prepareUploadedDocument(`adm-${Date.now()}`, slotLabel, file);
      const nextDocsMeta = await addAttachmentToServiceRequestAdmin(
        rec.id,
        rec.documents,
        processed,
        currentUser
      );
      const optimisticRecord: ServiceAttachmentRecord = {
        id: processed.id,
        requestId: rec.id,
        slotLabel: processed.slotLabel,
        fileName: processed.fileName,
        fileType: processed.fileType,
        fileSize: processed.fileSize,
        dataUrl: processed.dataUrl ?? '',
        ownerId: currentUser.uid,
        createdAtIso: new Date().toISOString(),
      };
      setAttachmentsByReqId((prev) => ({
        ...prev,
        [rec.id]: [
          ...(prev[rec.id] ?? []).filter((x) => x.id !== optimisticRecord.id),
          optimisticRecord,
        ],
      }));
      setServiceRequests((prev) =>
        prev.map((row) => (row.id === rec.id ? { ...row, documents: nextDocsMeta } : row))
      );
      setExpandedDocsReqId(rec.id);
      setBanner({
        type: 'success',
        text: `Uploaded & saved "${processed.fileName}" under ${rec.referenceNumber}.`,
      });
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to upload document.',
      });
    } finally {
      setSavingKey(null);
    }
  };

  const handleDeleteAttachmentFromRow = async (
    rec: ServiceRequestRecord,
    attId: string,
    fileName: string
  ) => {
    setSavingKey(`del-att-${attId}`);
    setBanner(null);
    try {
      const remainingDocs = rec.documents.filter((d) => d.id !== attId);
      await deleteAttachmentFromServiceRequestAdmin(rec.id, attId, remainingDocs);
      const refreshed = await fetchServiceAttachmentsFromCloud(rec.id);
      setAttachmentsByReqId((prev) => ({ ...prev, [rec.id]: refreshed }));
      setServiceRequests((prev) =>
        prev.map((row) => (row.id === rec.id ? { ...row, documents: remainingDocs } : row))
      );
      setBanner({ type: 'success', text: `Removed attachment "${fileName}".` });
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to remove attachment.',
      });
    } finally {
      setSavingKey(null);
    }
  };

  const buildAdminPrintableInput = async (
    rec: ServiceRequestRecord
  ): Promise<PrintablePdfInput> => {
    const atts = await loadAttachmentsForRow(rec);
    const localMatch = localSubmissions.find((s) => s.referenceNumber === rec.referenceNumber);
    const entries =
      rec.formEntries && rec.formEntries.length > 0 ? rec.formEntries : localMatch?.formEntries;
    return {
      referenceNumber: rec.referenceNumber,
      title: rec.title,
      applicantName: rec.applicantName,
      mobile: rec.mobile,
      status: rec.status,
      createdAt: rec.createdAtIso,
      ackNumber: rec.ackNumber,
      adminNotes: rec.adminNotes,
      summary: rec.summary,
      formEntries: entries,
      documents: atts.length > 0 ? atts : rec.documents,
    };
  };

  const handleCreateWalkInService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    if (!newSvcName.trim() || newSvcMobile.trim().length < 6) {
      setBanner({
        type: 'error',
        text: 'Please enter applicant name and a valid mobile number.',
      });
      return;
    }

    const svcDef = ONLINE_SERVICES.find((s) => s.id === newSvcId) ?? ONLINE_SERVICES[0];
    const refNo = `PE-DESK-${Math.floor(1000 + Math.random() * 9000)}`;
    setSavingKey('add-svc');
    setBanner(null);
    try {
      const docsMeta: ServiceDocumentMeta[] = walkAttachments.map((a) => ({
        id: a.id,
        slotLabel: a.slotLabel,
        fileName: a.fileName,
        fileType: a.fileType,
        fileSize: a.fileSize,
      }));
      const res = await saveServiceRequestToCloud(
        {
          id: `svc-${Date.now()}`,
          referenceNumber: refNo,
          serviceId: newSvcId,
          title: `${svcDef.title} (${svcDef.formCode})`,
          applicantName: newSvcName.trim(),
          mobile: newSvcMobile.trim(),
          summary: newSvcSummary.trim() || 'Counter walk-in application logged by Admin.',
          whatsappMessage: `Priyanshu Enterprises Application ${refNo} (${svcDef.title}) for ${newSvcName.trim()}.`,
          documents: docsMeta,
          formEntries: [
            { label: 'Service', value: `${svcDef.title} (${svcDef.formCode})` },
            { label: 'Applicant Name', value: newSvcName.trim() },
            { label: 'Mobile Number', value: newSvcMobile.trim() },
            { label: 'Portal Ack Number', value: newSvcAck.trim() || 'Pending' },
            {
              label: 'Desk Remarks',
              value: newSvcSummary.trim() || 'Counter walk-in application logged by Admin.',
            },
          ],
          attachments: walkAttachments,
          status: newSvcStatus,
          ackNumber: newSvcAck.trim(),
          adminNotes: 'Logged at counter desk.',
        },
        currentUser
      );
      const savedAttachments = [...walkAttachments];
      setNewSvcName('');
      setNewSvcMobile('');
      setNewSvcSummary('');
      setNewSvcAck('');
      setWalkAttachments([]);
      setShowAddSvc(false);
      if (savedAttachments.length > 0) {
        setAttachmentsByReqId((prev) => ({
          ...prev,
          [res.id]: savedAttachments.map((a) => ({
            id: a.id,
            requestId: res.id,
            slotLabel: a.slotLabel,
            fileName: a.fileName,
            fileType: a.fileType,
            fileSize: a.fileSize,
            dataUrl: a.dataUrl ?? '',
            ownerId: res.ownerId,
            createdAtIso: res.createdAtIso,
          })),
        }));
        setExpandedDocsReqId(res.id);
      }
      setBanner({
        type: 'success',
        text:
          res.skippedOversizedDocs.length > 0
            ? `Walk-in application ${refNo} created (large file(s) skipped: ${res.skippedOversizedDocs.join(', ')}).`
            : `Walk-in application ${refNo} & ${docsMeta.length} attachment(s) saved to Desk.`,
      });
      await loadDashboard();
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not create walk-in application.',
      });
    } finally {
      setSavingKey(null);
    }
  };

  const handleSaveServiceRow = async (id: string, refNo: string) => {
    const draft = svcEdits[id];
    if (!draft) return;
    setSavingKey(`svc-${id}`);
    setBanner(null);
    try {
      await updateServiceRequestAdmin(id, draft);
      setBanner({ type: 'success', text: `Updated ${refNo} status to "${draft.status}".` });
      await loadDashboard();
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Update failed.',
      });
    } finally {
      setSavingKey(null);
    }
  };

  const handleDeleteServiceRow = async (id: string, refNo: string) => {
    setSavingKey(`del-svc-${id}`);
    setBanner(null);
    try {
      await deleteServiceRequestAdmin(id);
      setConfirmDeleteKey(null);
      setBanner({ type: 'success', text: `Deleted application ${refNo}.` });
      await loadDashboard();
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Delete failed.',
      });
    } finally {
      setSavingKey(null);
    }
  };

  const handleCreateWalkInCourier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    if (!walkSenderName.trim() || !walkReceiverName.trim() || !walkDestCity.trim()) {
      setBanner({
        type: 'error',
        text: 'Sender, receiver, and destination city are required.',
      });
      return;
    }

    const rate = calculateCourierRate(
      walkCourierSvc,
      walkWeight || 250,
      walkCourierZone,
      courierRates
    );
    const trackingId = walkCustomTracking.trim()
      ? sanitizeTrackingId(walkCustomTracking)
      : `PE${Math.floor(10000000 + Math.random() * 89999999)}IN`;
    const pin = sanitizePin(walkDestPin);
    const nowLabel = new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    const shipment: CourierShipment = {
      trackingId,
      carrier: rate.carrierBadge,
      serviceName: rate.serviceLabel,
      senderName: walkSenderName.trim(),
      receiverName: walkReceiverName.trim(),
      originCity: 'Prayagraj, UP (211002)',
      destinationCity: `${walkDestCity.trim()} (${pin})`,
      destinationPin: pin,
      weightGrams: Math.max(10, Number(walkWeight) || 250),
      bookedDate: nowLabel,
      expectedDelivery: rate.deliveryEta,
      currentStatus: 'Booked',
      milestones: [
        {
          timestamp: `${nowLabel}, Counter`,
          location: 'Priyanshu Enterprises Desk, University Road, Prayagraj',
          status: 'Consignment Booked',
          detail: `Booked (${walkWeight}g · ${walkContents.trim() || 'Parcel'}) · Charge Rs. ${rate.totalAmount}`,
          completed: true,
        },
      ],
    };

    setSavingKey('add-courier');
    setBanner(null);
    try {
      await saveCourierBookingToCloud(
        {
          shipment,
          senderMobile: sanitizeMobile(walkSenderMobile),
          receiverMobile: sanitizeMobile(walkReceiverMobile),
          totalAmount: rate.totalAmount,
          parcelContents: walkContents.trim() || 'Official Documents',
        },
        currentUser
      );
      setWalkCustomTracking('');
      setWalkSenderName('');
      setWalkSenderMobile('');
      setWalkReceiverName('');
      setWalkReceiverMobile('');
      setWalkDestCity('');
      setWalkDestPin('');
      setShowAddCourier(false);
      setSelectedTrackingId(trackingId);
      setBanner({
        type: 'success',
        text: `Consignment ${trackingId} booked & published to live public tracker.`,
      });
      await loadDashboard();
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not book consignment.',
      });
    } finally {
      setSavingKey(null);
    }
  };

  const handleSaveCourierStatus = async (appendMilestone: boolean) => {
    if (!selectedCourier) return;
    setSavingKey(`courier-${selectedCourier.trackingId}`);
    setBanner(null);

    const nextMilestones = [...selectedCourier.milestones];
    if (appendMilestone) {
      const nowLabel = new Date().toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      });
      nextMilestones.push({
        timestamp: nowLabel,
        location: milestoneLocation.trim() || 'Prayagraj Transit Hub',
        status: milestoneStatus.trim() || courierStatusDraft,
        detail: milestoneDetail.trim() || `Parcel updated to ${courierStatusDraft}.`,
        completed: true,
      });
    }

    try {
      await updateCourierTrackingAdmin(selectedCourier.trackingId, {
        currentStatus: courierStatusDraft,
        expectedDelivery: courierEtaDraft,
        milestones: nextMilestones,
      });
      if (appendMilestone) {
        setMilestoneDetail('');
      }
      setBanner({
        type: 'success',
        text: appendMilestone
          ? `Added scan milestone & synced public tracking for ${selectedCourier.trackingId}.`
          : `Updated tracking status for ${selectedCourier.trackingId}.`,
      });
      await loadDashboard();
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to update tracking.',
      });
    } finally {
      setSavingKey(null);
    }
  };

  const handleDeleteCourier = async (trackingId: string) => {
    setSavingKey(`del-courier-${trackingId}`);
    setBanner(null);
    try {
      await deleteCourierShipmentAdmin(trackingId);
      setConfirmDeleteKey(null);
      if (selectedTrackingId === trackingId) setSelectedTrackingId('');
      setBanner({ type: 'success', text: `Deleted consignment ${trackingId}.` });
      await loadDashboard();
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to delete consignment.',
      });
    } finally {
      setSavingKey(null);
    }
  };

  const handleSaveInquiry = async (id: string) => {
    const draft = inqEdits[id];
    if (!draft) return;
    setSavingKey(`inq-${id}`);
    setBanner(null);
    try {
      await updateContactInquiryAdmin(id, draft);
      setBanner({ type: 'success', text: `Inquiry status updated to "${draft.status}".` });
      await loadDashboard();
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to update inquiry.',
      });
    } finally {
      setSavingKey(null);
    }
  };

  const handleDeleteInquiry = async (id: string) => {
    setSavingKey(`del-inq-${id}`);
    setBanner(null);
    try {
      await deleteContactInquiryAdmin(id);
      setConfirmDeleteKey(null);
      setBanner({ type: 'success', text: 'Inquiry deleted.' });
      await loadDashboard();
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to delete inquiry.',
      });
    } finally {
      setSavingKey(null);
    }
  };

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    if (!staffUid.trim() || !staffEmail.trim()) {
      setBanner({ type: 'error', text: 'Firebase UID and Email are required to authorize staff.' });
      return;
    }
    setSavingKey('add-staff');
    setBanner(null);
    try {
      await addAdminStaffMember(
        {
          uid: staffUid.trim(),
          email: staffEmail.trim(),
          displayName: staffName.trim() || staffEmail.split('@')[0] || 'Desk Staff',
          role: staffRole,
        },
        currentUser.uid
      );
      setStaffUid('');
      setStaffEmail('');
      setStaffName('');
      setBanner({ type: 'success', text: 'Desk staff authorization added.' });
      await loadDashboard();
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not authorize staff.',
      });
    } finally {
      setSavingKey(null);
    }
  };

  const handleRemoveStaff = async (uid: string) => {
    setSavingKey(`del-staff-${uid}`);
    setBanner(null);
    try {
      await removeAdminStaffMember(uid);
      setConfirmDeleteKey(null);
      setBanner({ type: 'success', text: 'Staff access revoked.' });
      await loadDashboard();
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not revoke staff access.',
      });
    } finally {
      setSavingKey(null);
    }
  };

  const copyUid = async (uid: string) => {
    try {
      await navigator.clipboard.writeText(uid);
      setCopiedUid(true);
      setTimeout(() => setCopiedUid(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const updateCourierSlabPrice = (
    serviceType: CourierServiceType,
    field: keyof CourierRateRow['ratesByWeight'],
    rawValue: string
  ) => {
    const parsed = Number(rawValue);
    const safeNum = Number.isFinite(parsed) ? Math.max(0, Math.round(parsed)) : 0;
    setRateDrafts((prev) =>
      prev.map((row) =>
        row.serviceType === serviceType
          ? {
              ...row,
              ratesByWeight: {
                ...row.ratesByWeight,
                [field]: safeNum,
              },
            }
          : row
      )
    );
  };

  const updateCourierZoneMultiplier = (
    serviceType: CourierServiceType,
    zone: CourierZone,
    rawValue: string
  ) => {
    const parsed = Number(rawValue);
    const safeVal = Number.isFinite(parsed) ? Math.max(0.1, Math.min(10, parsed)) : 1;
    setRateDrafts((prev) =>
      prev.map((row) =>
        row.serviceType === serviceType
          ? {
              ...row,
              zoneMultipliers: {
                ...row.zoneMultipliers,
                [zone]: safeVal,
              },
            }
          : row
      )
    );
  };

  const updateCourierMeta = (
    serviceType: CourierServiceType,
    field: 'serviceLabel' | 'carrierBadge' | 'deliveryEta',
    value: string
  ) => {
    setRateDrafts((prev) =>
      prev.map((row) =>
        row.serviceType === serviceType
          ? {
              ...row,
              [field]: value,
            }
          : row
      )
    );
  };

  const updateServiceFeeField = (
    serviceId: OnlineServiceId,
    field: 'govtAndServiceFee' | 'processingTime',
    value: string
  ) => {
    setFeeDrafts((prev) =>
      prev.map((item) => (item.id === serviceId ? { ...item, [field]: value } : item))
    );
  };

  const handleSaveAllRates = async () => {
    if (!currentUser) return;
    setSavingKey('save-rates');
    setBanner(null);
    try {
      const saved = await savePortalRatesAdmin(
        {
          courierRates: rateDrafts,
          serviceFees: feeDrafts,
        },
        currentUser
      );
      onRatesSaved(saved.courierRates, saved.serviceFees, saved.updatedAtIso);
      setBanner({
        type: 'success',
        text: 'Courier Rate List & Online Service Fees updated live for all visitors.',
      });
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not save rates.',
      });
    } finally {
      setSavingKey(null);
    }
  };

  const handleResetDefaultRates = async () => {
    if (!currentUser) return;
    const defaultCourier = sanitizeCourierRates(COURIER_RATE_MATRIX);
    const defaultFees: ServiceFeeConfig[] = ONLINE_SERVICES.map((s) => ({
      id: s.id,
      govtAndServiceFee: s.govtAndServiceFee,
      processingTime: s.processingTime,
    }));
    setSavingKey('reset-rates');
    setBanner(null);
    try {
      const saved = await savePortalRatesAdmin(
        {
          courierRates: defaultCourier,
          serviceFees: defaultFees,
        },
        currentUser
      );
      setRateDrafts(saved.courierRates);
      setFeeDrafts(saved.serviceFees);
      setConfirmResetRates(false);
      onRatesSaved(saved.courierRates, saved.serviceFees, saved.updatedAtIso);
      setBanner({
        type: 'success',
        text: 'Restored official default Courier Rates & Service Fees.',
      });
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not reset rates.',
      });
    } finally {
      setSavingKey(null);
    }
  };

  // Loading state while auth initializes
  if (!authReady || checkingAdmin) {
    return (
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
          <RefreshCw className="w-6 h-6 text-blue-900 animate-spin mx-auto" />
          <h1 className="font-display text-lg font-bold text-slate-900">
            Checking Desk Authorization
          </h1>
          <p className="text-sm text-slate-600">
            Verifying Google sign-in session for Priyanshu Enterprises Admin Panel...
          </p>
        </div>
      </main>
    );
  }

  // Unauthenticated sign-in gate
  if (!currentUser) {
    return (
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-10 space-y-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-blue-900 text-white flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <p className="text-xs font-semibold text-blue-900 tracking-wide">
                Priyanshu Enterprises · Counter Desk Portal
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                Admin Panel Sign-In
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed">
                Sign in with the authorized owner Google account (
                <span className="font-mono font-semibold text-slate-800">
                  {PRIMARY_ADMIN_EMAIL}
                </span>
                ) or a registered desk staff account to manage PAN/ITR/GST applications, courier
                tracking milestones, and customer inquiries.
              </p>
            </div>
          </div>

          {banner && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
              {banner.text}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="border border-slate-200 rounded-xl p-3.5 bg-slate-50/70 space-y-1">
              <p className="font-semibold text-slate-900">Online Service Desk</p>
              <p className="text-slate-600">
                Update PAN Form 93, CR-01, ITR &amp; GST statuses and record Ack Numbers.
              </p>
            </div>
            <div className="border border-slate-200 rounded-xl p-3.5 bg-slate-50/70 space-y-1">
              <p className="font-semibold text-slate-900">Live Courier Tracking</p>
              <p className="text-slate-600">
                Book walk-in consignments and push live scan milestones to the public tracker.
              </p>
            </div>
            <div className="border border-slate-200 rounded-xl p-3.5 bg-slate-50/70 space-y-1">
              <p className="font-semibold text-slate-900">WhatsApp &amp; Inquiries</p>
              <p className="text-slate-600">
                Review customer questions and send 1-click WhatsApp status updates.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              disabled={authBusy}
              onClick={handleGoogleLogin}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-blue-900 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer min-h-[44px]"
            >
              <LogIn className="w-4 h-4" />
              <span>{authBusy ? 'Opening Google Sign-In...' : 'Sign in with Google'}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="px-4 py-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium cursor-pointer min-h-[44px]"
            >
              Return to Website
            </button>
          </div>
        </div>
      </main>
    );
  }

  // Signed in, but not an authorized admin
  if (!isAdmin) {
    return (
      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <div className="bg-white border border-amber-300 rounded-2xl p-6 sm:p-8 space-y-5">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-amber-800">Access Restricted</p>
            <h1 className="font-display text-2xl font-bold text-slate-900">
              Account Not Authorized for Desk Admin
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              You are signed in as{' '}
              <span className="font-mono font-semibold text-slate-900">
                {currentUser.email || 'Unknown Account'}
              </span>
              . Only <span className="font-mono font-semibold">{PRIMARY_ADMIN_EMAIL}</span> or
              staff UIDs added inside the Desk Staff tab can access customer records.
            </p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs text-slate-500">Your Firebase UID (for staff authorization)</p>
              <p className="font-mono text-xs font-semibold text-slate-900 mt-0.5 break-all">
                {currentUser.uid}
              </p>
            </div>
            <button
              type="button"
              onClick={() => copyUid(currentUser.uid)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>{copiedUid ? 'Copied UID' : 'Copy UID'}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void onSignOut()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out &amp; Switch Account</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="px-4 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium cursor-pointer"
            >
              Back to Home
            </button>
          </div>
        </div>
      </main>
    );
  }

  const pendingServiceCount = serviceRequests.filter(
    (s) => s.status !== 'Completed'
  ).length;
  const activeCourierCount = courierShipments.filter(
    (c) => c.currentStatus !== 'Delivered'
  ).length;
  const openInquiryCount = contactInquiries.filter((i) => i.status === 'New').length;

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Top Admin Header */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" />
              Admin Desk Active
            </span>
            <span className="font-mono text-slate-600">{currentUser.email}</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Priyanshu Enterprises — Admin Panel
          </h1>
          <p className="text-xs sm:text-sm text-slate-600">
            University Road, Near Prayag Pustak Bhawan, Prayagraj 211002 · Manage Applications,
            Courier Scans &amp; Inquiries
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {totalUnsynced > 0 && (
            <button
              type="button"
              disabled={savingKey === 'sync-local'}
              onClick={() => void handleSyncLocalEntries()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold cursor-pointer min-h-[40px]"
            >
              <UploadCloud className="w-4 h-4" />
              <span>
                {savingKey === 'sync-local'
                  ? 'Syncing...'
                  : `Sync Local Entries (${totalUnsynced})`}
              </span>
            </button>
          )}
          <button
            type="button"
            disabled={loadingData}
            onClick={() => void loadDashboard()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold cursor-pointer min-h-[40px]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => void onSignOut()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer min-h-[40px]"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </section>

      {banner && (
        <div
          role="status"
          className={`rounded-xl border px-4 py-3 text-xs sm:text-sm flex items-center justify-between gap-4 ${
            banner.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-900'
          }`}
        >
          <span>{banner.text}</span>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="text-xs font-semibold underline cursor-pointer shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* KPI Summary Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
          <p className="text-xs text-slate-500 font-medium">Service Applications</p>
          <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {serviceRequests.length}
          </p>
          <p className="text-xs text-blue-900 font-medium">
            {pendingServiceCount} active / pending
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
          <p className="text-xs text-slate-500 font-medium">Courier Consignments</p>
          <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {courierShipments.length}
          </p>
          <p className="text-xs text-red-700 font-medium">
            {activeCourierCount} in transit / booked
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
          <p className="text-xs text-slate-500 font-medium">Contact Inquiries</p>
          <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {contactInquiries.length}
          </p>
          <p className="text-xs text-amber-800 font-medium">{openInquiryCount} new unread</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
          <p className="text-xs text-slate-500 font-medium">Authorized Desk Staff</p>
          <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {admins.length + 1}
          </p>
          <p className="text-xs text-emerald-800 font-medium">Owner + {admins.length} staff</p>
        </div>
      </section>

      {/* Admin Tabs */}
      <nav aria-label="Admin Sections" className="flex flex-wrap gap-2">
        {(
          [
            { id: 'services', label: `Service Applications (${serviceRequests.length})` },
            { id: 'courier', label: `Courier & Live Tracking (${courierShipments.length})` },
            { id: 'rates', label: 'Edit Rates & Fees' },
            { id: 'inquiries', label: `Contact Inquiries (${contactInquiries.length})` },
            { id: 'staff', label: `Desk Access & Staff (${admins.length + 1})` },
          ] as { id: AdminTab; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold border transition-colors cursor-pointer min-h-[42px] ${
              activeTab === tab.id
                ? 'bg-blue-900 text-white border-blue-900'
                : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      {/* TAB 1: SERVICE APPLICATIONS */}
      {activeTab === 'services' && (
        <section className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-col sm:flex-row gap-3 flex-1">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={svcSearch}
                  onChange={(e) => setSvcSearch(e.target.value)}
                  placeholder="Search Ref No, Name, Mobile, Ack..."
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-900"
                />
              </div>
              <select
                value={svcStatusFilter}
                onChange={(e) => setSvcStatusFilter(e.target.value)}
                aria-label="Filter applications by status"
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="ALL">All Statuses</option>
                {SERVICE_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setShowAddSvc((p) => !p)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-900 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer min-h-[40px]"
            >
              <Plus className="w-4 h-4" />
              <span>{showAddSvc ? 'Close Walk-In Form' : 'Add Walk-In Application'}</span>
            </button>
          </div>

          {showAddSvc && (
            <form
              onSubmit={(e) => void handleCreateWalkInService(e)}
              className="bg-white border border-blue-200 rounded-xl p-5 space-y-4"
            >
              <h2 className="font-display text-base font-bold text-slate-900">
                Log Counter / Walk-In Service Application
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Service</label>
                  <select
                    value={newSvcId}
                    onChange={(e) => setNewSvcId(e.target.value as OnlineServiceId)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {ONLINE_SERVICES.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.shortTitle} ({s.formCode})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Applicant Name *
                  </label>
                  <input
                    type="text"
                    value={newSvcName}
                    onChange={(e) => setNewSvcName(e.target.value)}
                    placeholder="Full name"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Mobile Number *
                  </label>
                  <input
                    type="tel"
                    maxLength={10}
                    value={newSvcMobile}
                    onChange={(e) => setNewSvcMobile(e.target.value)}
                    placeholder="10-digit mobile"
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Initial Status
                  </label>
                  <select
                    value={newSvcStatus}
                    onChange={(e) => setNewSvcStatus(e.target.value as ServiceRequestStatus)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {SERVICE_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Summary / Notes
                  </label>
                  <input
                    type="text"
                    value={newSvcSummary}
                    onChange={(e) => setNewSvcSummary(e.target.value)}
                    placeholder="e.g. Aadhaar verified, photo scanned at counter"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Portal Ack Number (Optional)
                  </label>
                  <input
                    type="text"
                    value={newSvcAck}
                    onChange={(e) => setNewSvcAck(e.target.value)}
                    placeholder="e.g. NSDL-88123456"
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div className="border border-slate-200 rounded-lg p-3.5 bg-slate-50/70 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-slate-800">
                      Attach PDF / Supporting Documents (Optional, up to 3.5 MB per file)
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Images are automatically compressed; PDFs are stored directly in Firestore attachments.
                    </p>
                  </div>
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-blue-900/30 bg-white hover:bg-blue-50 text-blue-900 text-xs font-semibold cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Add PDF / Image</span>
                    <input
                      type="file"
                      accept=".pdf,image/*"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        e.target.value = '';
                        if (!f) return;
                        try {
                          const docItem = await prepareUploadedDocument(
                            `walk-${Date.now()}`,
                            'Desk Uploaded Document',
                            f
                          );
                          setWalkAttachments((prev) => [...prev.slice(0, 9), docItem]);
                        } catch (err) {
                          setBanner({
                            type: 'error',
                            text: err instanceof Error ? err.message : 'Could not read selected file.',
                          });
                        }
                      }}
                      className="sr-only"
                    />
                  </label>
                </div>

                {walkAttachments.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {walkAttachments.map((att) => (
                      <span
                        key={att.id}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border border-slate-300 text-xs text-slate-800"
                      >
                        <FileText className="w-3.5 h-3.5 text-red-700" />
                        <span className="truncate max-w-[180px]">{att.fileName}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setWalkAttachments((prev) => prev.filter((p) => p.id !== att.id))
                          }
                          aria-label={`Remove ${att.fileName}`}
                          className="text-slate-400 hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={savingKey === 'add-svc'}
                className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
              >
                {savingKey === 'add-svc' ? 'Saving...' : 'Save Application & Documents'}
              </button>
            </form>
          )}

          {filteredServices.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
              No service applications match this filter yet.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredServices.map((rec) => {
                const draft = svcEdits[rec.id] ?? {
                  status: rec.status,
                  ackNumber: rec.ackNumber,
                  adminNotes: rec.adminNotes,
                };
                const waText = [
                  `*PRIYANSHU ENTERPRISES — APPLICATION UPDATE*`,
                  `Reference: ${rec.referenceNumber}`,
                  `Service: ${rec.title}`,
                  `Applicant: ${rec.applicantName}`,
                  `Current Status: ${draft.status}`,
                  draft.ackNumber ? `Portal Ack No: ${draft.ackNumber}` : '',
                  draft.adminNotes ? `Note: ${draft.adminNotes}` : '',
                  `Office: University Road, Prayagraj 211002`,
                ]
                  .filter(Boolean)
                  .join('\n');

                return (
                  <div
                    key={rec.id}
                    className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold text-blue-900">
                            {rec.referenceNumber}
                          </span>
                          <span
                            className={`text-xs font-semibold px-2 py-0.5 rounded border ${statusBadgeTone(
                              rec.status
                            )}`}
                          >
                            {rec.status}
                          </span>
                          <span className="text-xs text-slate-500 font-mono">
                            {new Date(rec.createdAtIso).toLocaleDateString('en-IN')}
                          </span>
                        </div>
                        <h3 className="text-base font-bold text-slate-900">{rec.title}</h3>
                        <p className="text-xs text-slate-600">
                          Applicant: <span className="font-semibold">{rec.applicantName}</span> ·{' '}
                          <span className="font-mono">{rec.mobile}</span>
                          {rec.ownerEmail ? ` · ${rec.ownerEmail}` : ''}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            const sheet = await buildAdminPrintableInput(rec);
                            setPrintSheetData(sheet);
                            setTimeout(() => window.print(), 120);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-700 hover:bg-red-800 text-white text-xs font-semibold cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>Print</span>
                        </button>

                        <button
                          type="button"
                          onClick={async () => {
                            const sheet = await buildAdminPrintableInput(rec);
                            downloadApplicationPdf(sheet);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-900 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>PDF</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => void handleToggleDocsDrawer(rec)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold cursor-pointer"
                        >
                          <FolderOpen className="w-3.5 h-3.5 text-red-700" />
                          <span>Docs &amp; PDF ({rec.documents.length})</span>
                        </button>

                        <a
                          href={buildWhatsAppUrl(rec.mobile, waText)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>WhatsApp</span>
                        </a>

                        {confirmDeleteKey === `svc-${rec.id}` ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => void handleDeleteServiceRow(rec.id, rec.referenceNumber)}
                              className="px-2.5 py-1.5 rounded-lg bg-red-700 text-white text-xs font-semibold cursor-pointer"
                            >
                              Confirm Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteKey(null)}
                              className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-700 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteKey(`svc-${rec.id}`)}
                            aria-label={`Delete ${rec.referenceNumber}`}
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-red-700 hover:border-red-200 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    {rec.summary && (
                      <p className="text-xs text-slate-700 bg-slate-50 border border-slate-100 rounded-lg px-3 py-2">
                        {rec.summary}
                      </p>
                    )}

                    {/* Always-visible compact strip for uploaded docs */}
                    {((attachmentsByReqId[rec.id] ?? []).length > 0 || rec.documents.length > 0) &&
                      expandedDocsReqId !== rec.id && (
                        <div className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wide">
                              Uploaded Docs ({(attachmentsByReqId[rec.id] ?? []).length || rec.documents.length}):
                            </span>
                            {(attachmentsByReqId[rec.id] ?? []).length > 0 ? (
                              (attachmentsByReqId[rec.id] ?? []).map((att) => (
                                <div
                                  key={att.id}
                                  className="inline-flex items-center gap-1.5 bg-white border border-slate-300 rounded-md px-2.5 py-1 text-xs"
                                >
                                  <FileText className="w-3.5 h-3.5 text-red-700 shrink-0" />
                                  <span className="font-medium text-slate-800 max-w-[160px] truncate">
                                    {att.fileName}
                                  </span>
                                  {att.dataUrl && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => openPreviewModal(att)}
                                        aria-label={`View ${att.fileName}`}
                                        className="p-1 rounded hover:bg-slate-100 text-slate-700 cursor-pointer"
                                        title="View Document"
                                      >
                                        <Eye className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          downloadDataUrlFile(att.dataUrl, att.fileName, att.fileType)
                                        }
                                        aria-label={`Download ${att.fileName}`}
                                        className="p-1 rounded bg-blue-50 hover:bg-blue-100 text-blue-900 cursor-pointer"
                                        title="Download File"
                                      >
                                        <Download className="w-3.5 h-3.5" />
                                      </button>
                                    </>
                                  )}
                                </div>
                              ))
                            ) : (
                              <span className="text-xs text-slate-600">
                                {rec.documents.map((d) => d.fileName).join(', ')}
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => void handleToggleDocsDrawer(rec)}
                            className="text-xs font-semibold text-blue-900 hover:underline cursor-pointer"
                          >
                            Manage / Upload Docs
                          </button>
                        </div>
                      )}

                    {expandedDocsReqId === rec.id && (
                      <div className="border border-blue-200 bg-blue-50/40 rounded-xl p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <p className="text-xs font-bold text-slate-900">
                            Saved Application Form Data &amp; Uploaded PDF / Documents
                          </p>
                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              type="text"
                              value={rowDocSlotLabel[rec.id] ?? ''}
                              onChange={(e) =>
                                setRowDocSlotLabel((prev) => ({
                                  ...prev,
                                  [rec.id]: e.target.value,
                                }))
                              }
                              placeholder="Doc Label (e.g. Receipt PDF)"
                              className="px-2.5 py-1 text-xs border border-slate-300 rounded bg-white w-44"
                            />
                            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-900 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer">
                              <Upload className="w-3.5 h-3.5" />
                              <span>
                                {savingKey === `upload-doc-${rec.id}`
                                  ? 'Uploading...'
                                  : 'Upload PDF / Doc'}
                              </span>
                              <input
                                type="file"
                                accept=".pdf,image/*"
                                disabled={savingKey === `upload-doc-${rec.id}`}
                                onChange={(e) => {
                                  const f = e.target.files?.[0];
                                  e.target.value = '';
                                  if (f) void handleUploadAttachmentToRow(rec, f);
                                }}
                                className="sr-only"
                              />
                            </label>
                          </div>
                        </div>

                        {rec.formEntries && rec.formEntries.length > 0 && (
                          <div className="bg-white border border-slate-200 rounded-lg p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
                            {rec.formEntries.map((entry, idx) => (
                              <div key={`${entry.label}-${idx}`} className="truncate">
                                <span className="text-slate-500 font-medium">{entry.label}: </span>
                                <span className="font-semibold text-slate-900">{entry.value}</span>
                              </div>
                            ))}
                          </div>
                        )}

                        {loadingDocsReqId === rec.id ? (
                          <p className="text-xs text-slate-600">Loading saved PDFs &amp; documents...</p>
                        ) : (attachmentsByReqId[rec.id] ?? []).length === 0 ? (
                          <p className="text-xs text-slate-600">
                            {rec.documents.length > 0
                              ? `Metadata logged (${rec.documents.map((d) => d.fileName).join(', ')}). Upload PDF/Image above to store file in cloud.`
                              : 'No PDF or documents attached yet. Use "Upload PDF / Doc" above to save files to this record.'}
                          </p>
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                            {(attachmentsByReqId[rec.id] ?? []).map((att) => {
                              const isImage = att.fileType.startsWith('image/');
                              return (
                                <div
                                  key={att.id}
                                  className="bg-white border border-slate-200 rounded-lg p-3 flex items-center justify-between gap-2.5"
                                >
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    {isImage && att.dataUrl ? (
                                      <img
                                        src={att.dataUrl}
                                        alt={att.fileName}
                                        className="w-10 h-10 object-cover rounded border border-slate-200 shrink-0"
                                      />
                                    ) : (
                                      <FileText className="w-6 h-6 text-red-700 shrink-0" />
                                    )}
                                    <div className="min-w-0">
                                      <p className="text-xs font-bold text-slate-900 truncate">
                                        {att.slotLabel}
                                      </p>
                                      <p className="text-[11px] font-mono text-slate-600 truncate">
                                        {att.fileName}
                                      </p>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-1 shrink-0">
                                    {att.dataUrl && (
                                      <>
                                        <button
                                          type="button"
                                          onClick={() => openPreviewModal(att)}
                                          aria-label={`View ${att.fileName}`}
                                          title="View Document"
                                          className="p-1.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-800 cursor-pointer"
                                        >
                                          <Eye className="w-3.5 h-3.5" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            downloadDataUrlFile(
                                              att.dataUrl,
                                              att.fileName,
                                              att.fileType
                                            )
                                          }
                                          aria-label={`Download ${att.fileName}`}
                                          title="Download File"
                                          className="p-1.5 rounded bg-blue-50 hover:bg-blue-100 text-blue-900 cursor-pointer"
                                        >
                                          <Download className="w-3.5 h-3.5" />
                                        </button>
                                      </>
                                    )}
                                    <button
                                      type="button"
                                      disabled={savingKey === `del-att-${att.id}`}
                                      onClick={() =>
                                        void handleDeleteAttachmentFromRow(
                                          rec,
                                          att.id,
                                          att.fileName
                                        )
                                      }
                                      aria-label={`Remove ${att.fileName}`}
                                      className="p-1.5 rounded text-slate-400 hover:text-red-700 hover:bg-red-50 cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-2 border-t border-slate-100 items-end">
                      <div className="md:col-span-3">
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Application Status
                        </label>
                        <select
                          value={draft.status}
                          onChange={(e) =>
                            setSvcEdits((prev) => ({
                              ...prev,
                              [rec.id]: {
                                ...draft,
                                status: e.target.value as ServiceRequestStatus,
                              },
                            }))
                          }
                          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                        >
                          {SERVICE_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="md:col-span-3">
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Portal Ack / Receipt No.
                        </label>
                        <input
                          type="text"
                          value={draft.ackNumber}
                          onChange={(e) =>
                            setSvcEdits((prev) => ({
                              ...prev,
                              [rec.id]: { ...draft, ackNumber: e.target.value },
                            }))
                          }
                          placeholder="e.g. NSDL-109283"
                          className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                        />
                      </div>

                      <div className="md:col-span-4">
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Desk / Admin Notes
                        </label>
                        <input
                          type="text"
                          value={draft.adminNotes}
                          onChange={(e) =>
                            setSvcEdits((prev) => ({
                              ...prev,
                              [rec.id]: { ...draft, adminNotes: e.target.value },
                            }))
                          }
                          placeholder="Add desk remarks..."
                          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                        />
                      </div>

                      <div className="md:col-span-2">
                        <button
                          type="button"
                          disabled={savingKey === `svc-${rec.id}`}
                          onClick={() => void handleSaveServiceRow(rec.id, rec.referenceNumber)}
                          className="w-full px-3 py-2 rounded-lg bg-blue-900 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
                        >
                          {savingKey === `svc-${rec.id}` ? 'Saving...' : 'Save Update'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 2: COURIER & LIVE TRACKING */}
      {activeTab === 'courier' && (
        <section className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={courierSearch}
                onChange={(e) => setCourierSearch(e.target.value)}
                placeholder="Search Tracking ID, Sender, Receiver, PIN..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-900"
              />
            </div>

            <button
              type="button"
              onClick={() => setShowAddCourier((p) => !p)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-red-700 hover:bg-red-800 text-white text-xs font-semibold cursor-pointer min-h-[40px]"
            >
              <Plus className="w-4 h-4" />
              <span>{showAddCourier ? 'Close Booking Form' : 'Book / Add Consignment'}</span>
            </button>
          </div>

          {showAddCourier && (
            <form
              onSubmit={(e) => void handleCreateWalkInCourier(e)}
              className="bg-white border border-red-200 rounded-xl p-5 space-y-4"
            >
              <h2 className="font-display text-base font-bold text-slate-900">
                Book Walk-In Consignment &amp; Publish Public Tracking
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Service</label>
                  <select
                    value={walkCourierSvc}
                    onChange={(e) => setWalkCourierSvc(e.target.value as CourierServiceType)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {courierRates.map((r) => (
                      <option key={r.serviceType} value={r.serviceType}>
                        {r.serviceLabel}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Zone</label>
                  <select
                    value={walkCourierZone}
                    onChange={(e) => setWalkCourierZone(e.target.value as CourierZone)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {COURIER_ZONES.map((z) => (
                      <option key={z.id} value={z.id}>
                        {z.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Weight (grams)
                  </label>
                  <input
                    type="number"
                    min={10}
                    max={50000}
                    value={walkWeight}
                    onChange={(e) => setWalkWeight(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Custom Tracking ID (Optional)
                  </label>
                  <input
                    type="text"
                    value={walkCustomTracking}
                    onChange={(e) => setWalkCustomTracking(e.target.value)}
                    placeholder="Auto PE...IN"
                    className="w-full px-3 py-2 text-sm font-mono uppercase border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <input
                  type="text"
                  value={walkSenderName}
                  onChange={(e) => setWalkSenderName(e.target.value)}
                  placeholder="Sender Name *"
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <input
                  type="tel"
                  maxLength={10}
                  value={walkSenderMobile}
                  onChange={(e) => setWalkSenderMobile(e.target.value)}
                  placeholder="Sender Mobile"
                  className="px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                />
                <input
                  type="text"
                  value={walkReceiverName}
                  onChange={(e) => setWalkReceiverName(e.target.value)}
                  placeholder="Receiver Name *"
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <input
                  type="tel"
                  maxLength={10}
                  value={walkReceiverMobile}
                  onChange={(e) => setWalkReceiverMobile(e.target.value)}
                  placeholder="Receiver Mobile"
                  className="px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={walkDestCity}
                  onChange={(e) => setWalkDestCity(e.target.value)}
                  placeholder="Destination City *"
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <input
                  type="text"
                  maxLength={6}
                  value={walkDestPin}
                  onChange={(e) => setWalkDestPin(e.target.value)}
                  placeholder="Destination PIN (6 digits)"
                  className="px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                />
                <input
                  type="text"
                  value={walkContents}
                  onChange={(e) => setWalkContents(e.target.value)}
                  placeholder="Parcel Contents"
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs font-mono text-slate-600">
                  Calculated Total: ₹
                  {
                    calculateCourierRate(
                      walkCourierSvc,
                      walkWeight || 250,
                      walkCourierZone,
                      courierRates
                    ).totalAmount
                  }{' '}
                  (incl. GST)
                </p>
                <button
                  type="submit"
                  disabled={savingKey === 'add-courier'}
                  className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
                >
                  {savingKey === 'add-courier' ? 'Booking...' : 'Create & Publish Tracking'}
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Consignment List */}
            <div className="lg:col-span-5 space-y-2.5">
              {filteredCouriers.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
                  No courier consignments found in Firestore yet.
                </div>
              ) : (
                filteredCouriers.map((ship) => {
                  const isSel = ship.trackingId === selectedTrackingId;
                  return (
                    <button
                      key={ship.trackingId}
                      type="button"
                      onClick={() => setSelectedTrackingId(ship.trackingId)}
                      className={`w-full text-left rounded-xl border p-4 transition-colors cursor-pointer space-y-1.5 ${
                        isSel
                          ? 'bg-blue-50/70 border-blue-900'
                          : 'bg-white border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-sm font-bold text-slate-900">
                          {ship.trackingId}
                        </span>
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${statusBadgeTone(
                            ship.currentStatus
                          )}`}
                        >
                          {ship.currentStatus}
                        </span>
                      </div>
                      <p className="text-xs font-medium text-slate-800">
                        {ship.senderName} → {ship.receiverName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {ship.destinationCity} · {ship.weightGrams}g · ₹{ship.totalAmount}
                      </p>
                    </button>
                  );
                })
              )}
            </div>

            {/* Selected Consignment Editor */}
            <div className="lg:col-span-7">
              {selectedCourier ? (
                <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
                    <div>
                      <p className="font-mono text-lg font-bold text-slate-900">
                        {selectedCourier.trackingId}
                      </p>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {selectedCourier.carrier} · {selectedCourier.serviceName} ·{' '}
                        {selectedCourier.weightGrams}g · ₹{selectedCourier.totalAmount}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onQuickTrack(selectedCourier.trackingId)}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 cursor-pointer"
                      >
                        Open Public Tracker
                      </button>
                      <a
                        href={buildWhatsAppUrl(
                          selectedCourier.senderMobile,
                          `*PRIYANSHU ENTERPRISES — COURIER UPDATE*\nTracking ID: ${selectedCourier.trackingId}\nStatus: ${selectedCourier.currentStatus}\nDestination: ${selectedCourier.destinationCity}\nExpected Delivery: ${selectedCourier.expectedDelivery}`
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>WhatsApp Sender</span>
                      </a>
                      {confirmDeleteKey === `courier-${selectedCourier.trackingId}` ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void handleDeleteCourier(selectedCourier.trackingId)}
                            className="px-2.5 py-1.5 rounded-lg bg-red-700 text-white text-xs font-semibold cursor-pointer"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteKey(null)}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDeleteKey(`courier-${selectedCourier.trackingId}`)
                          }
                          aria-label={`Delete ${selectedCourier.trackingId}`}
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <dl className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs bg-slate-50 border border-slate-100 rounded-lg p-3.5">
                    <div>
                      <dt className="text-slate-500">Sender</dt>
                      <dd className="font-semibold text-slate-900 mt-0.5">
                        {selectedCourier.senderName} ({selectedCourier.senderMobile})
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Receiver</dt>
                      <dd className="font-semibold text-slate-900 mt-0.5">
                        {selectedCourier.receiverName} ({selectedCourier.receiverMobile})
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Destination</dt>
                      <dd className="font-semibold text-slate-900 mt-0.5">
                        {selectedCourier.destinationCity}
                      </dd>
                    </div>
                  </dl>

                  {/* Update Status & ETA */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                    <div className="sm:col-span-5">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Current Status
                      </label>
                      <select
                        value={courierStatusDraft}
                        onChange={(e) =>
                          setCourierStatusDraft(e.target.value as CourierShipment['currentStatus'])
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                      >
                        {COURIER_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-4">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Expected Delivery / ETA
                      </label>
                      <input
                        type="text"
                        value={courierEtaDraft}
                        onChange={(e) => setCourierEtaDraft(e.target.value)}
                        className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <button
                        type="button"
                        disabled={savingKey === `courier-${selectedCourier.trackingId}`}
                        onClick={() => void handleSaveCourierStatus(false)}
                        className="w-full px-3 py-2 rounded-lg bg-blue-900 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer min-h-[38px]"
                      >
                        Save Status
                      </button>
                    </div>
                  </div>

                  {/* Add Live Tracking Scan */}
                  <div className="border border-slate-200 rounded-xl p-4 space-y-3 bg-slate-50/70">
                    <h3 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                      <Truck className="w-4 h-4 text-red-700" />
                      <span>Append Live Scan Milestone</span>
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        value={milestoneLocation}
                        onChange={(e) => setMilestoneLocation(e.target.value)}
                        placeholder="Hub / City Location"
                        className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                      />
                      <input
                        type="text"
                        value={milestoneStatus}
                        onChange={(e) => setMilestoneStatus(e.target.value)}
                        placeholder="Scan Title (e.g. Dispatched from Prayagraj)"
                        className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                      />
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={milestoneDetail}
                        onChange={(e) => setMilestoneDetail(e.target.value)}
                        placeholder="Scan details visible on public tracker..."
                        className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                      />
                      <button
                        type="button"
                        disabled={savingKey === `courier-${selectedCourier.trackingId}`}
                        onClick={() => void handleSaveCourierStatus(true)}
                        className="px-4 py-2 rounded-lg bg-red-700 hover:bg-red-800 text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
                      >
                        Add Scan &amp; Publish
                      </button>
                    </div>
                  </div>

                  {/* Timeline Preview */}
                  <div className="space-y-2.5">
                    <h3 className="text-xs font-semibold text-slate-700">
                      Published Milestones ({selectedCourier.milestones.length})
                    </h3>
                    <ol className="space-y-2.5">
                      {selectedCourier.milestones.map((m, idx) => (
                        <li
                          key={`${m.status}-${idx}`}
                          className="border border-slate-100 rounded-lg p-3 text-xs space-y-0.5 bg-slate-50/50"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-slate-900">{m.status}</span>
                            <span className="font-mono text-slate-500">{m.timestamp}</span>
                          </div>
                          <p className="text-blue-900 font-medium flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            {m.location}
                          </p>
                          <p className="text-slate-600">{m.detail}</p>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
              ) : (
                <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
                  <Package className="w-7 h-7 text-slate-400 mx-auto" />
                  <p className="text-sm text-slate-600">
                    Select a consignment on the left or book a new walk-in parcel above.
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* TAB 3: CONTACT INQUIRIES */}
      {activeTab === 'inquiries' && (
        <section className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={inqSearch}
                onChange={(e) => setInqSearch(e.target.value)}
                placeholder="Search customer name, mobile, topic..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <select
              value={inqStatusFilter}
              onChange={(e) => setInqStatusFilter(e.target.value)}
              aria-label="Filter inquiries by status"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="ALL">All Statuses</option>
              {INQUIRY_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          {filteredInquiries.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
              No contact inquiries recorded yet. Signed-in customer inquiries from the Contact page
              appear here automatically.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredInquiries.map((inq) => {
                const draft = inqEdits[inq.id] ?? {
                  status: inq.status,
                  adminReplyNote: inq.adminReplyNote,
                };
                return (
                  <div
                    key={inq.id}
                    className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-sm text-slate-900">{inq.name}</span>
                          <span className="font-mono text-xs text-slate-600">{inq.mobile}</span>
                          <span
                            className={`text-xs font-semibold px-2 py-0.5 rounded border ${statusBadgeTone(
                              inq.status
                            )}`}
                          >
                            {inq.status}
                          </span>
                        </div>
                        <p className="text-xs font-medium text-blue-900">{inq.topic}</p>
                      </div>

                      <div className="flex items-center gap-2">
                        <a
                          href={buildWhatsAppUrl(
                            inq.mobile,
                            `Hello ${inq.name}, regarding your query (${inq.topic}) at Priyanshu Enterprises:\n${draft.adminReplyNote || 'Our counter team is ready to assist you.'}`
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>Reply on WhatsApp</span>
                        </a>
                        {confirmDeleteKey === `inq-${inq.id}` ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => void handleDeleteInquiry(inq.id)}
                              className="px-2.5 py-1.5 rounded-lg bg-red-700 text-white text-xs font-semibold cursor-pointer"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteKey(null)}
                              className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteKey(`inq-${inq.id}`)}
                            aria-label={`Delete inquiry from ${inq.name}`}
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-red-700 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    <p className="text-xs text-slate-700 bg-slate-50 border border-slate-100 rounded-lg px-3 py-2">
                      {inq.message}
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end pt-1">
                      <div className="sm:col-span-3">
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Status
                        </label>
                        <select
                          value={draft.status}
                          onChange={(e) =>
                            setInqEdits((prev) => ({
                              ...prev,
                              [inq.id]: {
                                ...draft,
                                status: e.target.value as ContactInquiryStatus,
                              },
                            }))
                          }
                          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                        >
                          {INQUIRY_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="sm:col-span-7">
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Admin Reply Note
                        </label>
                        <input
                          type="text"
                          value={draft.adminReplyNote}
                          onChange={(e) =>
                            setInqEdits((prev) => ({
                              ...prev,
                              [inq.id]: { ...draft, adminReplyNote: e.target.value },
                            }))
                          }
                          placeholder="Note or reply summary..."
                          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <button
                          type="button"
                          disabled={savingKey === `inq-${inq.id}`}
                          onClick={() => void handleSaveInquiry(inq.id)}
                          className="w-full px-3 py-2 rounded-lg bg-blue-900 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
                        >
                          Save
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 4: DESK ACCESS & STAFF */}
      {activeTab === 'staff' && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={(e) => void handleAddStaff(e)}
            className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4"
          >
            <div className="flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-blue-900" />
              <h2 className="font-display text-base font-bold text-slate-900">
                Authorize Counter Staff
              </h2>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Ask a staff member to open the Admin page and sign in once to copy their Firebase UID,
              then register their UID here.
            </p>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Staff Firebase UID *
              </label>
              <input
                type="text"
                value={staffUid}
                onChange={(e) => setStaffUid(e.target.value)}
                placeholder="Paste Firebase UID"
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Google Email *
              </label>
              <input
                type="email"
                value={staffEmail}
                onChange={(e) => setStaffEmail(e.target.value)}
                placeholder="staff@gmail.com"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Display Name
                </label>
                <input
                  type="text"
                  value={staffName}
                  onChange={(e) => setStaffName(e.target.value)}
                  placeholder="Operator Name"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Role</label>
                <select
                  value={staffRole}
                  onChange={(e) => setStaffRole(e.target.value as 'staff' | 'owner')}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  <option value="staff">Staff</option>
                  <option value="owner">Co-Owner</option>
                </select>
              </div>
            </div>
            <button
              type="submit"
              disabled={savingKey === 'add-staff'}
              className="w-full px-4 py-2.5 rounded-lg bg-blue-900 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
            >
              {savingKey === 'add-staff' ? 'Authorizing...' : 'Grant Desk Admin Access'}
            </button>
          </form>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-blue-900" />
              <h2 className="font-display text-base font-bold text-slate-900">
                Authorized Operators
              </h2>
            </div>

            <div className="border border-emerald-200 bg-emerald-50/70 rounded-lg p-3.5 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                  <span>{PRIMARY_ADMIN_EMAIL}</span>
                </p>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  Bootstrapped Primary Owner (Always Authorized)
                </p>
              </div>
              <span className="text-[11px] font-mono font-semibold text-emerald-800">OWNER</span>
            </div>

            {admins.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">
                No additional staff UIDs registered yet.
              </p>
            ) : (
              <div className="space-y-2">
                {admins.map((adm) => (
                  <div
                    key={adm.uid}
                    className="border border-slate-200 rounded-lg p-3.5 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-xs font-bold text-slate-900">
                        {adm.displayName} · <span className="font-normal">{adm.email}</span>
                      </p>
                      <p className="font-mono text-[11px] text-slate-500 mt-0.5">
                        UID: {adm.uid} · Role: {adm.role.toUpperCase()}
                      </p>
                    </div>
                    {adm.uid !== currentUser.uid && (
                      confirmDeleteKey === `staff-${adm.uid}` ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void handleRemoveStaff(adm.uid)}
                            className="px-2.5 py-1 rounded bg-red-700 text-white text-xs font-semibold cursor-pointer"
                          >
                            Confirm Revoke
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteKey(null)}
                            className="px-2.5 py-1 rounded border border-slate-300 text-xs cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteKey(`staff-${adm.uid}`)}
                          className="px-3 py-1.5 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 text-xs font-semibold cursor-pointer"
                        >
                          Revoke
                        </button>
                      )
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* TAB 5: EDIT RATES & FEES */}
      {activeTab === 'rates' && (
        <section className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <IndianRupee className="w-4 h-4 text-blue-900" />
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Edit Courier Rate List &amp; Online Service Fees
                </h2>
              </div>
              <p className="text-xs text-slate-600">
                Changes saved here immediately update the Courier Rate Table, Live Rate Estimator,
                and Service Fees across the entire portal.
                {ratesUpdatedAtIso
                  ? ` Last updated: ${new Date(ratesUpdatedAtIso).toLocaleString('en-IN')}`
                  : ''}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {confirmResetRates ? (
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={savingKey === 'reset-rates'}
                    onClick={() => void handleResetDefaultRates()}
                    className="px-3 py-2 rounded-lg bg-red-700 hover:bg-red-800 text-white text-xs font-semibold cursor-pointer"
                  >
                    {savingKey === 'reset-rates' ? 'Resetting...' : 'Confirm Reset Defaults'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmResetRates(false)}
                    className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmResetRates(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer min-h-[40px]"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Defaults</span>
                </button>
              )}

              <button
                type="button"
                disabled={savingKey === 'save-rates'}
                onClick={() => void handleSaveAllRates()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold cursor-pointer min-h-[40px]"
              >
                <Save className="w-4 h-4" />
                <span>
                  {savingKey === 'save-rates' ? 'Saving Rates...' : 'Save All Rates & Fees'}
                </span>
              </button>
            </div>
          </div>

          {/* Section 1: Courier Weight-Slab & Zone Multiplier Editor */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
            <div className="space-y-1 border-b border-slate-100 pb-4">
              <h3 className="font-display text-base font-bold text-slate-900">
                01. Courier Slab Pricing (Metro Base INR) &amp; Zone Multipliers
              </h3>
              <p className="text-xs text-slate-600">
                Set base freight (in INR) per weight slab and zone multiplier (e.g. 0.75 = 25%
                discount for Local, 1.0 = Metro standard).
              </p>
            </div>

            <div className="space-y-4">
              {rateDrafts.map((row) => (
                <div
                  key={row.serviceType}
                  className="border border-slate-200 rounded-xl p-4 space-y-4 bg-slate-50/60"
                >
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Service Display Name
                      </label>
                      <input
                        type="text"
                        value={row.serviceLabel}
                        onChange={(e) =>
                          updateCourierMeta(row.serviceType, 'serviceLabel', e.target.value)
                        }
                        className="w-full px-3 py-2 text-xs font-semibold border border-slate-300 rounded-lg bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Carrier Partner Label
                      </label>
                      <input
                        type="text"
                        value={row.carrierBadge}
                        onChange={(e) =>
                          updateCourierMeta(row.serviceType, 'carrierBadge', e.target.value)
                        }
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Delivery ETA
                      </label>
                      <input
                        type="text"
                        value={row.deliveryEta}
                        onChange={(e) =>
                          updateCourierMeta(row.serviceType, 'deliveryEta', e.target.value)
                        }
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                      />
                    </div>
                  </div>

                  {/* Weight Slabs */}
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                    {(
                      [
                        { key: 'upTo50g', label: 'Up to 50g (₹)' },
                        { key: 'upTo200g', label: '51g – 200g (₹)' },
                        { key: 'upTo500g', label: '201g – 500g (₹)' },
                        { key: 'upTo1000g', label: '501g – 1 kg (₹)' },
                        { key: 'extraPer500g', label: 'Addl. 500g (₹)' },
                      ] as { key: keyof CourierRateRow['ratesByWeight']; label: string }[]
                    ).map((slab) => (
                      <div key={slab.key}>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          {slab.label}
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={100000}
                          value={row.ratesByWeight[slab.key]}
                          onChange={(e) =>
                            updateCourierSlabPrice(row.serviceType, slab.key, e.target.value)
                          }
                          className="w-full px-3 py-2 text-xs font-mono font-semibold border border-slate-300 rounded-lg bg-white"
                        />
                      </div>
                    ))}
                  </div>

                  {/* Zone Multipliers */}
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2 border-t border-slate-200/80">
                    {COURIER_ZONES.map((z) => (
                      <div key={z.id}>
                        <label className="block text-[11px] font-medium text-slate-500 mb-1">
                          {z.label} (×)
                        </label>
                        <input
                          type="number"
                          step="0.05"
                          min={0.1}
                          max={10}
                          value={row.zoneMultipliers[z.id]}
                          onChange={(e) =>
                            updateCourierZoneMultiplier(row.serviceType, z.id, e.target.value)
                          }
                          className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-lg bg-white"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Section 2: Online Citizen Services Fee & Processing Time */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
            <div className="space-y-1 border-b border-slate-100 pb-4">
              <h3 className="font-display text-base font-bold text-slate-900">
                02. Online Service Fees &amp; Processing Time (PAN, ITR, GST)
              </h3>
              <p className="text-xs text-slate-600">
                Update displayed Govt + Facilitation charges and turnaround time shown on Home and
                Services pages.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {ONLINE_SERVICES.map((baseSvc) => {
                const draft = feeDrafts.find((f) => f.id === baseSvc.id) ?? {
                  id: baseSvc.id,
                  govtAndServiceFee: baseSvc.govtAndServiceFee,
                  processingTime: baseSvc.processingTime,
                };
                return (
                  <div
                    key={baseSvc.id}
                    className="border border-slate-200 rounded-xl p-4 space-y-3 bg-slate-50/50"
                  >
                    <div>
                      <span className="font-mono text-[11px] font-semibold text-blue-900">
                        {baseSvc.number}. {baseSvc.formCode}
                      </span>
                      <h4 className="text-sm font-bold text-slate-900">{baseSvc.title}</h4>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Fee / Charge Text
                      </label>
                      <input
                        type="text"
                        maxLength={120}
                        value={draft.govtAndServiceFee}
                        onChange={(e) =>
                          updateServiceFeeField(baseSvc.id, 'govtAndServiceFee', e.target.value)
                        }
                        className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg bg-white"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Processing Time
                      </label>
                      <input
                        type="text"
                        maxLength={100}
                        value={draft.processingTime}
                        onChange={(e) =>
                          updateServiceFeeField(baseSvc.id, 'processingTime', e.target.value)
                        }
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}
      <PrintableApplicationSheet
        data={printSheetData}
        onClose={() => setPrintSheetData(null)}
      />

      {previewDoc && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Preview ${previewDoc.fileName}`}
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200">
            <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-bold text-amber-300 truncate">{previewDoc.slotLabel}</p>
                <p className="text-xs font-mono text-slate-200 truncate">{previewDoc.fileName}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    downloadDataUrlFile(
                      previewDoc.dataUrl,
                      previewDoc.fileName,
                      previewDoc.fileType
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </button>
                <button
                  type="button"
                  onClick={closePreviewModal}
                  aria-label="Close Document Preview"
                  className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 bg-slate-100 p-4 overflow-auto flex items-center justify-center min-h-[420px]">
              {previewDoc.fileType.startsWith('image/') ? (
                <img
                  src={previewDoc.dataUrl}
                  alt={previewDoc.fileName}
                  className="max-w-full max-h-[74vh] object-contain rounded border border-slate-300 bg-white shadow-sm"
                />
              ) : (
                <iframe
                  src={previewDoc.blobUrl}
                  title={previewDoc.fileName}
                  className="w-full h-[74vh] rounded border border-slate-300 bg-white"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
