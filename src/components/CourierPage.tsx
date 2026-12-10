import { Check, CheckCircle2, Copy, ExternalLink, MapPin, MessageCircle, Package, RefreshCw, Search, Truck } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import { CAFE_CONTACT } from '../data/servicesData';
import { User } from '../firebase';
import {
  CourierRateRow,
  CourierServiceType,
  CourierShipment,
  CourierZone,
  SavedSubmission,
} from '../types/portal';
import {
  buildCourierWhatsAppMessage,
  buildWhatsAppUrl,
  calculateCourierRate,
  COURIER_RATE_MATRIX,
  COURIER_ZONES,
  lookupTracking,
  SEEDED_SHIPMENTS,
  validateCourierBooking,
} from '../utils/courierLogic';
import { lookupPublicTrackingFromCloud, saveCourierBookingToCloud } from '../utils/firestoreService';

interface CourierPageProps {
  initialTrackingId?: string;
  bookedShipments: CourierShipment[];
  onBookCourier: (shipment: CourierShipment, submission: SavedSubmission) => void;
  currentUser?: User | null;
  courierRates?: CourierRateRow[];
}

export function CourierPage({
  initialTrackingId = '',
  bookedShipments,
  onBookCourier,
  currentUser = null,
  courierRates = COURIER_RATE_MATRIX,
}: CourierPageProps) {
  const [trackingQuery, setTrackingQuery] = useState(initialTrackingId || 'PE10045821IN');
  const [trackedResult, setTrackedResult] = useState<CourierShipment | null>(() =>
    lookupTracking(initialTrackingId || 'PE10045821IN', bookedShipments)
  );
  const [hasSearched, setHasSearched] = useState(true);
  const [trackingLoading, setTrackingLoading] = useState(false);

  // Rate Estimator & Booking State
  const [calcService, setCalcService] = useState<CourierServiceType>('dtdc-courier');
  const [calcWeight, setCalcWeight] = useState<number>(250);
  const [calcZone, setCalcZone] = useState<CourierZone>('metro');
  const [senderName, setSenderName] = useState('');
  const [senderMobile, setSenderMobile] = useState('');
  const [receiverName, setReceiverName] = useState('');
  const [receiverMobile, setReceiverMobile] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [destinationPin, setDestinationPin] = useState('');
  const [parcelContents, setParcelContents] = useState('Official Documents');
  const [bookingErrors, setBookingErrors] = useState<Record<string, string>>({});
  const [confirmedBooking, setConfirmedBooking] = useState<{
    trackingId: string;
    whatsappMessage: string;
    whatsappUrl: string;
  } | null>(null);
  const [copiedMsg, setCopiedMsg] = useState(false);

  const runTrackingLookup = useCallback(
    async (rawId: string) => {
      setHasSearched(true);
      const localMatch = lookupTracking(rawId, bookedShipments);
      if (localMatch) {
        setTrackedResult(localMatch);
        setTrackingLoading(false);
        return;
      }

      setTrackingLoading(true);
      try {
        const cloudMatch = await lookupPublicTrackingFromCloud(rawId);
        setTrackedResult(cloudMatch);
      } catch {
        setTrackedResult(null);
      } finally {
        setTrackingLoading(false);
      }
    },
    [bookedShipments]
  );

  useEffect(() => {
    if (initialTrackingId) {
      setTrackingQuery(initialTrackingId);
      void runTrackingLookup(initialTrackingId);
    }
  }, [initialTrackingId, runTrackingLookup]);

  const liveRate = calculateCourierRate(
    calcService,
    calcWeight || 100,
    calcZone,
    courierRates
  );

  const handleTrackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runTrackingLookup(trackingQuery);
  };

  const handleSampleTrack = (id: string) => {
    setTrackingQuery(id);
    void runTrackingLookup(id);
  };

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const input = {
      senderName,
      senderMobile,
      receiverName,
      receiverMobile,
      destinationCity,
      destinationPin,
      serviceType: calcService,
      zone: calcZone,
      weightGrams: Number(calcWeight),
      parcelContents,
    };

    const errs = validateCourierBooking(input);
    setBookingErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const trackingId = `PE${Math.floor(10000000 + Math.random() * 89999999)}IN`;
    const nowLabel = new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    const newShipment: CourierShipment = {
      trackingId,
      carrier: liveRate.carrierBadge,
      serviceName: liveRate.serviceLabel,
      senderName: senderName.trim(),
      receiverName: receiverName.trim(),
      originCity: 'Prayagraj, UP (211002)',
      destinationCity: `${destinationCity.trim()} (${destinationPin.trim()})`,
      destinationPin: destinationPin.trim(),
      weightGrams: Number(calcWeight),
      bookedDate: nowLabel,
      expectedDelivery: liveRate.deliveryEta,
      currentStatus: 'Booked',
      milestones: [
        {
          timestamp: `${nowLabel}, Just now`,
          location: 'Priyanshu Enterprises Desk, Prayagraj',
          status: 'Booking Request Created',
          detail: `Parcel (${calcWeight}g · ${parcelContents.trim()}) logged for ${liveRate.serviceLabel}. Estimated Rs. ${liveRate.totalAmount}.`,
          completed: true,
        },
        {
          timestamp: 'Pending Counter Drop / Pickup',
          location: 'Origin Dispatch Hub',
          status: 'Awaiting Physical Handover',
          detail: 'Confirm slot via WhatsApp desk to complete barcode manifestation.',
          completed: false,
        },
      ],
    };

    const whatsappMessage = buildCourierWhatsAppMessage(input, liveRate, trackingId);
    const whatsappUrl = buildWhatsAppUrl(CAFE_CONTACT.whatsappNumber, whatsappMessage);

    const submission: SavedSubmission = {
      id: `sub-${Date.now()}`,
      referenceNumber: trackingId,
      category: 'courier',
      title: `${liveRate.serviceLabel} (${calcWeight}g)`,
      applicantName: senderName.trim(),
      mobile: senderMobile.trim(),
      summary: `To ${receiverName.trim()}, ${destinationCity.trim()} (${destinationPin.trim()}) · Est. Rs. ${liveRate.totalAmount}`,
      whatsappMessage,
      documents: [],
      createdAt: new Date().toISOString(),
      status: 'Booked · WhatsApp Ready',
    };

    onBookCourier(newShipment, submission);
    setConfirmedBooking({ trackingId, whatsappMessage, whatsappUrl });
    setTrackedResult(newShipment);
    setTrackingQuery(trackingId);
    setHasSearched(true);

    if (currentUser?.emailVerified) {
      try {
        await saveCourierBookingToCloud(
          {
            shipment: newShipment,
            senderMobile: senderMobile.trim(),
            receiverMobile: receiverMobile.trim(),
            totalAmount: liveRate.totalAmount,
            parcelContents: parcelContents.trim(),
          },
          currentUser
        );
      } catch {
        // Local + WhatsApp flow remains intact if offline/unverified
      }
    }
  };

  const handleCopyWhatsApp = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMsg(true);
      setTimeout(() => setCopiedMsg(false), 2000);
    } catch {
      // Clipboard fallback ignored cleanly
    }
  };

  const sampleIds = [
    ...bookedShipments.slice(0, 2).map((s) => s.trackingId),
    ...SEEDED_SHIPMENTS.map((s) => s.trackingId),
  ];

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-12">
      {/* Courier Hero Banner */}
      <section className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-900 min-h-[240px] flex items-end">
        <img
          src="/src/assets/images/banner_indian_post_courier_1796887057530.jpg"
          alt="DTDC Courier and Express dispatch desk at Priyanshu Enterprises"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/70 to-slate-950/35" />
        <div className="relative z-10 p-6 sm:p-10 max-w-2xl space-y-2">
          <p className="text-xs font-semibold text-amber-300 tracking-wide">
            DTDC Courier · Blue Dart · Delhivery · Trackon Dispatch Desk
          </p>
          <h1 className="font-display text-2xl sm:text-4xl font-bold text-white tracking-tight">
            Courier Tracking, Rate List &amp; WhatsApp Booking
          </h1>
          <p className="text-sm text-slate-200 leading-relaxed">
            Track any parcel live, compare official weight-slab rates, calculate exact charges,
            and send your booking details directly to Priyanshu Enterprises on WhatsApp.
          </p>
        </div>
      </section>

      {/* Part 1: Parcel Tracking Lookup */}
      <section aria-labelledby="tracking-heading" className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-slate-100">
          <div className="space-y-1">
            <h2 id="tracking-heading" className="font-display text-xl sm:text-2xl font-bold text-slate-900">
              01. Live Consignment Tracking
            </h2>
            <p className="text-sm text-slate-600">
              Enter your Priyanshu Enterprises or DTDC Courier consignment number to check transit status.
            </p>
          </div>

          <form onSubmit={handleTrackSubmit} className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
            <div className="relative flex-1 sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={trackingQuery}
                onChange={(e) => setTrackingQuery(e.target.value)}
                aria-label="Consignment Tracking Number"
                placeholder="e.g. PE10045821IN"
                className="w-full pl-10 pr-4 py-2.5 text-sm font-mono uppercase border border-slate-300 rounded-lg focus:outline-none focus:border-red-700 focus:ring-2 focus:ring-red-700/15"
              />
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 bg-red-700 hover:bg-red-800 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Track Parcel
            </button>
          </form>
        </div>

        {/* Sample Tracking Buttons */}
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
          <span className="font-medium text-slate-700">Quick Tracking IDs:</span>
          {sampleIds.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => handleSampleTrack(id)}
              className={`font-mono px-2.5 py-1 rounded border transition-colors cursor-pointer ${
                trackingQuery.trim().toUpperCase() === id
                  ? 'bg-red-50 border-red-300 text-red-800 font-semibold'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300'
              }`}
            >
              {id}
            </button>
          ))}
        </div>

        {trackingLoading ? (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center space-y-2">
            <RefreshCw className="w-6 h-6 text-blue-900 animate-spin mx-auto" />
            <p className="text-sm font-medium text-slate-700">
              Checking live consignment record for {trackingQuery.trim().toUpperCase()}...
            </p>
          </div>
        ) : hasSearched && trackedResult ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-2">
            {/* Shipment Metadata */}
            <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-4">
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-200">
                <div>
                  <p className="text-xs text-slate-500">Consignment ID</p>
                  <p className="font-mono text-lg font-bold text-slate-900">
                    {trackedResult.trackingId}
                  </p>
                </div>
                <span className="text-xs font-semibold px-2.5 py-1 rounded bg-blue-900 text-white">
                  {trackedResult.currentStatus}
                </span>
              </div>

              <dl className="grid grid-cols-2 gap-y-3 gap-x-4 text-xs">
                <div>
                  <dt className="text-slate-500">Carrier &amp; Service</dt>
                  <dd className="font-semibold text-slate-900 mt-0.5">{trackedResult.carrier}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Parcel Weight</dt>
                  <dd className="font-mono font-semibold text-slate-900 mt-0.5 tabular-nums">
                    {trackedResult.weightGrams} g
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Origin</dt>
                  <dd className="font-medium text-slate-800 mt-0.5">{trackedResult.originCity}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Destination</dt>
                  <dd className="font-medium text-slate-800 mt-0.5">
                    {trackedResult.destinationCity}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Booked Date</dt>
                  <dd className="font-mono text-slate-800 mt-0.5">{trackedResult.bookedDate}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Expected Delivery</dt>
                  <dd className="font-mono font-semibold text-emerald-800 mt-0.5">
                    {trackedResult.expectedDelivery}
                  </dd>
                </div>
              </dl>

              <div className="pt-3 border-t border-slate-200">
                <a
                  href={buildWhatsAppUrl(
                    CAFE_CONTACT.whatsappNumber,
                    `Hello Priyanshu Enterprises, please share live status update for Tracking ID: ${trackedResult.trackingId} (Destination: ${trackedResult.destinationCity}).`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Request Update on WhatsApp</span>
                </a>
              </div>
            </div>

            {/* Milestone Timeline */}
            <div className="lg:col-span-7 space-y-4">
              <h3 className="text-sm font-semibold text-slate-900">Transit History</h3>
              <ol className="space-y-4">
                {trackedResult.milestones.map((m, idx) => (
                  <li key={`${m.status}-${idx}`} className="flex items-start gap-3.5">
                    <div
                      className={`mt-0.5 w-6 h-6 rounded-full flex items-center justify-center shrink-0 border ${
                        m.completed
                          ? 'bg-emerald-700 border-emerald-700 text-white'
                          : 'bg-white border-slate-300 text-slate-400'
                      }`}
                    >
                      {m.completed ? <Check className="w-3.5 h-3.5" /> : <Truck className="w-3.5 h-3.5" />}
                    </div>
                    <div className="flex-1 pb-4 border-b border-slate-100 last:border-b-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-slate-900">{m.status}</p>
                        <span className="font-mono text-xs text-slate-500">{m.timestamp}</span>
                      </div>
                      <p className="text-xs font-medium text-blue-900 mt-0.5 flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        {m.location}
                      </p>
                      <p className="text-xs text-slate-600 mt-1">{m.detail}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center space-y-2">
            <Package className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="text-sm font-semibold text-slate-900">
              No shipment found for &ldquo;{trackingQuery}&rdquo;
            </p>
            <p className="text-xs text-slate-600 max-w-md mx-auto">
              Check the tracking number on your Priyanshu Enterprises receipt, try one of the quick
              IDs above, or message our WhatsApp desk with your booking slip.
            </p>
          </div>
        )}
      </section>

      {/* Part 2: Official Courier Rate List */}
      <section aria-labelledby="ratelist-heading" className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-100 pb-5">
          <div className="space-y-1">
            <h2 id="ratelist-heading" className="font-display text-xl sm:text-2xl font-bold text-slate-900">
              02. Official Courier Rate List (Metro Base Slab in INR)
            </h2>
            <p className="text-sm text-slate-600">
              Transparent slab pricing for DTDC Courier, DTDC Economy Parcel, Express Document
              Envelope, and Partner Couriers. Local &amp; Within-State parcels receive 10%–30% lower base freight.
            </p>
          </div>
          <span className="text-xs text-slate-500 font-mono whitespace-nowrap">
            Packing Rs. 10–20 · GST 18% extra
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[720px]">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-600 bg-slate-50">
                <th className="py-3 px-4">Courier Service</th>
                <th className="py-3 px-4">Delivery ETA</th>
                <th className="py-3 px-4 text-right">Up to 50g</th>
                <th className="py-3 px-4 text-right">51g – 200g</th>
                <th className="py-3 px-4 text-right">201g – 500g</th>
                <th className="py-3 px-4 text-right">501g – 1 kg</th>
                <th className="py-3 px-4 text-right">Addl. 500g</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {courierRates.map((row) => (
                <tr key={row.serviceType} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3.5 px-4">
                    <p className="font-semibold text-slate-900">{row.serviceLabel}</p>
                    <p className="text-xs text-slate-500">{row.carrierBadge}</p>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-700">{row.deliveryEta}</td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-900">
                    ₹{row.ratesByWeight.upTo50g}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-900">
                    ₹{row.ratesByWeight.upTo200g}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-blue-900">
                    ₹{row.ratesByWeight.upTo500g}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-900">
                    ₹{row.ratesByWeight.upTo1000g}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-600">
                    +₹{row.ratesByWeight.extraPer500g}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Part 3: Rate Estimator + Courier Booking & WhatsApp Dispatch */}
      <section aria-labelledby="booking-heading" className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Booking Form */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="space-y-1 border-b border-slate-100 pb-4">
            <h2 id="booking-heading" className="font-display text-xl sm:text-2xl font-bold text-slate-900">
              03. Calculate Rate &amp; Book on WhatsApp
            </h2>
            <p className="text-sm text-slate-600">
              Fill parcel details to calculate the exact charge, generate a Tracking ID, and send
              your dispatch request straight to Priyanshu Enterprises WhatsApp.
            </p>
          </div>

          <form onSubmit={handleBookingSubmit} noValidate className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="calc-service" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Courier Service
                </label>
                <select
                  id="calc-service"
                  value={calcService}
                  onChange={(e) => setCalcService(e.target.value as CourierServiceType)}
                  className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:border-blue-900"
                >
                  {courierRates.map((r) => (
                    <option key={r.serviceType} value={r.serviceType}>
                      {r.serviceLabel}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="calc-zone" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Destination Zone
                </label>
                <select
                  id="calc-zone"
                  value={calcZone}
                  onChange={(e) => setCalcZone(e.target.value as CourierZone)}
                  className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:border-blue-900"
                >
                  {COURIER_ZONES.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="calc-weight" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Weight (grams)
                </label>
                <input
                  id="calc-weight"
                  type="number"
                  min={10}
                  max={50000}
                  value={calcWeight}
                  onChange={(e) => setCalcWeight(Number(e.target.value))}
                  className="w-full px-3 py-2.5 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-blue-900"
                />
                {bookingErrors.weightGrams && (
                  <p className="text-xs text-red-700 mt-1">{bookingErrors.weightGrams}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="sender-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Sender Name *
                </label>
                <input
                  id="sender-name"
                  type="text"
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-900"
                />
                {bookingErrors.senderName && (
                  <p className="text-xs text-red-700 mt-1">{bookingErrors.senderName}</p>
                )}
              </div>

              <div>
                <label htmlFor="sender-mobile" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Sender WhatsApp Mobile *
                </label>
                <input
                  id="sender-mobile"
                  type="tel"
                  maxLength={10}
                  value={senderMobile}
                  onChange={(e) => setSenderMobile(e.target.value)}
                  placeholder="10-digit mobile number"
                  className="w-full px-3 py-2.5 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-blue-900"
                />
                {bookingErrors.senderMobile && (
                  <p className="text-xs text-red-700 mt-1">{bookingErrors.senderMobile}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="receiver-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Receiver Name *
                </label>
                <input
                  id="receiver-name"
                  type="text"
                  value={receiverName}
                  onChange={(e) => setReceiverName(e.target.value)}
                  placeholder="Recipient full name"
                  className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-900"
                />
                {bookingErrors.receiverName && (
                  <p className="text-xs text-red-700 mt-1">{bookingErrors.receiverName}</p>
                )}
              </div>

              <div>
                <label htmlFor="receiver-mobile" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Receiver Mobile *
                </label>
                <input
                  id="receiver-mobile"
                  type="tel"
                  maxLength={10}
                  value={receiverMobile}
                  onChange={(e) => setReceiverMobile(e.target.value)}
                  placeholder="10-digit mobile number"
                  className="w-full px-3 py-2.5 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-blue-900"
                />
                {bookingErrors.receiverMobile && (
                  <p className="text-xs text-red-700 mt-1">{bookingErrors.receiverMobile}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="dest-city" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Destination City *
                </label>
                <input
                  id="dest-city"
                  type="text"
                  value={destinationCity}
                  onChange={(e) => setDestinationCity(e.target.value)}
                  placeholder="e.g. New Delhi"
                  className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-900"
                />
                {bookingErrors.destinationCity && (
                  <p className="text-xs text-red-700 mt-1">{bookingErrors.destinationCity}</p>
                )}
              </div>

              <div>
                <label htmlFor="dest-pin" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Destination PIN Code *
                </label>
                <input
                  id="dest-pin"
                  type="text"
                  maxLength={6}
                  value={destinationPin}
                  onChange={(e) => setDestinationPin(e.target.value)}
                  placeholder="6-digit PIN"
                  className="w-full px-3 py-2.5 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-blue-900"
                />
                {bookingErrors.destinationPin && (
                  <p className="text-xs text-red-700 mt-1">{bookingErrors.destinationPin}</p>
                )}
              </div>

              <div>
                <label htmlFor="parcel-contents" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Parcel Contents *
                </label>
                <input
                  id="parcel-contents"
                  type="text"
                  value={parcelContents}
                  onChange={(e) => setParcelContents(e.target.value)}
                  placeholder="Documents / Books"
                  className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-900"
                />
                {bookingErrors.parcelContents && (
                  <p className="text-xs text-red-700 mt-1">{bookingErrors.parcelContents}</p>
                )}
              </div>
            </div>

            <button
              type="submit"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Generate Tracking ID &amp; WhatsApp Message</span>
            </button>
          </form>
        </div>

        {/* Live Rate Card + WhatsApp Message Output */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-slate-900 text-white rounded-2xl p-6 space-y-5">
            <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-4">
              <div>
                <p className="text-xs text-slate-400">Live Rate Estimate</p>
                <h3 className="font-display text-lg font-bold text-white mt-0.5">
                  {liveRate.serviceLabel}
                </h3>
                <p className="text-xs text-amber-300 mt-0.5">
                  {liveRate.carrierBadge} · {liveRate.deliveryEta}
                </p>
              </div>
              <span className="font-mono text-2xl font-bold tabular-nums text-white">
                ₹{liveRate.totalAmount}
              </span>
            </div>

            <dl className="space-y-2.5 text-sm">
              <div className="flex items-center justify-between text-slate-300">
                <dt>Base Freight ({calcWeight || 100}g)</dt>
                <dd className="font-mono tabular-nums">₹{liveRate.baseFreight}</dd>
              </div>
              <div className="flex items-center justify-between text-slate-300">
                <dt>Tamper-Proof Packing &amp; Handling</dt>
                <dd className="font-mono tabular-nums">₹{liveRate.packingHandling}</dd>
              </div>
              <div className="flex items-center justify-between text-slate-300">
                <dt>GST (18%)</dt>
                <dd className="font-mono tabular-nums">₹{liveRate.gstAmount}</dd>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-slate-800 font-semibold text-white text-base">
                <dt>Total Payable Estimate</dt>
                <dd className="font-mono tabular-nums">₹{liveRate.totalAmount}</dd>
              </div>
            </dl>
          </div>

          {confirmedBooking && (
            <div className="bg-white border border-emerald-300 rounded-2xl p-6 space-y-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-display text-base font-bold text-slate-900">
                    Booking Logged · {confirmedBooking.trackingId}
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Send this pre-filled message to Priyanshu Enterprises on WhatsApp to confirm
                    dispatch.
                  </p>
                </div>
              </div>

              <pre className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-xs font-mono text-slate-800 whitespace-pre-wrap leading-relaxed">
                {confirmedBooking.whatsappMessage}
              </pre>

              <div className="flex flex-wrap items-center gap-3">
                <a
                  href={confirmedBooking.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Send on WhatsApp</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>

                <button
                  type="button"
                  onClick={() => handleCopyWhatsApp(confirmedBooking.whatsappMessage)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{copiedMsg ? 'Copied' : 'Copy Message'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
