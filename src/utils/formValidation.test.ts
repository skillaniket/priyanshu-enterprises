import test from 'node:test';
import assert from 'node:assert/strict';
import {
  emptyAddress,
  isValidAadhaar,
  isValidDateParts,
  isValidPAN,
  validateNewPanForm,
  validatePanCorrectionForm,
  validateSimpleServiceForm,
} from './formValidation';
import { NewPanFormData, PanCorrectionFormData } from '../types/portal';

test('PAN and Aadhaar validators enforce exact Indian formats', () => {
  assert.equal(isValidPAN('ABCDE1234F'), true);
  assert.equal(isValidPAN('abcde1234f'), true);
  assert.equal(isValidPAN('12345ABCDE'), false);
  assert.equal(isValidAadhaar('1234 5678 9012'), true);
  assert.equal(isValidAadhaar('12345'), false);
  assert.equal(isValidDateParts('29', '02', '2000'), true);
  assert.equal(isValidDateParts('31', '02', '2001'), false);
});

test('validateNewPanForm requires Part A, C, and Verification fields', () => {
  const base: NewPanFormData = {
    firstName: 'Priyanshu',
    middleName: '',
    lastName: 'Verma',
    nameAsPerAadhaar: 'Priyanshu Verma',
    gender: 'Male',
    dobDay: '15',
    dobMonth: '08',
    dobYear: '1998',
    aadhaarNumber: '123456789012',
    residenceAddress: {
      ...emptyAddress(),
      areaLocalityCity: 'Civil Lines',
      district: 'Prayagraj',
      stateUT: 'Uttar Pradesh',
      pinCode: '211001',
    },
    hasOfficeAddress: false,
    officeAddress: emptyAddress(),
    residentialStatus: 'Resident',
    passportNumber: '',
    tinNumber: '',
    countryCode: '+91',
    mobileNumber: '9839045120',
    emailId: 'priyanshu@example.com',
    stdCode: '',
    landlineNumber: '',
    sourcesOfIncome: ['Income from Business/Profession'],
    isSingleParent: 'No',
    fatherFirstName: 'Rajesh',
    fatherMiddleName: '',
    fatherLastName: 'Verma',
    motherFirstName: 'Sunita',
    motherMiddleName: '',
    motherLastName: 'Verma',
    parentToPrint: 'Father',
    aoAreaCode: 'LKO',
    aoType: 'W',
    aoRangeCode: '12',
    aoNumber: '3',
    hasRepresentativeAssessee: false,
    raFirstName: '',
    raMiddleName: '',
    raLastName: '',
    raPan: '',
    raAadhaar: '',
    raAddress: emptyAddress(),
    raMobile: '',
    raEmail: '',
    communicationAddress: 'Residence Address',
    proofOfIdentityType: 'Aadhaar Card issued by UIDAI',
    proofOfAddressType: 'Aadhaar Card issued by UIDAI',
    proofOfDobType: 'Aadhaar Card issued by UIDAI',
    verifierName: 'Priyanshu Verma',
    verifierCapacity: 'Self',
    declarationPlace: 'Prayagraj',
    declarationDate: '2026-12-09',
    designation: 'Self',
    declarationAccepted: true,
  };

  assert.deepEqual(validateNewPanForm(base), {});

  const bad = validateNewPanForm({
    ...base,
    residentialStatus: 'Non Resident',
    passportNumber: '',
    declarationAccepted: false,
  });
  assert.ok(bad.passportNumber);
  assert.ok(bad.declarationAccepted);
});

test('validatePanCorrectionForm rejects submission when no correction box is ticked', () => {
  const form: PanCorrectionFormData = {
    existingPan: 'ABCDE1234F',
    aadhaarNumber: '123456789012',
    tickName: false,
    firstName: '',
    middleName: '',
    lastName: '',
    nameAsPerAadhaar: '',
    tickGender: false,
    gender: '',
    tickDob: false,
    dobDay: '',
    dobMonth: '',
    dobYear: '',
    tickAddress: false,
    addressType: 'Residence',
    address: emptyAddress(),
    tickPassport: false,
    passportNumber: '',
    tickTin: false,
    tinNumber: '',
    tickContact: false,
    countryCode: '+91',
    mobileNumber: '',
    emailId: '',
    countryIsdCode: '+91',
    areaStdCode: '',
    landlineNumber: '',
    tickFatherName: false,
    fatherFirstName: '',
    fatherMiddleName: '',
    fatherLastName: '',
    tickMotherName: false,
    motherFirstName: '',
    motherMiddleName: '',
    motherLastName: '',
    parentToPrint: 'Father',
    submittedIdentity: true,
    submittedAddress: true,
    submittedDob: true,
    submittedChangeProof: true,
    submittedPanCopy: true,
    proofOfIdentityType: 'Aadhaar Card issued by UIDAI',
    proofOfAddressType: 'Aadhaar Card issued by UIDAI',
    proofOfDobType: 'Aadhaar Card issued by UIDAI',
    proofOfChangeType: 'Matriculation (10th) Certificate',
    verifierName: 'Priyanshu Verma',
    verifierCapacity: 'Self',
    declarationPlace: 'Prayagraj',
    declarationDate: '2026-12-09',
    declarationAccepted: true,
  };

  const errsNoTick = validatePanCorrectionForm(form);
  assert.ok(errsNoTick.tickSelection);

  const errsValid = validatePanCorrectionForm({
    ...form,
    tickName: true,
    firstName: 'Priyanshu',
    lastName: 'Verma',
  });
  assert.deepEqual(errsValid, {});
});

test('validateSimpleServiceForm validates GST and PAN-Aadhaar Link inputs', () => {
  const gstErrs = validateSimpleServiceForm('gst', {
    fullName: 'Priyanshu',
    mobileNumber: '9839045120',
    emailId: '',
    panNumber: 'INVALID',
    aadhaarNumber: '',
    dob: '',
    assessmentYear: '',
    incomeCategory: '',
    gstServiceType: 'New GST Registration',
    udyamActivity: 'Services',
    fssaiCategory: '',
    businessName: '',
    businessConstitution: 'Proprietorship',
    address: '',
    pinCode: '123',
    notes: '',
    consentAccepted: true,
  });
  assert.ok(gstErrs.panNumber);
  assert.ok(gstErrs.businessName);
  assert.ok(gstErrs.pinCode);

  const udyamErrs = validateSimpleServiceForm('aadhaar-udyam', {
    fullName: 'Priyanshu Verma',
    mobileNumber: '8528458256',
    emailId: 'pccafe.ald@gmail.com',
    panNumber: 'ABCDE1234F',
    aadhaarNumber: '12345',
    dob: '',
    assessmentYear: '',
    incomeCategory: '',
    gstServiceType: '',
    udyamActivity: 'Services',
    fssaiCategory: '',
    businessName: '',
    businessConstitution: 'Proprietorship',
    address: '',
    pinCode: '211002',
    notes: '',
    consentAccepted: true,
  });
  assert.ok(udyamErrs.aadhaarNumber);
  assert.ok(udyamErrs.businessName);
  assert.equal(udyamErrs.panNumber, undefined);
  assert.equal(udyamErrs.pinCode, undefined);

  const foodErrs = validateSimpleServiceForm('food-license', {
    fullName: 'Priyanshu Verma',
    mobileNumber: '8528458256',
    emailId: 'pccafe.ald@gmail.com',
    panNumber: 'ABCDE1234F',
    aadhaarNumber: '123456789012',
    dob: '',
    assessmentYear: '',
    incomeCategory: '',
    gstServiceType: '',
    udyamActivity: '',
    fssaiCategory: 'Basic FSSAI Registration (Turnover up to Rs. 12 Lakh)',
    businessName: 'Prayag Sweets',
    businessConstitution: 'Sweet Shop / Bakery / Snacks',
    address: '',
    pinCode: '211002',
    notes: '',
    consentAccepted: true,
  });
  assert.deepEqual(foodErrs, {});
});
