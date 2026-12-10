import { jsPDF } from 'jspdf';
import { CAFE_CONTACT } from '../data/servicesData';
import { FormEntry, ServiceDocumentMeta, UploadedDocument } from '../types/portal';

export interface PrintablePdfInput {
  referenceNumber: string;
  title: string;
  applicantName: string;
  mobile: string;
  status: string;
  createdAt: string;
  ackNumber?: string;
  adminNotes?: string;
  summary: string;
  formEntries?: FormEntry[];
  documents?: (UploadedDocument | ServiceDocumentMeta)[];
}

function getImageFormat(fileType?: string, dataUrl?: string): 'JPEG' | 'PNG' | null {
  const hint = `${fileType ?? ''} ${dataUrl?.slice(0, 40) ?? ''}`.toLowerCase();
  if (hint.includes('png')) return 'PNG';
  if (hint.includes('jpeg') || hint.includes('jpg')) return 'JPEG';
  return null;
}

export function buildApplicationPdfDocument(input: PrintablePdfInput): jsPDF {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;
  let y = 14;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageHeight - 16) {
      doc.addPage();
      y = 16;
    }
  };

  // Header Banner
  doc.setFillColor(30, 58, 138); // Deep Navy Blue
  doc.rect(margin, y, contentWidth, 22, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('PRIYANSHU ENTERPRISES', margin + 4, y + 8);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text('Online Citizen Services & Express Courier Solutions', margin + 4, y + 13.5);
  doc.text(`${CAFE_CONTACT.address} · WhatsApp: ${CAFE_CONTACT.phoneDisplay}`, margin + 4, y + 18.5);
  y += 27;

  // Application Title & Reference Box
  doc.setDrawColor(185, 28, 28); // Red accent border
  doc.setFillColor(254, 242, 242);
  doc.rect(margin, y, contentWidth, 24, 'FD');

  doc.setTextColor(153, 27, 27);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(doc.splitTextToSize(input.title, contentWidth - 8), margin + 4, y + 6.5);

  doc.setTextColor(15, 23, 42);
  doc.setFont('courier', 'bold');
  doc.setFontSize(9.5);
  doc.text(`Ref No: ${input.referenceNumber}`, margin + 4, y + 14);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  const dateLabel = new Date(input.createdAt || Date.now()).toLocaleString('en-IN');
  doc.text(`Submitted: ${dateLabel}   |   Status: ${input.status}`, margin + 4, y + 19.5);
  y += 29;

  // Key Applicant Info
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('Applicant Summary', margin, y);
  y += 4;
  doc.setDrawColor(203, 213, 225);
  doc.line(margin, y, pageWidth - margin, y);
  y += 5;

  const metaRows: [string, string][] = [
    ['Applicant Name', input.applicantName],
    ['Mobile Number', input.mobile],
  ];
  if (input.ackNumber) metaRows.push(['Portal Ack / Receipt No.', input.ackNumber]);
  if (input.adminNotes) metaRows.push(['Desk / Admin Notes', input.adminNotes]);
  if (input.summary) metaRows.push(['Summary', input.summary]);

  for (const [k, v] of metaRows) {
    const valLines = doc.splitTextToSize(v || '—', contentWidth - 48);
    const rowHeight = Math.max(6, valLines.length * 4.5 + 2);
    ensureSpace(rowHeight);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text(`${k}:`, margin, y);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(15, 23, 42);
    doc.text(valLines, margin + 46, y);
    y += rowHeight;
  }

  // Detailed Form Entries
  if (input.formEntries && input.formEntries.length > 0) {
    y += 3;
    ensureSpace(14);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text('Filled Application Form Details', margin, y);
    y += 4;
    doc.setDrawColor(203, 213, 225);
    doc.line(margin, y, pageWidth - margin, y);
    y += 5;

    for (const entry of input.formEntries) {
      const valLines = doc.splitTextToSize(entry.value || '—', contentWidth - 56);
      const rowHeight = Math.max(5.5, valLines.length * 4.3 + 2);
      ensureSpace(rowHeight);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.2);
      doc.setTextColor(51, 65, 85);
      doc.text(`${entry.label}:`, margin, y);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(15, 23, 42);
      doc.text(valLines, margin + 54, y);
      y += rowHeight;
    }
  }

  // Attached Documents List & Previews
  const docsList = input.documents ?? [];
  if (docsList.length > 0) {
    y += 4;
    ensureSpace(16);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text(`Attached Supporting Documents (${docsList.length})`, margin, y);
    y += 4;
    doc.setDrawColor(203, 213, 225);
    doc.line(margin, y, pageWidth - margin, y);
    y += 5;

    for (let i = 0; i < docsList.length; i++) {
      const item = docsList[i];
      const line = `${i + 1}. ${item.slotLabel}: ${item.fileName}`;
      const wrapped = doc.splitTextToSize(line, contentWidth);
      ensureSpace(wrapped.length * 4.5 + 2);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(15, 23, 42);
      doc.text(wrapped, margin, y);
      y += wrapped.length * 4.5 + 1.5;

      const maybeUploaded = item as UploadedDocument;
      const imgFmt = getImageFormat(maybeUploaded.fileType, maybeUploaded.dataUrl);
      if (maybeUploaded.dataUrl && imgFmt) {
        try {
          ensureSpace(46);
          doc.addImage(maybeUploaded.dataUrl, imgFmt, margin + 4, y, 52, 38, undefined, 'FAST');
          y += 42;
        } catch {
          // Ignore invalid image buffer cleanly
        }
      }
    }
  }

  // Footer Stamp
  ensureSpace(16);
  y += 4;
  doc.setDrawColor(203, 213, 225);
  doc.line(margin, y, pageWidth - margin, y);
  y += 5;
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(
    'Generated by Priyanshu Enterprises Citizen Facilitation Portal · Office: University Road, Prayagraj 211002',
    margin,
    y
  );

  return doc;
}

export function downloadApplicationPdf(input: PrintablePdfInput): void {
  const doc = buildApplicationPdfDocument(input);
  const safeRef = (input.referenceNumber || 'application').replace(/[^a-zA-Z0-9_-]/g, '_');
  doc.save(`${safeRef}.pdf`);
}
