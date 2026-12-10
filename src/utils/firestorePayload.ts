import { ONLINE_SERVICES } from '../data/servicesData';
import {
  ContactInquiryStatus,
  CourierRateRow,
  CourierShipment,
  FormEntry,
  OnlineServiceId,
  ServiceDocumentMeta,
  ServiceFeeConfig,
  ServiceRequestStatus,
  TrackingMilestone,
} from '../types/portal';
import { sanitizeCourierRates } from './courierLogic';

export const BLUEPRINT_LIMITS = {
  ID_REGEX: /^[a-zA-Z0-9_-]+$/,
  REF_REGEX: /^PE-[A-Z0-9-]+$/,
  TRACKING_ID_REGEX: /^[A-Z0-9]{6,24}$/,
  PIN_REGEX: /^[0-9]{6}$/,
  MAX_ID_LEN: 128,
  MAX_DOCS: 10,
  MAX_FORM_ENTRIES: 45,
  MAX_ATTACHMENT_BYTES: 5000000,
  MAX_DATAURL_CHARS: 850000,
  CHUNK_CHARS: 750000,
  MAX_PARTS: 7,
  MAX_MILESTONES: 15,
};

function clip(value: string, maxLen: number, fallback = ''): string {
  const trimmed = (value ?? '').trim();
  if (!trimmed) return fallback;
  return trimmed.slice(0, maxLen);
}

export function sanitizeId(raw: string, prefix = 'rec'): string {
  const cleaned = (raw ?? '').replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, BLUEPRINT_LIMITS.MAX_ID_LEN);
  if (cleaned && BLUEPRINT_LIMITS.ID_REGEX.test(cleaned)) {
    return cleaned;
  }
  return `${prefix}-${Date.now()}`;
}

export function sanitizeTrackingId(raw: string): string {
  const cleaned = (raw ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 24);
  if (BLUEPRINT_LIMITS.TRACKING_ID_REGEX.test(cleaned)) {
    return cleaned;
  }
  return `PE${Date.now().toString().slice(-8)}IN`;
}

export function sanitizeReferenceNumber(raw: string): string {
  const cleaned = (raw ?? '').toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 40);
  if (BLUEPRINT_LIMITS.REF_REGEX.test(cleaned)) {
    return cleaned;
  }
  const suffix = cleaned.replace(/^PE-?/, '') || Date.now().toString().slice(-6);
  return `PE-${suffix}`.slice(0, 40);
}

export function sanitizePin(raw: string): string {
  const digits = (raw ?? '').replace(/\D/g, '').slice(0, 6);
  return BLUEPRINT_LIMITS.PIN_REGEX.test(digits) ? digits : '211002';
}

export function sanitizeMobile(raw: string): string {
  const cleaned = clip(raw, 20);
  return cleaned.length >= 6 ? cleaned : '8528458256';
}

export function buildServiceRequestPayload(input: {
  id: string;
  referenceNumber: string;
  serviceId: OnlineServiceId;
  title: string;
  applicantName: string;
  mobile: string;
  summary: string;
  whatsappMessage: string;
  documents: ServiceDocumentMeta[];
  formEntries?: FormEntry[];
  status?: ServiceRequestStatus;
  adminNotes?: string;
  ackNumber?: string;
  ownerId: string;
  ownerEmail: string;
}) {
  const id = sanitizeId(input.id, 'svc');
  const docs: ServiceDocumentMeta[] = (input.documents ?? [])
    .slice(0, BLUEPRINT_LIMITS.MAX_DOCS)
    .map((d, idx) => ({
      id: sanitizeId(d.id ?? `doc-${idx}`, 'doc'),
      slotLabel: clip(d.slotLabel, 120, 'Document'),
      fileName: clip(d.fileName, 160, 'file'),
      fileType: clip(d.fileType ?? '', 80, 'application/octet-stream'),
      fileSize: Math.max(0, Math.min(20_000_000, Math.round(Number(d.fileSize ?? 0)))),
    }));

  const formEntries: FormEntry[] = (input.formEntries ?? [])
    .slice(0, BLUEPRINT_LIMITS.MAX_FORM_ENTRIES)
    .map((e) => ({
      label: clip(e.label, 80, 'Field'),
      value: clip(e.value, 240, ''),
    }))
    .filter((e) => e.value.length > 0);

  return {
    id,
    referenceNumber: sanitizeReferenceNumber(input.referenceNumber),
    serviceId: input.serviceId,
    title: clip(input.title, 160, 'Online Service Request'),
    applicantName: clip(input.applicantName, 120, 'Applicant'),
    mobile: sanitizeMobile(input.mobile),
    summary: clip(input.summary, 600, ''),
    whatsappMessage: clip(input.whatsappMessage, 2000, ''),
    documents: docs,
    formEntries,
    status: input.status ?? ('Submitted' as ServiceRequestStatus),
    adminNotes: clip(input.adminNotes ?? '', 600, ''),
    ackNumber: clip(input.ackNumber ?? '', 64, ''),
    ownerId: sanitizeId(input.ownerId, 'user'),
    ownerEmail: clip(input.ownerEmail, 200, ''),
  };
}

export function buildServiceAttachmentPayload(input: {
  id: string;
  requestId: string;
  slotLabel: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  dataUrl: string;
  ownerId: string;
}) {
  if (!input.dataUrl || input.dataUrl.length > BLUEPRINT_LIMITS.MAX_DATAURL_CHARS) {
    throw new Error(
      `File "${input.fileName}" chunk exceeds 850 KB doc cap.`
    );
  }
  const safeSize = Math.max(
    1,
    Math.min(BLUEPRINT_LIMITS.MAX_ATTACHMENT_BYTES, Math.round(Number(input.fileSize) || input.dataUrl.length))
  );
  return {
    id: sanitizeId(input.id, 'doc'),
    requestId: sanitizeId(input.requestId, 'svc'),
    slotLabel: clip(input.slotLabel, 120, 'Document'),
    fileName: clip(input.fileName, 160, 'document'),
    fileType: clip(input.fileType, 80, 'application/octet-stream'),
    fileSize: safeSize,
    dataUrl: input.dataUrl,
    ownerId: sanitizeId(input.ownerId, 'user'),
  };
}

export interface ServiceAttachmentPartPayload {
  id: string;
  requestId: string;
  slotLabel: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  dataUrl: string;
  ownerId: string;
  groupId?: string;
  partIndex?: number;
  totalParts?: number;
}

export function buildServiceAttachmentParts(input: {
  id: string;
  requestId: string;
  slotLabel: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  dataUrl: string;
  ownerId: string;
}): ServiceAttachmentPartPayload[] {
  if (!input.dataUrl || input.dataUrl.length < 10) {
    throw new Error(`File "${input.fileName}" has no readable contents.`);
  }

  const baseId = sanitizeId(input.id, 'doc');
  const reqId = sanitizeId(input.requestId, 'svc');
  const ownerId = sanitizeId(input.ownerId, 'user');
  const slotLabel = clip(input.slotLabel, 120, 'Document');
  const fileName = clip(input.fileName, 160, 'document');
  const fileType = clip(input.fileType, 80, 'application/octet-stream');
  const safeSize = Math.max(
    1,
    Math.min(
      BLUEPRINT_LIMITS.MAX_ATTACHMENT_BYTES,
      Math.round(Number(input.fileSize) || input.dataUrl.length)
    )
  );

  if (input.dataUrl.length <= BLUEPRINT_LIMITS.CHUNK_CHARS) {
    return [
      {
        id: baseId,
        requestId: reqId,
        slotLabel,
        fileName,
        fileType,
        fileSize: safeSize,
        dataUrl: input.dataUrl,
        ownerId,
      },
    ];
  }

  const maxCharsTotal = BLUEPRINT_LIMITS.CHUNK_CHARS * BLUEPRINT_LIMITS.MAX_PARTS;
  if (input.dataUrl.length > maxCharsTotal) {
    throw new Error(
      `File "${input.fileName}" exceeds 3.5 MB cloud limit. Please upload a smaller PDF.`
    );
  }

  const parts: string[] = [];
  for (let offset = 0; offset < input.dataUrl.length; offset += BLUEPRINT_LIMITS.CHUNK_CHARS) {
    parts.push(input.dataUrl.slice(offset, offset + BLUEPRINT_LIMITS.CHUNK_CHARS));
  }

  return parts.map((chunk, idx) => ({
    id: idx === 0 ? baseId : sanitizeId(`${baseId}-p${idx}`, 'doc'),
    requestId: reqId,
    slotLabel,
    fileName,
    fileType,
    fileSize: safeSize,
    dataUrl: chunk,
    ownerId,
    groupId: baseId,
    partIndex: idx,
    totalParts: parts.length,
  }));
}

export function buildCourierPayloads(input: {
  shipment: CourierShipment;
  senderMobile: string;
  receiverMobile: string;
  totalAmount: number;
  parcelContents: string;
  ownerId: string;
}) {
  const trackingId = sanitizeTrackingId(input.shipment.trackingId);
  const milestones: TrackingMilestone[] = (
    input.shipment.milestones.length > 0
      ? input.shipment.milestones
      : [
          {
            timestamp: input.shipment.bookedDate,
            location: input.shipment.originCity,
            status: 'Consignment Booked',
            detail: 'Logged at Priyanshu Enterprises Desk.',
            completed: true,
          },
        ]
  )
    .slice(0, BLUEPRINT_LIMITS.MAX_MILESTONES)
    .map((m) => ({
      timestamp: clip(m.timestamp, 60, 'Today'),
      location: clip(m.location, 120, 'Prayagraj'),
      status: clip(m.status, 80, 'Booked'),
      detail: clip(m.detail, 240, 'Processed at counter'),
      completed: Boolean(m.completed),
    }));

  const parsedWeight = Number(input.shipment.weightGrams);
  const weightGrams = Math.min(50000, Math.max(1, Math.round(Number.isFinite(parsedWeight) ? parsedWeight : 100)));
  const parsedAmount = Number(input.totalAmount);
  const totalAmount = Math.min(500000, Math.max(0, Math.round(Number.isFinite(parsedAmount) ? parsedAmount : 0)));
  const destinationPin = sanitizePin(input.shipment.destinationPin);
  const ownerId = sanitizeId(input.ownerId, 'user');

  const basePublic = {
    trackingId,
    carrier: clip(input.shipment.carrier, 80, 'DTDC Courier'),
    serviceName: clip(input.shipment.serviceName, 80, 'DTDC Express / Lite'),
    originCity: clip(input.shipment.originCity, 120, 'Prayagraj, UP (211002)'),
    destinationCity: clip(input.shipment.destinationCity, 120, 'Destination'),
    destinationPin,
    weightGrams,
    bookedDate: clip(input.shipment.bookedDate, 40, 'Today'),
    expectedDelivery: clip(input.shipment.expectedDelivery, 40, '2-4 Days'),
    currentStatus: input.shipment.currentStatus,
    milestones,
    ownerId,
  };

  const privateRecord = {
    ...basePublic,
    senderName: clip(input.shipment.senderName, 120, 'Sender'),
    senderMobile: sanitizeMobile(input.senderMobile),
    receiverName: clip(input.shipment.receiverName, 120, 'Receiver'),
    receiverMobile: sanitizeMobile(input.receiverMobile),
    totalAmount,
    parcelContents: clip(input.parcelContents, 200, 'Documents / Parcel'),
  };

  return { privateRecord, publicRecord: basePublic };
}

export function buildContactInquiryPayload(input: {
  id: string;
  name: string;
  mobile: string;
  topic: string;
  message: string;
  status?: ContactInquiryStatus;
  adminReplyNote?: string;
  ownerId: string;
}) {
  return {
    id: sanitizeId(input.id, 'inq'),
    name: clip(input.name, 120, 'Customer'),
    mobile: sanitizeMobile(input.mobile),
    topic: clip(input.topic, 120, 'General Query'),
    message: clip(input.message, 1500, 'Inquiry'),
    status: input.status ?? ('New' as ContactInquiryStatus),
    adminReplyNote: clip(input.adminReplyNote ?? '', 600, ''),
    ownerId: sanitizeId(input.ownerId, 'user'),
  };
}

export function buildRateSettingsPayload(input: {
  courierRates: Partial<CourierRateRow>[];
  serviceFees: Partial<ServiceFeeConfig>[];
  updatedBy: string;
  updatedByEmail: string;
}) {
  const safeCourierRates = sanitizeCourierRates(input.courierRates);
  const safeServiceFees: ServiceFeeConfig[] = ONLINE_SERVICES.map((baseSvc) => {
    const match = (input.serviceFees ?? []).find((f) => f?.id === baseSvc.id);
    return {
      id: baseSvc.id,
      govtAndServiceFee: clip(
        match?.govtAndServiceFee ?? baseSvc.govtAndServiceFee,
        120,
        baseSvc.govtAndServiceFee
      ),
      processingTime: clip(
        match?.processingTime ?? baseSvc.processingTime,
        100,
        baseSvc.processingTime
      ),
    };
  });

  return {
    id: 'rates' as const,
    courierRates: safeCourierRates.slice(0, 10),
    serviceFees: safeServiceFees.slice(0, 12),
    updatedBy: sanitizeId(input.updatedBy, 'admin'),
    updatedByEmail: clip(input.updatedByEmail, 200, ''),
  };
}
