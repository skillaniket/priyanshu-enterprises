export type PageRoute = 'home' | 'services' | 'courier' | 'about' | 'contact' | 'admin';

export type OnlineServiceId =
  | 'new-pan'
  | 'pan-correction'
  | 'instant-epan'
  | 'pan-aadhaar-link'
  | 'itr'
  | 'gst'
  | 'aadhaar-udyam'
  | 'food-license';

export interface UploadedDocument {
  id: string;
  slotLabel: string;
  fileName: string;
  fileSize: number;
  fileType: string;
  dataUrl?: string;
}

export interface FormEntry {
  label: string;
  value: string;
}

export interface ServiceDocumentMeta {
  id?: string;
  slotLabel: string;
  fileName: string;
  fileType?: string;
  fileSize?: number;
}

export interface ServiceAttachmentRecord {
  id: string;
  requestId: string;
  slotLabel: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  dataUrl: string;
  ownerId: string;
  createdAtIso: string;
}

export interface AddressFields {
  flatDoorBuilding: string;
  roadStreetSector: string;
  postOffice: string;
  areaLocalityCity: string;
  district: string;
  stateUT: string;
  country: string;
  pinCode: string;
}

export interface NewPanFormData {
  // 1. Name & Aadhaar Name
  firstName: string;
  middleName: string;
  lastName: string;
  nameAsPerAadhaar: string;
  // 2-4 Personal
  gender: 'Male' | 'Female' | 'Transgender' | '';
  dobDay: string;
  dobMonth: string;
  dobYear: string;
  aadhaarNumber: string;
  // 5-6 Addresses
  residenceAddress: AddressFields;
  hasOfficeAddress: boolean;
  officeAddress: AddressFields;
  // 7-9 Status & Foreign
  residentialStatus: 'Resident' | 'Non Resident' | 'Resident but Not Ordinarily Resident' | '';
  passportNumber: string;
  tinNumber: string;
  // 10 Contact
  countryCode: string;
  mobileNumber: string;
  emailId: string;
  stdCode: string;
  landlineNumber: string;
  // 11 Part B - Source of Income
  sourcesOfIncome: string[];
  // 12-15 Part C - Details of Parents
  isSingleParent: 'Yes' | 'No' | '';
  fatherFirstName: string;
  fatherMiddleName: string;
  fatherLastName: string;
  motherFirstName: string;
  motherMiddleName: string;
  motherLastName: string;
  parentToPrint: 'Father' | 'Mother' | '';
  // 16 Part D - Assessing Officer (AO Code)
  aoAreaCode: string;
  aoType: string;
  aoRangeCode: string;
  aoNumber: string;
  // 17-21 Part E - Representative Assessee
  hasRepresentativeAssessee: boolean;
  raFirstName: string;
  raMiddleName: string;
  raLastName: string;
  raPan: string;
  raAadhaar: string;
  raAddress: AddressFields;
  raMobile: string;
  raEmail: string;
  // 22 Part F - Communication Address
  communicationAddress: 'Residence Address' | 'Representative Assessee Address' | 'Office Address';
  // 23-24 Part G - Document Proofs & Declaration
  proofOfIdentityType: string;
  proofOfAddressType: string;
  proofOfDobType: string;
  verifierName: string;
  verifierCapacity: 'Self' | 'Representative Assessee';
  declarationPlace: string;
  declarationDate: string;
  designation: string;
  declarationAccepted: boolean;
}

export interface PanCorrectionFormData {
  existingPan: string;
  aadhaarNumber: string;
  // Tick boxes matching PAN CR-01
  tickName: boolean;
  firstName: string;
  middleName: string;
  lastName: string;
  nameAsPerAadhaar: string;

  tickGender: boolean;
  gender: 'Male' | 'Female' | 'Transgender' | '';

  tickDob: boolean;
  dobDay: string;
  dobMonth: string;
  dobYear: string;

  tickAddress: boolean;
  addressType: 'Residence' | 'Office';
  address: AddressFields;

  tickPassport: boolean;
  passportNumber: string;

  tickTin: boolean;
  tinNumber: string;

  tickContact: boolean;
  countryCode: string;
  mobileNumber: string;
  emailId: string;
  countryIsdCode: string;
  areaStdCode: string;
  landlineNumber: string;

  // Part B - Parents
  tickFatherName: boolean;
  fatherFirstName: string;
  fatherMiddleName: string;
  fatherLastName: string;

  tickMotherName: boolean;
  motherFirstName: string;
  motherMiddleName: string;
  motherLastName: string;

  parentToPrint: 'Father' | 'Mother' | '';

  // Part C - Proofs & Verification
  submittedIdentity: boolean;
  submittedAddress: boolean;
  submittedDob: boolean;
  submittedChangeProof: boolean;
  submittedPanCopy: boolean;
  proofOfIdentityType: string;
  proofOfAddressType: string;
  proofOfDobType: string;
  proofOfChangeType: string;
  verifierName: string;
  verifierCapacity: 'Self' | 'Representative Assessee';
  declarationPlace: string;
  declarationDate: string;
  declarationAccepted: boolean;
}

export interface SimpleServiceFormData {
  fullName: string;
  mobileNumber: string;
  emailId: string;
  panNumber: string;
  aadhaarNumber: string;
  dob: string;
  // Service-specific extras
  assessmentYear: string;
  incomeCategory: string;
  gstServiceType: string;
  udyamActivity: string;
  fssaiCategory: string;
  businessName: string;
  businessConstitution: string;
  address: string;
  pinCode: string;
  notes: string;
  consentAccepted: boolean;
}

export interface SavedSubmission {
  id: string;
  referenceNumber: string;
  category: 'service' | 'courier';
  serviceId?: OnlineServiceId;
  title: string;
  applicantName: string;
  mobile: string;
  summary: string;
  whatsappMessage: string;
  documents: ServiceDocumentMeta[];
  formEntries?: FormEntry[];
  createdAt: string;
  status: string;
}

export type CourierServiceType =
  | 'dtdc-courier'
  | 'dtdc-economy'
  | 'express-air'
  | 'surface-cargo'
  | 'document-envelope';

export type CourierZone =
  | 'local'
  | 'within-state'
  | 'metro'
  | 'rest-of-india'
  | 'north-east-jk';

export interface TrackingMilestone {
  timestamp: string;
  location: string;
  status: string;
  detail: string;
  completed: boolean;
}

export interface CourierShipment {
  trackingId: string;
  carrier: string;
  serviceName: string;
  senderName: string;
  receiverName: string;
  originCity: string;
  destinationCity: string;
  destinationPin: string;
  weightGrams: number;
  bookedDate: string;
  expectedDelivery: string;
  currentStatus: 'Booked' | 'Dispatched' | 'In Transit' | 'Out for Delivery' | 'Delivered';
  milestones: TrackingMilestone[];
}

export type ServiceRequestStatus =
  | 'Submitted'
  | 'Under Review'
  | 'Processing'
  | 'Ready'
  | 'Completed';

export interface ServiceRequestRecord {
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
  status: ServiceRequestStatus;
  adminNotes: string;
  ackNumber: string;
  ownerId: string;
  ownerEmail: string;
  createdAtIso: string;
  updatedAtIso: string;
}

export interface CourierShipmentRecord extends CourierShipment {
  senderMobile: string;
  receiverMobile: string;
  totalAmount: number;
  parcelContents: string;
  ownerId: string;
  createdAtIso: string;
  updatedAtIso: string;
}

export type ContactInquiryStatus = 'New' | 'Replied' | 'Resolved';

export interface ContactInquiryRecord {
  id: string;
  name: string;
  mobile: string;
  topic: string;
  message: string;
  status: ContactInquiryStatus;
  adminReplyNote: string;
  ownerId: string;
  createdAtIso: string;
  updatedAtIso: string;
}

export interface AdminUserRecord {
  uid: string;
  email: string;
  displayName: string;
  role: 'owner' | 'staff';
  createdBy: string;
  createdAtIso: string;
}

export interface CourierRateRow {
  serviceType: CourierServiceType;
  serviceLabel: string;
  carrierBadge: string;
  deliveryEta: string;
  ratesByWeight: {
    upTo50g: number;
    upTo200g: number;
    upTo500g: number;
    upTo1000g: number;
    extraPer500g: number;
  };
  zoneMultipliers: Record<CourierZone, number>;
}

export interface ServiceFeeConfig {
  id: OnlineServiceId;
  govtAndServiceFee: string;
  processingTime: string;
}

export interface PortalRateSettings {
  id: 'rates';
  courierRates: CourierRateRow[];
  serviceFees: ServiceFeeConfig[];
  updatedBy: string;
  updatedByEmail: string;
  updatedAtIso: string;
}

