import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType, User } from '../firebase';
import {
  AdminUserRecord,
  ContactInquiryRecord,
  ContactInquiryStatus,
  CourierRateRow,
  CourierShipment,
  CourierShipmentRecord,
  FormEntry,
  OnlineServiceId,
  PortalRateSettings,
  ServiceAttachmentRecord,
  ServiceDocumentMeta,
  ServiceFeeConfig,
  ServiceRequestRecord,
  ServiceRequestStatus,
  TrackingMilestone,
  UploadedDocument,
} from '../types/portal';
import { sanitizeCourierRates } from './courierLogic';
import {
  buildContactInquiryPayload,
  buildCourierPayloads,
  buildRateSettingsPayload,
  buildServiceAttachmentParts,
  buildServiceRequestPayload,
  sanitizeId,
  sanitizeTrackingId,
} from './firestorePayload';

export const PRIMARY_ADMIN_EMAIL = 'pccafe.ald@gmail.com';

function timestampToIso(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

export async function checkIsAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email?.toLowerCase() === PRIMARY_ADMIN_EMAIL) return true;

  const path = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch (error) {
    // Expected permission denial if not admin, treat cleanly without crashing UI
    if (error instanceof Error && error.message.toLowerCase().includes('permission')) {
      return false;
    }
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveServiceRequestToCloud(
  params: {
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
    attachments?: UploadedDocument[];
    status?: ServiceRequestStatus;
    adminNotes?: string;
    ackNumber?: string;
  },
  user: User
): Promise<ServiceRequestRecord & { skippedOversizedDocs: string[] }> {
  const payload = buildServiceRequestPayload({
    ...params,
    ownerId: user.uid,
    ownerEmail: user.email ?? '',
  });
  const reqDocRef = doc(db, 'serviceRequests', payload.id);
  const path = `serviceRequests/${payload.id}`;
  const skippedOversizedDocs: string[] = [];
  try {
    const existingSnap = await getDoc(reqDocRef);
    const alreadyExists = existingSnap.exists();
    const existingData = alreadyExists ? existingSnap.data() : null;

    if (!alreadyExists) {
      await setDoc(reqDocRef, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const existingAttachmentIds = new Set<string>();
    if (alreadyExists) {
      try {
        const existingAttSnap = await getDocs(
          query(collection(db, 'serviceRequests', payload.id, 'attachments'), limit(60))
        );
        for (const d of existingAttSnap.docs) {
          existingAttachmentIds.add(d.id);
        }
      } catch {
        // Proceed cleanly; individual creates still handle existing docs safely
      }
    }

    const attachmentsToUpload = (params.attachments ?? []).filter((a) => Boolean(a.dataUrl));
    for (let i = 0; i < attachmentsToUpload.length; i++) {
      const att = attachmentsToUpload[i];
      try {
        const parts = buildServiceAttachmentParts({
          id: att.id || `doc-${i}`,
          requestId: payload.id,
          slotLabel: att.slotLabel,
          fileName: att.fileName,
          fileType: att.fileType || 'application/octet-stream',
          fileSize: att.fileSize || att.dataUrl!.length,
          dataUrl: att.dataUrl!,
          ownerId: user.uid,
        });
        for (const part of parts) {
          if (existingAttachmentIds.has(part.id)) {
            continue;
          }
          await setDoc(doc(db, 'serviceRequests', payload.id, 'attachments', part.id), {
            ...part,
            createdAt: serverTimestamp(),
          });
        }
      } catch {
        skippedOversizedDocs.push(att.fileName);
      }
    }

    const nowIso = new Date().toISOString();
    if (alreadyExists && existingData) {
      return {
        ...payload,
        status: (existingData.status as ServiceRequestStatus) ?? payload.status,
        adminNotes: typeof existingData.adminNotes === 'string' ? existingData.adminNotes : payload.adminNotes,
        ackNumber: typeof existingData.ackNumber === 'string' ? existingData.ackNumber : payload.ackNumber,
        createdAtIso: timestampToIso(existingData.createdAt),
        updatedAtIso: timestampToIso(existingData.updatedAt),
        skippedOversizedDocs,
      };
    }

    return {
      ...payload,
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
      skippedOversizedDocs,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchServiceAttachmentsFromCloud(
  requestId: string
): Promise<ServiceAttachmentRecord[]> {
  const safeId = sanitizeId(requestId, 'svc');
  const path = `serviceRequests/${safeId}/attachments`;
  try {
    const snap = await getDocs(
      query(collection(db, 'serviceRequests', safeId, 'attachments'), limit(60))
    );
    const grouped = new Map<
      string,
      {
        meta: ServiceAttachmentRecord;
        parts: { index: number; dataUrl: string }[];
      }
    >();

    for (const docSnap of snap.docs) {
      const d = docSnap.data();
      const groupKey = typeof d.groupId === 'string' && d.groupId ? d.groupId : String(d.id);
      const partIdx = typeof d.partIndex === 'number' ? d.partIndex : 0;
      const chunk = typeof d.dataUrl === 'string' ? d.dataUrl : '';

      const existing = grouped.get(groupKey);
      if (!existing) {
        grouped.set(groupKey, {
          meta: {
            id: groupKey,
            requestId: d.requestId,
            slotLabel: d.slotLabel,
            fileName: d.fileName,
            fileType: d.fileType,
            fileSize: Number(d.fileSize ?? 0),
            dataUrl: '',
            ownerId: d.ownerId,
            createdAtIso: timestampToIso(d.createdAt),
          },
          parts: [{ index: partIdx, dataUrl: chunk }],
        });
      } else {
        existing.parts.push({ index: partIdx, dataUrl: chunk });
      }
    }

    return Array.from(grouped.values()).map(({ meta, parts }) => ({
      ...meta,
      dataUrl: parts
        .sort((a, b) => a.index - b.index)
        .map((p) => p.dataUrl)
        .join(''),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addAttachmentToServiceRequestAdmin(
  requestId: string,
  existingDocs: ServiceDocumentMeta[],
  attachment: UploadedDocument,
  user: User
): Promise<ServiceDocumentMeta[]> {
  const safeReqId = sanitizeId(requestId, 'svc');
  const parts = buildServiceAttachmentParts({
    id: attachment.id,
    requestId: safeReqId,
    slotLabel: attachment.slotLabel,
    fileName: attachment.fileName,
    fileType: attachment.fileType || 'application/octet-stream',
    fileSize: attachment.fileSize,
    dataUrl: attachment.dataUrl ?? '',
    ownerId: user.uid,
  });

  const leadPart = parts[0];
  const nextDocs: ServiceDocumentMeta[] = [
    ...existingDocs.filter((d) => d.id !== leadPart.id).slice(0, 9),
    {
      id: leadPart.id,
      slotLabel: leadPart.slotLabel,
      fileName: leadPart.fileName,
      fileType: leadPart.fileType,
      fileSize: leadPart.fileSize,
    },
  ];

  const path = `serviceRequests/${safeReqId}/attachments/${leadPart.id}`;
  try {
    for (const part of parts) {
      await setDoc(doc(db, 'serviceRequests', safeReqId, 'attachments', part.id), {
        ...part,
        createdAt: serverTimestamp(),
      });
    }
    await updateDoc(doc(db, 'serviceRequests', safeReqId), {
      documents: nextDocs,
      updatedAt: serverTimestamp(),
    });
    return nextDocs;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveCourierBookingToCloud(
  params: {
    shipment: CourierShipment;
    senderMobile: string;
    receiverMobile: string;
    totalAmount: number;
    parcelContents: string;
  },
  user: User
): Promise<CourierShipmentRecord> {
  const { privateRecord, publicRecord } = buildCourierPayloads({
    ...params,
    ownerId: user.uid,
  });

  const path = `courierShipments/${privateRecord.trackingId}`;
  try {
    const existingSnap = await getDoc(doc(db, 'courierShipments', privateRecord.trackingId));
    if (existingSnap.exists()) {
      const existingData = existingSnap.data();
      return {
        ...privateRecord,
        createdAtIso: timestampToIso(existingData.createdAt),
        updatedAtIso: timestampToIso(existingData.updatedAt),
      };
    }

    const batch = writeBatch(db);
    batch.set(doc(db, 'courierShipments', privateRecord.trackingId), {
      ...privateRecord,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'publicTracking', publicRecord.trackingId), {
      ...publicRecord,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    const nowIso = new Date().toISOString();
    return {
      ...privateRecord,
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveContactInquiryToCloud(
  params: {
    id: string;
    name: string;
    mobile: string;
    topic: string;
    message: string;
  },
  user: User
): Promise<ContactInquiryRecord> {
  const payload = buildContactInquiryPayload({
    ...params,
    ownerId: user.uid,
  });
  const path = `contactInquiries/${payload.id}`;
  try {
    await setDoc(doc(db, 'contactInquiries', payload.id), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const nowIso = new Date().toISOString();
    return {
      ...payload,
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function lookupPublicTrackingFromCloud(
  rawTrackingId: string
): Promise<CourierShipment | null> {
  const cleaned = (rawTrackingId ?? '').trim().toUpperCase().replace(/\s+/g, '');
  if (!/^[A-Z0-9]{6,24}$/.test(cleaned)) return null;

  const path = `publicTracking/${cleaned}`;
  try {
    const snap = await getDoc(doc(db, 'publicTracking', cleaned));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      trackingId: d.trackingId,
      carrier: d.carrier,
      serviceName: d.serviceName,
      senderName: 'Priyanshu Enterprises Desk',
      receiverName: `Consignee (${d.destinationPin})`,
      originCity: d.originCity,
      destinationCity: d.destinationCity,
      destinationPin: d.destinationPin,
      weightGrams: Number(d.weightGrams ?? 0),
      bookedDate: d.bookedDate,
      expectedDelivery: d.expectedDelivery,
      currentStatus: d.currentStatus,
      milestones: Array.isArray(d.milestones) ? d.milestones : [],
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchUserServiceRequests(uid: string): Promise<ServiceRequestRecord[]> {
  const path = 'serviceRequests';
  try {
    const q = query(
      collection(db, 'serviceRequests'),
      where('ownerId', '==', uid),
      limit(25)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => {
        const d = docSnap.data();
        return {
          id: d.id,
          referenceNumber: d.referenceNumber,
          serviceId: d.serviceId,
          title: d.title,
          applicantName: d.applicantName,
          mobile: d.mobile,
          summary: d.summary,
          whatsappMessage: d.whatsappMessage,
          documents: Array.isArray(d.documents) ? d.documents : [],
          formEntries: Array.isArray(d.formEntries) ? d.formEntries : [],
          status: d.status,
          adminNotes: d.adminNotes ?? '',
          ackNumber: d.ackNumber ?? '',
          ownerId: d.ownerId,
          ownerEmail: d.ownerEmail ?? '',
          createdAtIso: timestampToIso(d.createdAt),
          updatedAtIso: timestampToIso(d.updatedAt),
        };
      })
      .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAdminDashboardData(): Promise<{
  serviceRequests: ServiceRequestRecord[];
  courierShipments: CourierShipmentRecord[];
  contactInquiries: ContactInquiryRecord[];
  admins: AdminUserRecord[];
}> {
  try {
    const [svcSnap, courierSnap, inqSnap, adminSnap] = await Promise.all([
      getDocs(query(collection(db, 'serviceRequests'), orderBy('createdAt', 'desc'), limit(50))),
      getDocs(query(collection(db, 'courierShipments'), orderBy('createdAt', 'desc'), limit(50))),
      getDocs(query(collection(db, 'contactInquiries'), orderBy('createdAt', 'desc'), limit(50))),
      getDocs(query(collection(db, 'admins'), limit(25))),
    ]);

    const serviceRequests: ServiceRequestRecord[] = svcSnap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: d.id,
        referenceNumber: d.referenceNumber,
        serviceId: d.serviceId,
        title: d.title,
        applicantName: d.applicantName,
        mobile: d.mobile,
        summary: d.summary,
        whatsappMessage: d.whatsappMessage,
        documents: Array.isArray(d.documents) ? d.documents : [],
        formEntries: Array.isArray(d.formEntries) ? d.formEntries : [],
        status: d.status,
        adminNotes: d.adminNotes ?? '',
        ackNumber: d.ackNumber ?? '',
        ownerId: d.ownerId,
        ownerEmail: d.ownerEmail ?? '',
        createdAtIso: timestampToIso(d.createdAt),
        updatedAtIso: timestampToIso(d.updatedAt),
      };
    });

    const courierShipments: CourierShipmentRecord[] = courierSnap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        trackingId: d.trackingId,
        carrier: d.carrier,
        serviceName: d.serviceName,
        senderName: d.senderName,
        senderMobile: d.senderMobile,
        receiverName: d.receiverName,
        receiverMobile: d.receiverMobile,
        originCity: d.originCity,
        destinationCity: d.destinationCity,
        destinationPin: d.destinationPin,
        weightGrams: Number(d.weightGrams ?? 0),
        totalAmount: Number(d.totalAmount ?? 0),
        parcelContents: d.parcelContents ?? '',
        bookedDate: d.bookedDate,
        expectedDelivery: d.expectedDelivery,
        currentStatus: d.currentStatus,
        milestones: Array.isArray(d.milestones) ? d.milestones : [],
        ownerId: d.ownerId,
        createdAtIso: timestampToIso(d.createdAt),
        updatedAtIso: timestampToIso(d.updatedAt),
      };
    });

    const contactInquiries: ContactInquiryRecord[] = inqSnap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: d.id,
        name: d.name,
        mobile: d.mobile,
        topic: d.topic,
        message: d.message,
        status: d.status,
        adminReplyNote: d.adminReplyNote ?? '',
        ownerId: d.ownerId,
        createdAtIso: timestampToIso(d.createdAt),
        updatedAtIso: timestampToIso(d.updatedAt),
      };
    });

    const admins: AdminUserRecord[] = adminSnap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        uid: d.uid,
        email: d.email,
        displayName: d.displayName,
        role: d.role,
        createdBy: d.createdBy,
        createdAtIso: timestampToIso(d.createdAt),
      };
    });

    return { serviceRequests, courierShipments, contactInquiries, admins };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admin-dashboard');
  }
}

export async function updateServiceRequestAdmin(
  requestId: string,
  updates: {
    status: ServiceRequestStatus;
    adminNotes: string;
    ackNumber: string;
  }
): Promise<void> {
  const safeId = sanitizeId(requestId, 'svc');
  const path = `serviceRequests/${safeId}`;
  try {
    await updateDoc(doc(db, 'serviceRequests', safeId), {
      status: updates.status,
      adminNotes: updates.adminNotes.trim().slice(0, 600),
      ackNumber: updates.ackNumber.trim().slice(0, 64),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteServiceRequestAdmin(requestId: string): Promise<void> {
  const safeId = sanitizeId(requestId, 'svc');
  const path = `serviceRequests/${safeId}`;
  try {
    const attSnap = await getDocs(
      query(collection(db, 'serviceRequests', safeId, 'attachments'), limit(60))
    );
    if (!attSnap.empty) {
      const batch = writeBatch(db);
      for (const d of attSnap.docs) {
        batch.delete(d.ref);
      }
      await batch.commit();
    }
    await deleteDoc(doc(db, 'serviceRequests', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteAttachmentFromServiceRequestAdmin(
  requestId: string,
  attachmentId: string,
  remainingDocs: ServiceDocumentMeta[]
): Promise<void> {
  const safeReqId = sanitizeId(requestId, 'svc');
  const safeAttId = sanitizeId(attachmentId, 'doc');
  const path = `serviceRequests/${safeReqId}/attachments/${safeAttId}`;
  try {
    const attSnap = await getDocs(
      query(collection(db, 'serviceRequests', safeReqId, 'attachments'), limit(60))
    );
    const matchingRefs = attSnap.docs
      .filter((d) => {
        const data = d.data();
        return d.id === safeAttId || data.groupId === safeAttId;
      })
      .map((d) => d.ref);

    if (matchingRefs.length > 0) {
      const batch = writeBatch(db);
      for (const ref of matchingRefs) {
        batch.delete(ref);
      }
      await batch.commit();
    } else {
      await deleteDoc(doc(db, 'serviceRequests', safeReqId, 'attachments', safeAttId));
    }

    await updateDoc(doc(db, 'serviceRequests', safeReqId), {
      documents: remainingDocs,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function updateCourierTrackingAdmin(
  trackingId: string,
  updates: {
    currentStatus: CourierShipment['currentStatus'];
    expectedDelivery: string;
    milestones: TrackingMilestone[];
  }
): Promise<void> {
  const safeId = sanitizeTrackingId(trackingId);
  const path = `courierShipments/${safeId}`;
  const cleanMilestones = updates.milestones.slice(0, 15).map((m) => ({
    timestamp: m.timestamp.trim().slice(0, 60),
    location: m.location.trim().slice(0, 120),
    status: m.status.trim().slice(0, 80),
    detail: m.detail.trim().slice(0, 240),
    completed: Boolean(m.completed),
  }));
  const cleanEta = updates.expectedDelivery.trim().slice(0, 40) || 'In Transit';

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'courierShipments', safeId), {
      currentStatus: updates.currentStatus,
      expectedDelivery: cleanEta,
      milestones: cleanMilestones,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'publicTracking', safeId), {
      currentStatus: updates.currentStatus,
      expectedDelivery: cleanEta,
      milestones: cleanMilestones,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCourierShipmentAdmin(trackingId: string): Promise<void> {
  const safeId = sanitizeTrackingId(trackingId);
  const path = `courierShipments/${safeId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'courierShipments', safeId));
    batch.delete(doc(db, 'publicTracking', safeId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function updateContactInquiryAdmin(
  inquiryId: string,
  updates: {
    status: ContactInquiryStatus;
    adminReplyNote: string;
  }
): Promise<void> {
  const safeId = sanitizeId(inquiryId, 'inq');
  const path = `contactInquiries/${safeId}`;
  try {
    await updateDoc(doc(db, 'contactInquiries', safeId), {
      status: updates.status,
      adminReplyNote: updates.adminReplyNote.trim().slice(0, 600),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteContactInquiryAdmin(inquiryId: string): Promise<void> {
  const safeId = sanitizeId(inquiryId, 'inq');
  const path = `contactInquiries/${safeId}`;
  try {
    await deleteDoc(doc(db, 'contactInquiries', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function addAdminStaffMember(
  params: { uid: string; email: string; displayName: string; role: 'owner' | 'staff' },
  currentAdminUid: string
): Promise<void> {
  const safeUid = sanitizeId(params.uid, 'adm');
  const path = `admins/${safeUid}`;
  try {
    await setDoc(doc(db, 'admins', safeUid), {
      uid: safeUid,
      email: params.email.trim().slice(0, 200),
      displayName: params.displayName.trim().slice(0, 120) || 'Desk Staff',
      role: params.role,
      createdBy: currentAdminUid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeAdminStaffMember(uid: string): Promise<void> {
  const safeUid = sanitizeId(uid, 'adm');
  const path = `admins/${safeUid}`;
  try {
    await deleteDoc(doc(db, 'admins', safeUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchPortalRatesFromCloud(): Promise<PortalRateSettings | null> {
  const path = 'portalSettings/rates';
  try {
    const snap = await getDoc(doc(db, 'portalSettings', 'rates'));
    if (!snap.exists()) return null;
    const d = snap.data();
    const courierRates = sanitizeCourierRates(
      Array.isArray(d.courierRates) ? (d.courierRates as Partial<CourierRateRow>[]) : []
    );
    const serviceFees = Array.isArray(d.serviceFees)
      ? (d.serviceFees as ServiceFeeConfig[])
      : [];
    return {
      id: 'rates',
      courierRates,
      serviceFees,
      updatedBy: typeof d.updatedBy === 'string' ? d.updatedBy : '',
      updatedByEmail: typeof d.updatedByEmail === 'string' ? d.updatedByEmail : '',
      updatedAtIso: timestampToIso(d.updatedAt),
    };
  } catch (error) {
    if (error instanceof Error && error.message.toLowerCase().includes('permission')) {
      return null;
    }
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function savePortalRatesAdmin(
  params: {
    courierRates: Partial<CourierRateRow>[];
    serviceFees: Partial<ServiceFeeConfig>[];
  },
  user: User
): Promise<PortalRateSettings> {
  const payload = buildRateSettingsPayload({
    courierRates: params.courierRates,
    serviceFees: params.serviceFees,
    updatedBy: user.uid,
    updatedByEmail: user.email ?? '',
  });
  const path = 'portalSettings/rates';
  try {
    await setDoc(doc(db, 'portalSettings', 'rates'), {
      ...payload,
      updatedAt: serverTimestamp(),
    });
    return {
      ...payload,
      updatedAtIso: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
