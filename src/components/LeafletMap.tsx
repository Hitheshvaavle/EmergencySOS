import { useEffect, useRef } from 'react';
import L from 'leaflet';

export interface MapMarkerPoint {
  id: string;
  latitude: number;
  longitude: number;
  accuracy?: number | null;
  title: string;
  subtitle?: string;
  status?: 'Active' | 'Acknowledged' | 'Resolved' | 'Cancelled' | 'Live';
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function LeafletMap({
  markers,
  heightClass = 'h-80',
  ariaLabel = 'Interactive safety location map',
}: {
  markers: MapMarkerPoint[];
  heightClass?: string;
  ariaLabel?: string;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const initialCenter: [number, number] =
      markers.length > 0
        ? [markers[0].latitude, markers[0].longitude]
        : [20.5937, 78.9629]; // India geographic center fallback when no marker yet

    const map = L.map(el, {
      center: initialCenter,
      zoom: markers.length > 0 ? 14 : 4,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    const timer = window.setTimeout(() => {
      map.invalidateSize();
    }, 150);

    return () => {
      window.clearTimeout(timer);
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
    // Initialize map once; marker updates are handled in the effect below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    if (markers.length === 0) {
      return;
    }

    const bounds = L.latLngBounds([]);

    for (const point of markers) {
      const latLng: [number, number] = [point.latitude, point.longitude];
      bounds.extend(latLng);

      const isEmergency =
        point.status === 'Active' || point.status === 'Acknowledged';
      const color =
        point.status === 'Live'
          ? '#0f172a'
          : isEmergency
            ? '#dc2626'
            : '#16a34a';

      const marker = L.circleMarker(latLng, {
        radius: 9,
        color: '#ffffff',
        weight: 2.5,
        fillColor: color,
        fillOpacity: 0.95,
      });

      const popupHtml = `
        <div style="font-family: 'Plus Jakarta Sans', sans-serif; min-width: 170px;">
          <strong style="display:block; font-size:13px; color:#0f172a;">${escapeHtml(point.title)}</strong>
          ${point.subtitle ? `<span style="display:block; font-size:12px; color:#475569; margin-top:2px;">${escapeHtml(point.subtitle)}</span>` : ''}
          <span style="display:block; font-size:11px; font-family:monospace; color:#64748b; margin-top:4px;">${point.latitude.toFixed(5)}, ${point.longitude.toFixed(5)}</span>
        </div>
      `;
      marker.bindPopup(popupHtml);
      marker.addTo(group);

      if (point.accuracy && point.accuracy > 0 && markers.length === 1) {
        L.circle(latLng, {
          radius: Math.min(point.accuracy, 2000),
          color: '#dc2626',
          weight: 1,
          fillColor: '#dc2626',
          fillOpacity: 0.1,
        }).addTo(group);
      }
    }

    if (markers.length === 1) {
      map.setView([markers[0].latitude, markers[0].longitude], 15);
    } else {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 14 });
    }
    map.invalidateSize();
  }, [markers]);

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label={ariaLabel}
      data-testid="leaflet-map"
      className={`w-full ${heightClass} rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800`}
    />
  );
}
