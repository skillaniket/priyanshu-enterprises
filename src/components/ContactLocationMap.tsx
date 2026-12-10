// Interactive Google Map & Places API (New) location finder for ContactPage.
// Docs: https://developers.google.com/maps/documentation/javascript/place-search?utm_campaign=gmp_mcp_codeassist_v1_aistudio
import {
  APILoadingStatus,
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { ExternalLink, MapPin, Navigation, Search } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { CAFE_CONTACT } from '../data/servicesData';

interface PlaceSearchResult {
  id: string;
  displayName: string;
  formattedAddress: string;
  lat: number;
  lng: number;
  googleMapsURI: string;
  attributions: { provider: string; providerURI: string }[];
}

function isQuotaError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('OVER_QUERY_LIMIT') ||
    msg.includes('429') ||
    msg.includes('Quota')
  );
}

interface PlaceMarkerProps {
  place: PlaceSearchResult;
  isSelected: boolean;
  onSelect: () => void;
  onClose: () => void;
}

function PlaceMarker({ place, isSelected, onSelect, onClose }: PlaceMarkerProps) {
  const [markerRef, marker] = useAdvancedMarkerRef();

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: place.lat, lng: place.lng }}
        title={place.displayName}
        onClick={onSelect}
      >
        <Pin
          background={isSelected ? '#b91c1c' : '#1e3a8a'}
          borderColor={isSelected ? '#991b1b' : '#1e40af'}
          glyphColor="#ffffff"
          scale={isSelected ? 1.2 : 1.0}
        />
      </AdvancedMarker>
      {isSelected && marker && (
        <InfoWindow anchor={marker} maxWidth={260} onCloseClick={onClose}>
          <div className="space-y-1.5 text-slate-900 p-0.5">
            <p className="font-semibold text-sm leading-snug">{place.displayName}</p>
            {place.formattedAddress && (
              <p className="text-xs text-slate-600 leading-relaxed">{place.formattedAddress}</p>
            )}
            <a
              href={place.googleMapsURI || CAFE_CONTACT.googleMapsShareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-900 underline pt-0.5"
            >
              <span>Open in Google Maps</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            {place.attributions.length > 0 && (
              <div className="text-[11px] text-slate-500 pt-1 border-t border-slate-100">
                {place.attributions.map((attr, idx) =>
                  attr.providerURI ? (
                    <a
                      key={idx}
                      href={attr.providerURI}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline mr-2"
                    >
                      {attr.provider}
                    </a>
                  ) : (
                    <span key={idx} className="mr-2">
                      {attr.provider}
                    </span>
                  )
                )}
              </div>
            )}
          </div>
        </InfoWindow>
      )}
    </>
  );
}

function ContactMapInner() {
  const apiStatus = useApiLoadingStatus();
  const map = useMap();
  const placesLib = useMapsLibrary('places');
  const coreLib = useMapsLibrary('core');

  const [queryInput, setQueryInput] = useState('University Road, Near Prayag Pustak Bhawan, Prayagraj 211002');
  const [submittedQuery, setSubmittedQuery] = useState('University Road, Near Prayag Pustak Bhawan, Prayagraj 211002');
  const [places, setPlaces] = useState<PlaceSearchResult[]>([]);
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  const inFlightRef = useRef<{
    key: string;
    promise: Promise<PlaceSearchResult[]>;
  } | null>(null);
  const lastFetchedKeyRef = useRef<string>('');

  const requestKey = submittedQuery.trim();

  useEffect(() => {
    if (!placesLib || !requestKey) return;
    if (lastFetchedKeyRef.current === requestKey) return;

    let cancelled = false;
    setIsSearching(true);
    setSearchError(null);

    const runSearch = async (): Promise<PlaceSearchResult[]> => {
      const request = {
        textQuery: requestKey,
        fields: ['id', 'displayName', 'formattedAddress', 'location', 'googleMapsURI'],
        language: 'en',
        region: 'in',
        maxResultCount: 5,
        internalUsageAttributionIds: ['gmp_mcp_codeassist_v1_aistudio'],
      } as Parameters<typeof placesLib.Place.searchByText>[0];

      const { places: rawPlaces } = await placesLib.Place.searchByText(request);

      const normalized: PlaceSearchResult[] = [];
      for (const p of rawPlaces ?? []) {
        if (!p.location) continue;
        const lat = typeof p.location.lat === 'function' ? p.location.lat() : Number(p.location.lat);
        const lng = typeof p.location.lng === 'function' ? p.location.lng() : Number(p.location.lng);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;

        const rawAttributions = (p as { attributions?: Array<{ provider?: string | null; providerURI?: string | null }> }).attributions ?? [];
        const attributions = rawAttributions.map((a) => ({
          provider: a.provider ?? 'Google Maps contributor',
          providerURI: a.providerURI ?? '',
        }));

        normalized.push({
          id: p.id || `${lat},${lng}`,
          displayName: p.displayName || requestKey,
          formattedAddress: p.formattedAddress || '',
          lat,
          lng,
          googleMapsURI: p.googleMapsURI || '',
          attributions,
        });
      }
      return normalized;
    };

    let activePromise: Promise<PlaceSearchResult[]>;
    if (inFlightRef.current && inFlightRef.current.key === requestKey) {
      activePromise = inFlightRef.current.promise;
    } else {
      activePromise = runSearch();
      inFlightRef.current = { key: requestKey, promise: activePromise };
    }

    activePromise
      .then((results) => {
        if (cancelled) return;
        lastFetchedKeyRef.current = requestKey;
        inFlightRef.current = null;
        setPlaces(results);
        setSelectedPlaceId(results[0]?.id ?? null);
        setHasSearched(true);
        setIsSearching(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        lastFetchedKeyRef.current = requestKey;
        inFlightRef.current = null;
        setIsSearching(false);
        setHasSearched(true);
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          setSearchError('Map search temporarily paused due to quota limits. Use the direct Google Maps link below.');
        } else {
          setSearchError('Unable to fetch place search results right now. Use the direct Google Maps link below.');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [placesLib, requestKey]);

  useEffect(() => {
    if (!map || !coreLib || places.length === 0) return;

    if (places.length === 1) {
      map.panTo({ lat: places[0].lat, lng: places[0].lng });
      map.setZoom(15);
      return;
    }

    const bounds = new coreLib.LatLngBounds();
    for (const p of places) {
      bounds.extend({ lat: p.lat, lng: p.lng });
    }
    map.fitBounds(bounds, 48);
  }, [map, coreLib, places]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = queryInput.trim();
    if (!cleaned) return;
    if (cleaned === submittedQuery) {
      lastFetchedKeyRef.current = '';
      setSubmittedQuery('');
      setTimeout(() => setSubmittedQuery(cleaned), 0);
      return;
    }
    setSubmittedQuery(cleaned);
  };

  const handleSelectPlace = (place: PlaceSearchResult) => {
    setSelectedPlaceId(place.id);
    if (map) {
      map.panTo({ lat: place.lat, lng: place.lng });
      map.setZoom(15);
    }
  };

  if (apiStatus === APILoadingStatus.FAILED || apiStatus === APILoadingStatus.AUTH_FAILURE) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-center space-y-3">
        <p className="text-sm font-semibold text-amber-950">
          Interactive map preview could not load in this browser session.
        </p>
        <p className="text-xs text-amber-900">
          Open our verified shop pin directly in Google Maps for turn-by-turn directions.
        </p>
        <a
          href={CAFE_CONTACT.googleMapsShareUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-900 hover:bg-blue-800 text-white text-xs font-semibold transition-colors"
        >
          <Navigation className="w-4 h-4" />
          <span>Open Priyanshu Enterprises on Google Maps</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3">
        <form onSubmit={handleSearchSubmit} className="flex-1 flex gap-2">
          <label htmlFor="contact-map-search" className="sr-only">
            Search location or landmark on Google Maps
          </label>
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="contact-map-search"
              type="text"
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder="Search University Road, Prayag Pustak Bhawan, or nearby landmark..."
              className="w-full pl-10 pr-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-900 bg-white"
            />
          </div>
          <button
            type="submit"
            disabled={isSearching}
            className="px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-blue-900 disabled:opacity-60 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
          >
            {isSearching ? 'Searching...' : 'Search Map'}
          </button>
        </form>

        <a
          href={CAFE_CONTACT.googleMapsShareUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-blue-900 hover:bg-blue-800 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
        >
          <Navigation className="w-4 h-4" />
          <span>Open Shared Pin</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>

      {searchError && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
          {searchError}
        </div>
      )}

      {!searchError && hasSearched && !isSearching && places.length === 0 && (
        <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span>
            No public directory result matched &ldquo;{submittedQuery}&rdquo;. Try another nearby
            landmark or open our direct shared Google Maps pin.
          </span>
          <a
            href={CAFE_CONTACT.googleMapsShareUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-blue-900 underline whitespace-nowrap"
          >
            Open Shared Google Maps Link
          </a>
        </div>
      )}

      <div
        data-testid="contact-google-map"
        className="w-full h-[380px] sm:h-[420px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100 relative"
      >
        <GoogleMap
          mapId="DEMO_MAP_ID"
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          defaultCenter={{ lat: 22.5937, lng: 78.9629 }}
          defaultZoom={5}
          gestureHandling="cooperative"
          className="w-full h-full"
        >
          {places.map((place) => (
            <PlaceMarker
              key={place.id}
              place={place}
              isSelected={selectedPlaceId === place.id}
              onSelect={() => handleSelectPlace(place)}
              onClose={() => setSelectedPlaceId(null)}
            />
          ))}
        </GoogleMap>
      </div>

      {places.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
          {places.map((place) => {
            const active = selectedPlaceId === place.id;
            return (
              <button
                key={place.id}
                type="button"
                onClick={() => handleSelectPlace(place)}
                className={`text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                  active
                    ? 'border-blue-900 bg-blue-50/70'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-start gap-2">
                  <MapPin
                    className={`w-4 h-4 shrink-0 mt-0.5 ${
                      active ? 'text-red-700' : 'text-blue-900'
                    }`}
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">{place.displayName}</p>
                    {place.formattedAddress && (
                      <p className="text-[11px] text-slate-600 line-clamp-2 mt-0.5">
                        {place.formattedAddress}
                      </p>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function ContactLocationMap() {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY?.trim() || '';

  return (
    <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <p className="text-xs font-semibold text-blue-900">Google Maps Location &amp; Directions</p>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 mt-0.5">
            Find Priyanshu Enterprises on Google Maps
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            View the interactive map, search nearby landmarks, or open our shared Google Maps pin
            directly.
          </p>
        </div>

        <a
          href={CAFE_CONTACT.googleMapsShareUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 text-xs font-mono font-medium text-blue-900 bg-blue-50 hover:bg-blue-100 border border-blue-200 px-3.5 py-2 rounded-lg transition-colors self-start sm:self-center shrink-0"
        >
          <span>share.google/cD6F7QYYXorKr3Vko</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>

      {!apiKey ? (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center space-y-3">
          <p className="text-sm font-semibold text-slate-900">
            Interactive map requires a Google Maps API key.
          </p>
          <a
            href={CAFE_CONTACT.googleMapsShareUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-900 hover:bg-blue-800 text-white text-xs font-semibold transition-colors"
          >
            <Navigation className="w-4 h-4" />
            <span>Open Exact Location in Google Maps</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      ) : (
        <APIProvider apiKey={apiKey} libraries={['places', 'marker']} language="en" region="IN">
          <ContactMapInner />
        </APIProvider>
      )}
    </section>
  );
}
