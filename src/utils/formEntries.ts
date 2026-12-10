import {
  AddressFields,
  FormEntry,
  NewPanFormData,
  OnlineServiceId,
  PanCorrectionFormData,
  SimpleServiceFormData,
} from '../types/portal';

function formatAddress(addr: AddressFields): string {
  return [
    addr.flatDoorBuilding,
    addr.roadStreetSector,
    addr.postOffice,
    addr.areaLocalityCity,
    addr.district,
    addr.stateUT,
    addr.country,
    addr.pinCode ? `PIN ${addr.pinCode}` : '',
  ]
    .filter((p) => p && p.trim().length > 0)
    .join(', ');
}

function pushEntry(list: FormEntry[], label: string, value: string | undefined): void {
  const cleaned = (value ?? '').trim();
  if (!cleaned) return;
  list.push({ label: label.slice(0, 60), value: cleaned.slice(0, 220) });
}

export function buildNewPanFormEntries(data: NewPanFormData): FormEntry[] {
  const entries: FormEntry[] = [];
  const fullName = [data.firstName, data.middleName, data.lastName].filter(Boolean).join(' ').trim();
  pushEntry(entries, 'Full Name (Part A)', fullName);
  pushEntry(entries, 'Name as per Aadhaar', data.nameAsPerAadhaar);
  pushEntry(entries, 'Gender', data.gender);
  pushEntry(
    entries,
    'Date of Birth',
    [data.dobDay, data.dobMonth, data.dobYear].filter(Boolean).join('/')
  );
  pushEntry(entries, 'Aadhaar Number', data.aadhaarNumber);
  pushEntry(entries, 'Residence Address', formatAddress(data.residenceAddress));
  if (data.hasOfficeAddress) {
    pushEntry(entries, 'Office Address', formatAddress(data.officeAddress));
  }
  pushEntry(entries, 'Residential Status', data.residentialStatus);
  pushEntry(entries, 'Passport / TIN', [data.passportNumber, data.tinNumber].filter(Boolean).join(' / '));
  pushEntry(entries, 'Mobile Number', `${data.countryCode} ${data.mobileNumber}`.trim());
  pushEntry(entries, 'Email ID', data.emailId);
  pushEntry(entries, 'Sources of Income', data.sourcesOfIncome.join(', '));
  pushEntry(entries, 'Single Parent', data.isSingleParent);
  pushEntry(
    entries,
    "Father's Name",
    [data.fatherFirstName, data.fatherMiddleName, data.fatherLastName].filter(Boolean).join(' ')
  );
  pushEntry(
    entries,
    "Mother's Name",
    [data.motherFirstName, data.motherMiddleName, data.motherLastName].filter(Boolean).join(' ')
  );
  pushEntry(entries, 'Parent Printed on PAN', data.parentToPrint);
  const aoCode = [data.aoAreaCode, data.aoType, data.aoRangeCode, data.aoNumber]
    .filter(Boolean)
    .join(' - ');
  pushEntry(entries, 'AO Code', aoCode);
  pushEntry(entries, 'Communication Address', data.communicationAddress);
  pushEntry(entries, 'Proof of Identity (POI)', data.proofOfIdentityType);
  pushEntry(entries, 'Proof of Address (POA)', data.proofOfAddressType);
  pushEntry(entries, 'Proof of DOB', data.proofOfDobType);
  pushEntry(entries, 'Verifier & Capacity', `${data.verifierName} (${data.verifierCapacity})`);
  pushEntry(entries, 'Place & Date', `${data.declarationPlace} · ${data.declarationDate}`);
  return entries.slice(0, 45);
}

export function buildPanCorrectionFormEntries(data: PanCorrectionFormData): FormEntry[] {
  const entries: FormEntry[] = [];
  const ticks: string[] = [];
  if (data.tickName) ticks.push('Name');
  if (data.tickGender) ticks.push('Gender');
  if (data.tickDob) ticks.push('DOB');
  if (data.tickAddress) ticks.push('Address');
  if (data.tickPassport) ticks.push('Passport');
  if (data.tickTin) ticks.push('TIN');
  if (data.tickContact) ticks.push('Contact');
  if (data.tickFatherName) ticks.push('Father Name');
  if (data.tickMotherName) ticks.push('Mother Name');

  pushEntry(entries, 'Existing PAN Number', data.existingPan);
  pushEntry(entries, 'Aadhaar Number', data.aadhaarNumber);
  pushEntry(entries, 'Corrections Requested', ticks.join(', '));

  const name = [data.firstName, data.middleName, data.lastName].filter(Boolean).join(' ').trim();
  pushEntry(entries, 'Updated Name', name);
  pushEntry(entries, 'Name as per Aadhaar', data.nameAsPerAadhaar);
  if (data.tickGender) pushEntry(entries, 'Updated Gender', data.gender);
  if (data.tickDob) {
    pushEntry(
      entries,
      'Updated Date of Birth',
      [data.dobDay, data.dobMonth, data.dobYear].filter(Boolean).join('/')
    );
  }
  if (data.tickAddress) {
    pushEntry(entries, `Address (${data.addressType})`, formatAddress(data.address));
  }
  pushEntry(entries, 'Mobile Number', `${data.countryCode} ${data.mobileNumber}`.trim());
  pushEntry(entries, 'Email ID', data.emailId);
  pushEntry(
    entries,
    "Father's Name",
    [data.fatherFirstName, data.fatherMiddleName, data.fatherLastName].filter(Boolean).join(' ')
  );
  pushEntry(
    entries,
    "Mother's Name",
    [data.motherFirstName, data.motherMiddleName, data.motherLastName].filter(Boolean).join(' ')
  );
  pushEntry(entries, 'Parent Printed on PAN', data.parentToPrint);
  pushEntry(entries, 'Proof of Identity (POI)', data.proofOfIdentityType);
  pushEntry(entries, 'Proof of Address (POA)', data.proofOfAddressType);
  pushEntry(entries, 'Proof of DOB', data.proofOfDobType);
  pushEntry(entries, 'Proof of Change', data.proofOfChangeType);
  pushEntry(entries, 'Verifier & Capacity', `${data.verifierName} (${data.verifierCapacity})`);
  pushEntry(entries, 'Place & Date', `${data.declarationPlace} · ${data.declarationDate}`);
  return entries.slice(0, 45);
}

export function buildSimpleServiceFormEntries(
  serviceId: OnlineServiceId,
  data: SimpleServiceFormData
): FormEntry[] {
  const entries: FormEntry[] = [];
  pushEntry(entries, 'Applicant Full Name', data.fullName);
  pushEntry(entries, 'Mobile Number', data.mobileNumber);
  pushEntry(entries, 'Email ID', data.emailId);
  pushEntry(entries, 'PAN Number', data.panNumber);
  pushEntry(entries, 'Aadhaar Number', data.aadhaarNumber);
  pushEntry(entries, 'Date of Birth', data.dob);

  if (serviceId === 'itr') {
    pushEntry(entries, 'Assessment Year', data.assessmentYear);
    pushEntry(entries, 'Income Category', data.incomeCategory);
  }
  if (serviceId === 'gst') {
    pushEntry(entries, 'GST Service Type', data.gstServiceType);
    pushEntry(entries, 'Business Constitution', data.businessConstitution);
    pushEntry(entries, 'Trade / Business Name', data.businessName);
    pushEntry(entries, 'Business PIN Code', data.pinCode);
  }
  if (serviceId === 'aadhaar-udyam') {
    pushEntry(entries, 'Major Activity', data.udyamActivity);
    pushEntry(entries, 'Organisation Type', data.businessConstitution);
    pushEntry(entries, 'Enterprise / Shop Name', data.businessName);
    pushEntry(entries, 'Enterprise PIN Code', data.pinCode);
  }
  if (serviceId === 'food-license') {
    pushEntry(entries, 'FSSAI Licence Type', data.fssaiCategory);
    pushEntry(entries, 'Kind of Food Business', data.businessConstitution);
    pushEntry(entries, 'Food Business / Shop Name', data.businessName);
    pushEntry(entries, 'Shop PIN Code', data.pinCode);
  }
  pushEntry(entries, 'Remarks / Instructions', data.notes);
  return entries.slice(0, 45);
}
