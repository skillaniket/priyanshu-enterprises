import { useEffect, useMemo, useState } from 'react';
import { AboutPage } from './components/AboutPage';
import { AdminPage } from './components/AdminPage';
import { ContactPage } from './components/ContactPage';
import { CourierPage } from './components/CourierPage';
import { Footer } from './components/Footer';
import { HomePage } from './components/HomePage';
import { Navbar } from './components/Navbar';
import { SavedRequestsModal } from './components/SavedRequestsModal';
import { ServicesPage } from './components/ServicesPage';
import { ONLINE_SERVICES } from './data/servicesData';
import {
  auth,
  googleProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from './firebase';
import {
  CourierRateRow,
  CourierShipment,
  OnlineServiceId,
  PageRoute,
  SavedSubmission,
  ServiceFeeConfig,
} from './types/portal';
import {
  COURIER_RATE_MATRIX,
  mergeServiceDefinitions,
  sanitizeCourierRates,
} from './utils/courierLogic';
import {
  checkIsAdmin,
  fetchPortalRatesFromCloud,
  fetchUserServiceRequests,
} from './utils/firestoreService';
import { deleteLocalAttachments } from './utils/localDocsStore';

const STORAGE_KEY_SUBMISSIONS = 'priyanshu_enterprises_submissions_v1';
const STORAGE_KEY_SHIPMENTS = 'priyanshu_enterprises_shipments_v1';
const STORAGE_KEY_RATES = 'priyanshu_enterprises_rates_v1';

const VALID_PAGES: PageRoute[] = ['home', 'services', 'courier', 'about', 'contact', 'admin'];

function getPageFromHash(): PageRoute {
  const hash = window.location.hash.replace(/^#/, '') as PageRoute;
  return VALID_PAGES.includes(hash) ? hash : 'home';
}

function getDefaultServiceFees(): ServiceFeeConfig[] {
  return ONLINE_SERVICES.map((s) => ({
    id: s.id,
    govtAndServiceFee: s.govtAndServiceFee,
    processingTime: s.processingTime,
  }));
}

export default function App() {
  const [activePage, setActivePage] = useState<PageRoute>(() => getPageFromHash());
  const [activeService, setActiveService] = useState<OnlineServiceId>('new-pan');
  const [quickTrackingId, setQuickTrackingId] = useState<string>('');
  const [savedModalOpen, setSavedModalOpen] = useState(false);
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  // Auth & Admin state
  const [authReady, setAuthReady] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isAdminUser, setIsAdminUser] = useState(false);
  const [checkingAdmin, setCheckingAdmin] = useState(false);

  // Dynamic Rates & Service Fees state (hydrated from localStorage + Firestore /portalSettings/rates)
  const [courierRates, setCourierRates] = useState<CourierRateRow[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_RATES);
      if (!raw) return sanitizeCourierRates(COURIER_RATE_MATRIX);
      const parsed = JSON.parse(raw) as { courierRates?: Partial<CourierRateRow>[] };
      return sanitizeCourierRates(parsed.courierRates ?? COURIER_RATE_MATRIX);
    } catch {
      return sanitizeCourierRates(COURIER_RATE_MATRIX);
    }
  });

  const [serviceFees, setServiceFees] = useState<ServiceFeeConfig[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_RATES);
      if (!raw) return getDefaultServiceFees();
      const parsed = JSON.parse(raw) as { serviceFees?: ServiceFeeConfig[] };
      return Array.isArray(parsed.serviceFees) && parsed.serviceFees.length > 0
        ? parsed.serviceFees
        : getDefaultServiceFees();
    } catch {
      return getDefaultServiceFees();
    }
  });

  const [ratesUpdatedAtIso, setRatesUpdatedAtIso] = useState<string>('');

  const liveServicesList = useMemo(
    () => mergeServiceDefinitions(ONLINE_SERVICES, serviceFees),
    [serviceFees]
  );

  useEffect(() => {
    const onQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      setActivePage(getPageFromHash());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Load live published rate settings from Firestore once on startup
  useEffect(() => {
    let active = true;
    void fetchPortalRatesFromCloud()
      .then((cloudRates) => {
        if (!active || !cloudRates) return;
        setCourierRates(cloudRates.courierRates);
        if (cloudRates.serviceFees.length > 0) {
          setServiceFees(cloudRates.serviceFees);
        }
        setRatesUpdatedAtIso(cloudRates.updatedAtIso);
      })
      .catch(() => {
        // Silently keep default/cached rates if unavailable
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY_RATES,
        JSON.stringify({ courierRates, serviceFees, updatedAtIso: ratesUpdatedAtIso })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [courierRates, serviceFees, ratesUpdatedAtIso]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setAuthReady(true);
      if (!user) {
        setIsAdminUser(false);
        setCheckingAdmin(false);
        return;
      }
      setCheckingAdmin(true);
      void checkIsAdmin(user)
        .then((allowed) => setIsAdminUser(allowed))
        .catch(() => setIsAdminUser(false))
        .finally(() => setCheckingAdmin(false));
    });
    return () => unsub();
  }, []);

  const [submissions, setSubmissions] = useState<SavedSubmission[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_SUBMISSIONS);
      return raw ? (JSON.parse(raw) as SavedSubmission[]) : [];
    } catch {
      return [];
    }
  });

  const [bookedShipments, setBookedShipments] = useState<CourierShipment[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_SHIPMENTS);
      return raw ? (JSON.parse(raw) as CourierShipment[]) : [];
    } catch {
      return [];
    }
  });

  // Merge signed-in user's cloud service requests (including Admin status updates)
  useEffect(() => {
    if (!authReady || !currentUser || !currentUser.emailVerified) return;
    let active = true;
    void fetchUserServiceRequests(currentUser.uid)
      .then((cloudRecords) => {
        if (!active || cloudRecords.length === 0) return;
        setSubmissions((prev) => {
          const byRef = new Map<string, SavedSubmission>();
          for (const localItem of prev) {
            byRef.set(localItem.referenceNumber, localItem);
          }
          for (const cloud of cloudRecords) {
            const existing = byRef.get(cloud.referenceNumber);
            byRef.set(cloud.referenceNumber, {
              id: cloud.id,
              referenceNumber: cloud.referenceNumber,
              category: 'service',
              serviceId: cloud.serviceId,
              title: cloud.title,
              applicantName: cloud.applicantName,
              mobile: cloud.mobile,
              summary: cloud.summary,
              whatsappMessage: cloud.whatsappMessage,
              documents: cloud.documents,
              formEntries: cloud.formEntries ?? existing?.formEntries,
              createdAt: cloud.createdAtIso,
              status: cloud.ackNumber
                ? `${cloud.status} · Ack: ${cloud.ackNumber}`
                : cloud.status,
            });
          }
          return Array.from(byRef.values()).sort((a, b) =>
            b.createdAt.localeCompare(a.createdAt)
          );
        });
      })
      .catch(() => {
        // Ignore non-fatal cloud fetch errors for regular portal browsing
      });
    return () => {
      active = false;
    };
  }, [authReady, currentUser]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_SUBMISSIONS, JSON.stringify(submissions));
    } catch {
      // Ignore storage quota errors
    }
  }, [submissions]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_SHIPMENTS, JSON.stringify(bookedShipments));
    } catch {
      // Ignore storage quota errors
    }
  }, [bookedShipments]);

  const navigateTo = (page: PageRoute) => {
    setActivePage(page);
    if (window.location.hash !== `#${page}`) {
      window.history.replaceState(null, '', `#${page}`);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectService = (serviceId: OnlineServiceId) => {
    setActiveService(serviceId);
    navigateTo('services');
  };

  const handleQuickTrack = (trackingId: string) => {
    setQuickTrackingId(trackingId);
    navigateTo('courier');
  };

  const handleSaveSubmission = (submission: SavedSubmission) => {
    setSubmissions((prev) => [submission, ...prev]);
  };

  const handleBookCourier = (shipment: CourierShipment, submission: SavedSubmission) => {
    setBookedShipments((prev) => [shipment, ...prev]);
    setSubmissions((prev) => [submission, ...prev]);
  };

  const handleDeleteSubmission = (id: string) => {
    setSubmissions((prev) => prev.filter((item) => item.id !== id));
    void deleteLocalAttachments(id);
  };

  const handleSignIn = async () => {
    await signInWithPopup(auth, googleProvider);
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  const handleRatesSaved = (
    nextCourierRates: CourierRateRow[],
    nextServiceFees: ServiceFeeConfig[],
    updatedAtIso: string
  ) => {
    setCourierRates(nextCourierRates);
    setServiceFees(nextServiceFees);
    setRatesUpdatedAtIso(updatedAtIso);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-slate-900">
      <div id="app-chrome-content" className="min-h-screen flex flex-col">
        {mapsQuotaExceeded && (
          <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
            <span>
              Google Maps Platform quota reached. If you are the app owner, visit{' '}
              <a
                href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-semibold text-amber-950 hover:text-amber-800"
              >
                maps developer site
              </a>{' '}
              for instructions to update your account.
            </span>
          </div>
        )}

        <Navbar
          activePage={activePage}
          onNavigate={navigateTo}
          savedCount={submissions.length}
          onOpenSaved={() => setSavedModalOpen(true)}
        />

        <div className="flex-1">
          {activePage === 'home' && (
            <HomePage
              onNavigate={navigateTo}
              onSelectService={handleSelectService}
              onQuickTrack={handleQuickTrack}
              servicesList={liveServicesList}
            />
          )}
          {activePage === 'services' && (
            <ServicesPage
              activeService={activeService}
              onChangeService={setActiveService}
              onSubmissionSaved={handleSaveSubmission}
              currentUser={currentUser}
              onSignIn={handleSignIn}
              servicesList={liveServicesList}
            />
          )}
          {activePage === 'courier' && (
            <CourierPage
              initialTrackingId={quickTrackingId}
              bookedShipments={bookedShipments}
              onBookCourier={handleBookCourier}
              currentUser={currentUser}
              courierRates={courierRates}
            />
          )}
          {activePage === 'about' && <AboutPage onNavigate={navigateTo} />}
          {activePage === 'contact' && <ContactPage currentUser={currentUser} />}
          {activePage === 'admin' && (
            <AdminPage
              authReady={authReady}
              currentUser={currentUser}
              isAdmin={isAdminUser}
              checkingAdmin={checkingAdmin}
              onSignIn={handleSignIn}
              onSignOut={handleSignOut}
              localSubmissions={submissions}
              localShipments={bookedShipments}
              courierRates={courierRates}
              serviceFees={serviceFees}
              ratesUpdatedAtIso={ratesUpdatedAtIso}
              onRatesSaved={handleRatesSaved}
              onNavigate={navigateTo}
              onQuickTrack={handleQuickTrack}
            />
          )}
        </div>

        <Footer onNavigate={navigateTo} onSelectService={handleSelectService} />
      </div>

      <SavedRequestsModal
        isOpen={savedModalOpen}
        onClose={() => setSavedModalOpen(false)}
        submissions={submissions}
        onDeleteSubmission={handleDeleteSubmission}
      />
    </div>
  );
}
