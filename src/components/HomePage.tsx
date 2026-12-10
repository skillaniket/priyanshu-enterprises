import { ArrowRight, Building2, ChevronLeft, ChevronRight, FileCheck2, Landmark, PackageCheck, Search } from 'lucide-react';
import React, { useState } from 'react';
import { ONLINE_SERVICES, ServiceDefinition } from '../data/servicesData';
import { OnlineServiceId, PageRoute } from '../types/portal';

interface HomePageProps {
  onNavigate: (page: PageRoute) => void;
  onSelectService: (serviceId: OnlineServiceId) => void;
  onQuickTrack: (trackingId: string) => void;
  servicesList?: ServiceDefinition[];
}

interface BannerSlide {
  id: string;
  kicker: string;
  title: string;
  subtitle: string;
  image: string;
  imageAlt: string;
  ctaLabel: string;
  ctaAction: () => void;
}

export function HomePage({
  onNavigate,
  onSelectService,
  onQuickTrack,
  servicesList = ONLINE_SERVICES,
}: HomePageProps) {
  const [activeSlide, setActiveSlide] = useState(0);
  const [trackInput, setTrackInput] = useState('');
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});

  const bannerSlides: BannerSlide[] = [
    {
      id: 'priyanshu',
      kicker: 'Priyanshu Enterprises · Citizen Service Center',
      title: 'Online Services & Courier Solutions Under One Roof',
      subtitle:
        'Authorized facilitation for New PAN Card (Form 93), PAN Correction (CR-01), e-PAN, Aadhaar Udyam, Food License (FSSAI), ITR, GST, and DTDC Courier dispatch.',
      image: '/src/assets/images/hero_priyanshu_center_1796887057847.jpg',
      imageAlt: 'Priyanshu Enterprises digital service center workstations and parcel counter',
      ctaLabel: 'Apply for PAN & Online Services',
      ctaAction: () => onNavigate('services'),
    },
    {
      id: 'govt',
      kicker: 'Indian Government · Digital e-Governance Desk',
      title: 'Verified Form Filing & Document Verification',
      subtitle:
        'Accurate data entry matching official Form No. 93 and PAN CR-01 formats, Aadhaar-PAN linking, Income Tax Returns, and GST compliance with zero rejection risk.',
      image: '/src/assets/images/banner_indian_govt_desk_1796887057286.jpg',
      imageAlt: 'Indian citizen digital governance services desk with Ashoka emblem and biometric scanner',
      ctaLabel: 'Open New PAN Form 93',
      ctaAction: () => onSelectService('new-pan'),
    },
    {
      id: 'post',
      kicker: 'DTDC Courier & Express Dispatch Partner',
      title: 'DTDC Courier, Economy Parcel & Priority Air Dispatch',
      subtitle:
        'Check instant weight-based rate sheets, track existing consignments step-by-step, and book dispatches directly with WhatsApp confirmation.',
      image: '/src/assets/images/banner_indian_post_courier_1796887057530.jpg',
      imageAlt: 'DTDC Courier dispatch counter with parcel bags and digital weighing scale',
      ctaLabel: 'Track Parcel & View Rates',
      ctaAction: () => onNavigate('courier'),
    },
  ];

  const current = bannerSlides[activeSlide];

  const handleQuickTrackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onQuickTrack(trackInput.trim() || 'PE10045821IN');
  };

  return (
    <main className="space-y-20">
      {/* Section 1: Hero Banner Carousel + Institutional Partner Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-10 space-y-6">
        <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-900 min-h-[430px] sm:min-h-[480px] flex items-end">
          {!imgErrors[current.id] ? (
            <img
              src={current.image}
              alt={current.imageAlt}
              referrerPolicy="no-referrer"
              onError={() => setImgErrors((prev) => ({ ...prev, [current.id]: true }))}
              className="absolute inset-0 w-full h-full object-cover transition-opacity duration-300"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-blue-950 to-slate-800 flex items-center justify-center">
              <Building2 className="w-20 h-20 text-slate-600" />
            </div>
          )}

          {/* Measured contrast scrim for WCAG AA text legibility */}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/65 to-slate-950/25" />

          <div className="relative z-10 w-full p-5 sm:p-10 lg:p-12 flex flex-col lg:flex-row lg:items-end justify-between gap-6 lg:gap-8">
            <div className="max-w-2xl space-y-3 sm:space-y-4">
              <p className="text-xs sm:text-sm font-medium text-amber-300 tracking-wide">
                {current.kicker}
              </p>
              <h1
                className="font-display font-bold text-white tracking-tight leading-[1.12]"
                style={{ fontSize: 'clamp(1.75rem, 3.8vw, 3.25rem)', textWrap: 'balance' }}
              >
                {current.title}
              </h1>
              <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-xl">
                {current.subtitle}
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={current.ctaAction}
                  className="inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 sm:py-3 rounded-lg bg-blue-700 hover:bg-blue-600 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <span>{current.ctaLabel}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('courier')}
                  className="inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 sm:py-3 rounded-lg bg-white/10 hover:bg-white/20 text-white border border-white/25 text-sm font-semibold backdrop-blur-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Courier Tracking &amp; Rates
                </button>
              </div>
            </div>

            {/* Banner Slide Controls */}
            <div className="flex items-center justify-between sm:justify-start gap-1.5 sm:gap-2 w-full sm:w-auto shrink-0">
              <button
                type="button"
                aria-label="Previous banner slide"
                onClick={() =>
                  setActiveSlide((prev) => (prev - 1 + bannerSlides.length) % bannerSlides.length)
                }
                className="p-2 sm:p-2.5 rounded-lg bg-black/45 hover:bg-black/65 text-white border border-white/20 cursor-pointer transition-colors shrink-0"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className="flex items-center gap-0.5 sm:gap-1 bg-black/45 p-1 rounded-lg border border-white/15">
                {bannerSlides.map((slide, idx) => (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => setActiveSlide(idx)}
                    className={`px-2 sm:px-3 py-1.5 rounded-md text-[11px] sm:text-xs font-medium whitespace-nowrap transition-colors duration-100 cursor-pointer ${
                      activeSlide === idx
                        ? 'bg-white text-slate-900 font-semibold'
                        : 'text-slate-200 hover:text-white'
                    }`}
                  >
                    {idx === 0 ? 'Priyanshu' : idx === 1 ? 'Indian Govt' : 'DTDC Courier'}
                  </button>
                ))}
              </div>
              <button
                type="button"
                aria-label="Next banner slide"
                onClick={() => setActiveSlide((prev) => (prev + 1) % bannerSlides.length)}
                className="p-2 sm:p-2.5 rounded-lg bg-black/45 hover:bg-black/65 text-white border border-white/20 cursor-pointer transition-colors shrink-0"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* 3-Card Visual Banner Strip: Priyanshu Enterprises · Indian Govt · DTDC Courier */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {bannerSlides.map((banner, index) => (
            <button
              key={banner.id}
              type="button"
              onClick={() => {
                setActiveSlide(index);
              }}
              className={`group text-left rounded-xl overflow-hidden border bg-white transition-all duration-150 cursor-pointer ${
                activeSlide === index
                  ? 'border-blue-900 ring-1 ring-blue-900/20'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="relative h-40 w-full overflow-hidden bg-slate-100">
                {!imgErrors[banner.id] ? (
                  <img
                    src={banner.image}
                    alt={banner.imageAlt}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-slate-100">
                    <Landmark className="w-10 h-10 text-slate-400" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent" />
                <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between gap-2">
                  <span className="text-sm font-display font-bold text-white">
                    {index === 0
                      ? 'Priyanshu Enterprises'
                      : index === 1
                        ? 'Indian Govt. Services'
                        : 'DTDC Courier & Express'}
                  </span>
                  <span className="text-xs text-slate-200 font-medium">
                    {index === 0 ? 'Digital Desk' : index === 1 ? 'PAN · ITR · GST' : 'DTDC Courier'}
                  </span>
                </div>
              </div>
              <div className="p-4 flex items-center justify-between gap-3">
                <span className="text-xs text-slate-600 line-clamp-1">{banner.kicker}</span>
                <span
                  onClick={(e) => {
                    e.stopPropagation();
                    banner.ctaAction();
                  }}
                  className="text-xs font-semibold text-blue-900 hover:underline whitespace-nowrap shrink-0"
                >
                  Open →
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Section 2: Quick Parcel Tracking Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-xl">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              Instant Courier Tracking &amp; Dispatch
            </h2>
            <p className="text-sm text-slate-600">
              Track DTDC Courier, Economy Parcels, or Priority Air Couriers booked at
              Priyanshu Enterprises. Try sample ID{' '}
              <button
                type="button"
                onClick={() => onQuickTrack('PE10045821IN')}
                className="font-mono font-semibold text-blue-900 hover:underline cursor-pointer"
              >
                PE10045821IN
              </button>
              .
            </p>
          </div>

          <form
            onSubmit={handleQuickTrackSubmit}
            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto"
          >
            <div className="relative flex-1 sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={trackInput}
                onChange={(e) => setTrackInput(e.target.value)}
                aria-label="Enter Consignment Tracking Number"
                placeholder="Enter Tracking ID (e.g. PE10045821IN)"
                className="w-full pl-10 pr-4 py-2.5 text-sm font-mono uppercase border border-slate-300 rounded-lg bg-white text-slate-900 placeholder:normal-case placeholder:font-sans placeholder:text-slate-400 focus:outline-none focus:border-blue-900 focus:ring-2 focus:ring-blue-900/15"
              />
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 bg-red-700 hover:bg-red-800 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Track Shipment
            </button>
          </form>
        </div>
      </section>

      {/* Section 3: Core Online Citizen Services (Compact Red & Bold Boxes) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-red-200 pb-4">
          <div className="space-y-1">
            <p className="text-xs font-bold text-red-700 tracking-wide uppercase">
              Online Citizen Services
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              PAN Card, Tax, Udyam &amp; Food License Center
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('services')}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-red-700 hover:text-red-800 cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>Open Full Service Desk</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {servicesList.map((svc) => (
            <div
              key={svc.id}
              className="bg-gradient-to-b from-red-50/90 to-white border-2 border-red-200 rounded-xl p-4 flex flex-col justify-between gap-3 hover:border-red-600 transition-colors"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-mono font-bold text-red-700 whitespace-nowrap shrink-0">
                    {svc.number}. {svc.formCode}
                  </span>
                  <span className="font-bold text-slate-600 truncate">
                    {svc.processingTime.split('(')[0].trim()}
                  </span>
                </div>
                <h3 className="font-display text-base font-bold text-red-950 leading-snug">
                  {svc.title}
                </h3>
                <p className="text-xs font-medium text-slate-700 leading-relaxed line-clamp-2">
                  {svc.description}
                </p>
              </div>

              <div className="pt-2.5 border-t border-red-100 space-y-2">
                <p className="text-[11px] font-mono font-bold text-red-800 leading-snug">
                  {svc.govtAndServiceFee}
                </p>
                <button
                  type="button"
                  onClick={() => onSelectService(svc.id)}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-700 hover:bg-red-800 text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  <span>Fill Form</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Section 4: Proof & Tax/Courier Dual Feature Split */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="lg:col-span-5 relative min-h-[260px] bg-slate-100">
            {!imgErrors['tax'] ? (
              <img
                src="/src/assets/images/service_tax_accounting_1796887058003.jpg"
                alt="Income tax and GST filing desk at Priyanshu Enterprises"
                referrerPolicy="no-referrer"
                onError={() => setImgErrors((prev) => ({ ...prev, tax: true }))}
                className="w-full h-full object-cover lg:absolute lg:inset-0"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-slate-100">
                <FileCheck2 className="w-12 h-12 text-slate-400" />
              </div>
            )}
          </div>

          <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between gap-8">
            <div className="space-y-3">
              <p className="text-xs font-semibold text-blue-900">
                Why Citizens &amp; Small Businesses Choose Priyanshu Enterprises
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                Official PDF-Matched Forms, Document Checklists &amp; Direct WhatsApp Updates
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Every PAN application follows official Form No. 93 and PAN CR-01 structures so
                no mandatory field or proof is missed. Upload your Aadhaar, photograph, and
                supporting proofs online, or book DTDC Courier parcels with transparent
                weight-based rates.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-6 border-t border-slate-100">
              <div>
                <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">8+</p>
                <p className="text-xs text-slate-500 mt-1">
                  PAN, e-PAN, Aadhaar Link, ITR, GST, Udyam &amp; Food License forms
                </p>
              </div>
              <div>
                <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">50g–20kg</p>
                <p className="text-xs text-slate-500 mt-1">
                  DTDC Courier &amp; Air Express weight slab coverage
                </p>
              </div>
              <div>
                <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">Same Day</p>
                <p className="text-xs text-slate-500 mt-1">
                  WhatsApp acknowledgment &amp; parcel tracking dispatch
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onSelectService('pan-correction')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-900 hover:bg-blue-800 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                <FileCheck2 className="w-4 h-4" />
                <span>Start PAN Correction (CR-01)</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('courier')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold transition-colors cursor-pointer"
              >
                <PackageCheck className="w-4 h-4" />
                <span>Open Courier Rate List</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
