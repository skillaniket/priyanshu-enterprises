import {
  AddressFields,
  NewPanFormData,
  OnlineServiceId,
  PanCorrectionFormData,
  SimpleServiceFormData,
} from '../types/portal';

export function isValidPAN(pan: string): boolean {
  return /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(pan.trim().toUpperCase());
}

export function isValidAadhaar(aadhaar: string): boolean {
  return /^\d{12}$/.test(aadhaar.replace(/\s+/g, ''));
}

export function isValidMobile(mobile: string): boolean {
  return /^[6-9]\d{9}$/.test(mobile.trim());
}

export function isValidPincode(pin: string): boolean {
  return /^\d{6}$/.test(pin.trim());
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function isValidDateParts(day: string, month: string, year: string): boolean {
  if (!/^\d{1,2}$/.test(day) || !/^\d{1,2}$/.test(month) || !/^\d{4}$/.test(year)) {
    return false;
  }
  const d = Number(day);
  const m = Number(month);
  const y = Number(year);
  if (y < 1900 || y > 2026 || m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

export function emptyAddress(): AddressFields {
  return {
    flatDoorBuilding: '',
    roadStreetSector: '',
    postOffice: '',
    areaLocalityCity: '',
    district: '',
    stateUT: '',
    country: 'India',
    pinCode: '',
  };
}

export function validateNewPanForm(data: NewPanFormData): Record<string, string> {
  const errors: Record<string, string> = {};

  if (!data.lastName.trim() && !data.firstName.trim()) {
    errors.firstName = 'Applicant First or Last Name is required';
  }
  if (!data.nameAsPerAadhaar.trim()) {
    errors.nameAsPerAadhaar = 'Name as per Aadhaar is required';
  }
  if (!data.gender) {
    errors.gender = 'Select applicant gender';
  }
  if (!isValidDateParts(data.dobDay, data.dobMonth, data.dobYear)) {
    errors.dob = 'Enter valid Date of Birth (DD / MM / YYYY)';
  }
  if (!isValidAadhaar(data.aadhaarNumber)) {
    errors.aadhaarNumber = 'Enter a valid 12-digit Aadhaar Number';
  }
  if (!data.residenceAddress.areaLocalityCity.trim()) {
    errors.residenceCity = 'Area / Locality / Town / City is required';
  }
  if (!data.residenceAddress.district.trim()) {
    errors.residenceDistrict = 'District is required';
  }
  if (!data.residenceAddress.stateUT.trim()) {
    errors.residenceState = 'State / Union Territory is required';
  }
  if (!isValidPincode(data.residenceAddress.pinCode)) {
    errors.residencePin = 'Enter a valid 6-digit PIN code';
  }
  if (!data.residentialStatus) {
    errors.residentialStatus = 'Select residential status';
  }
  if (
    (data.residentialStatus === 'Non Resident' ||
      data.residentialStatus === 'Resident but Not Ordinarily Resident') &&
    !data.passportNumber.trim()
  ) {
    errors.passportNumber = 'Passport Number is mandatory for NRI / RNOR applicants';
  }
  if (!isValidMobile(data.mobileNumber)) {
    errors.mobileNumber = 'Enter a valid 10-digit mobile number';
  }
  if (!isValidEmail(data.emailId)) {
    errors.emailId = 'Enter a valid email address';
  }
  if (data.sourcesOfIncome.length === 0) {
    errors.sourcesOfIncome = 'Select at least one Source of Income (or No Income)';
  }
  if (!data.fatherFirstName.trim() && !data.fatherLastName.trim() && data.isSingleParent !== 'Yes') {
    errors.fatherName = 'Father name is required unless mother is a single parent';
  }
  if (!data.parentToPrint) {
    errors.parentToPrint = 'Select which parent name to print on PAN card';
  }
  if (!data.verifierName.trim()) {
    errors.verifierName = 'Enter applicant name in Verification & Declaration';
  }
  if (!data.declarationPlace.trim()) {
    errors.declarationPlace = 'Enter Place in Verification';
  }
  if (!data.declarationAccepted) {
    errors.declarationAccepted = 'Please confirm the declaration checkbox';
  }

  return errors;
}

export function validatePanCorrectionForm(data: PanCorrectionFormData): Record<string, string> {
  const errors: Record<string, string> = {};

  if (!isValidPAN(data.existingPan)) {
    errors.existingPan = 'Enter a valid 10-character PAN (e.g., ABCDE1234F)';
  }
  if (!isValidAadhaar(data.aadhaarNumber)) {
    errors.aadhaarNumber = 'Enter a valid 12-digit Aadhaar Number';
  }

  const anyTicked =
    data.tickName ||
    data.tickGender ||
    data.tickDob ||
    data.tickAddress ||
    data.tickPassport ||
    data.tickTin ||
    data.tickContact ||
    data.tickFatherName ||
    data.tickMotherName;

  if (!anyTicked) {
    errors.tickSelection = 'Tick at least one field checkbox in Part A or Part B to request correction';
  }

  if (data.tickName && !data.firstName.trim() && !data.lastName.trim()) {
    errors.firstName = 'Provide the corrected First or Last Name';
  }
  if (data.tickGender && !data.gender) {
    errors.gender = 'Select corrected Gender';
  }
  if (data.tickDob && !isValidDateParts(data.dobDay, data.dobMonth, data.dobYear)) {
    errors.dob = 'Enter valid corrected Date of Birth (DD / MM / YYYY)';
  }
  if (data.tickAddress && !isValidPincode(data.address.pinCode)) {
    errors.addressPin = 'Enter a valid 6-digit PIN code for updated address';
  }
  if (data.tickContact) {
    if (!isValidMobile(data.mobileNumber)) {
      errors.mobileNumber = 'Enter a valid 10-digit mobile number';
    }
    if (!isValidEmail(data.emailId)) {
      errors.emailId = 'Enter a valid email address';
    }
  } else if (data.mobileNumber.trim() && !isValidMobile(data.mobileNumber)) {
    errors.mobileNumber = 'Mobile number must be 10 digits';
  }

  if (!data.verifierName.trim()) {
    errors.verifierName = 'Enter applicant name in Verification & Declaration';
  }
  if (!data.declarationPlace.trim()) {
    errors.declarationPlace = 'Enter Place in Verification';
  }
  if (!data.declarationAccepted) {
    errors.declarationAccepted = 'Please confirm the declaration checkbox';
  }

  return errors;
}

export function validateSimpleServiceForm(
  serviceId: Exclude<OnlineServiceId, 'new-pan' | 'pan-correction'>,
  data: SimpleServiceFormData
): Record<string, string> {
  const errors: Record<string, string> = {};

  if (!data.fullName.trim()) {
    errors.fullName = 'Applicant full name is required';
  }
  if (!isValidMobile(data.mobileNumber)) {
    errors.mobileNumber = 'Enter a valid 10-digit mobile number';
  }
  if (data.emailId.trim() && !isValidEmail(data.emailId)) {
    errors.emailId = 'Enter a valid email address';
  }

  if (serviceId === 'instant-epan') {
    if (!isValidAadhaar(data.aadhaarNumber)) {
      errors.aadhaarNumber = 'Enter a valid 12-digit Aadhaar Number';
    }
    if (!data.dob.trim()) {
      errors.dob = 'Date of birth is required';
    }
  }

  if (serviceId === 'pan-aadhaar-link') {
    if (!isValidPAN(data.panNumber)) {
      errors.panNumber = 'Enter a valid 10-character PAN (e.g., ABCDE1234F)';
    }
    if (!isValidAadhaar(data.aadhaarNumber)) {
      errors.aadhaarNumber = 'Enter a valid 12-digit Aadhaar Number';
    }
  }

  if (serviceId === 'itr') {
    if (!isValidPAN(data.panNumber)) {
      errors.panNumber = 'Enter a valid 10-character PAN';
    }
    if (!isValidAadhaar(data.aadhaarNumber)) {
      errors.aadhaarNumber = 'Enter a valid 12-digit Aadhaar Number';
    }
    if (!data.incomeCategory.trim()) {
      errors.incomeCategory = 'Select primary income category';
    }
  }

  if (serviceId === 'gst') {
    if (!isValidPAN(data.panNumber)) {
      errors.panNumber = 'Enter proprietor / business PAN';
    }
    if (!data.businessName.trim()) {
      errors.businessName = 'Business / Trade Name is required';
    }
    if (!isValidPincode(data.pinCode)) {
      errors.pinCode = 'Enter a valid 6-digit business PIN code';
    }
  }

  if (serviceId === 'aadhaar-udyam') {
    if (!isValidPAN(data.panNumber)) {
      errors.panNumber = 'Enter valid 10-character PAN of Proprietor / Firm';
    }
    if (!isValidAadhaar(data.aadhaarNumber)) {
      errors.aadhaarNumber = 'Enter valid 12-digit Aadhaar Number linked with mobile';
    }
    if (!data.businessName.trim()) {
      errors.businessName = 'Enterprise / Shop Name is required';
    }
    if (!isValidPincode(data.pinCode)) {
      errors.pinCode = 'Enter a valid 6-digit enterprise PIN code';
    }
  }

  if (serviceId === 'food-license') {
    if (!isValidPAN(data.panNumber)) {
      errors.panNumber = 'Enter valid 10-character PAN of Food Business Operator';
    }
    if (!isValidAadhaar(data.aadhaarNumber)) {
      errors.aadhaarNumber = 'Enter valid 12-digit Aadhaar Number';
    }
    if (!data.businessName.trim()) {
      errors.businessName = 'Food Business / Shop Name is required';
    }
    if (!isValidPincode(data.pinCode)) {
      errors.pinCode = 'Enter a valid 6-digit shop PIN code';
    }
  }

  if (!data.consentAccepted) {
    errors.consentAccepted = 'Please confirm authorization for Priyanshu Enterprises to process';
  }

  return errors;
}

export function buildServiceWhatsAppMessage(params: {
  serviceTitle: string;
  referenceNumber: string;
  applicantName: string;
  mobile: string;
  keyDetails: string[];
  uploadedDocs: { slotLabel: string; fileName: string }[];
}): string {
  const docLines =
    params.uploadedDocs.length > 0
      ? params.uploadedDocs.map((d) => `- ${d.slotLabel}: ${d.fileName}`).join('\n')
      : '- Documents will be shared directly in WhatsApp chat';

  return [
    `*PRIYANSHU ENTERPRISES — SERVICE REQUEST*`,
    `Reference ID: ${params.referenceNumber}`,
    `Service: ${params.serviceTitle}`,
    `Applicant: ${params.applicantName}`,
    `Mobile: ${params.mobile}`,
    ...params.keyDetails,
    `Uploaded Documents:`,
    docLines,
    `Please verify and start processing my application.`,
  ].join('\n');
}
