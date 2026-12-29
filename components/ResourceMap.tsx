"use client";

import { useEffect, useRef } from "react";
import type { Map as LeafletMap, CircleMarker } from "leaflet";
import "leaflet/dist/leaflet.css";
import { CATEGORIES, directionsUrl, hasPin, type Resource } from "@/data/resources";
import { cn } from "@/lib/utils";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/**
 * Free OpenStreetMap map (Leaflet, no API key). Leaflet touches `window`, so it loads in the
 * browser only. Pins are coloured circles per category, so no marker images are needed.
 */
export function ResourceMap({
  places,
  focus,
  center,
  lang,
  apple,
  className,
}: {
  places: Resource[];
  /** `n` changes on every tap, so tapping the same place twice re-centres the map. */
  focus: { id: string; n: number } | null;
  /** Where the map starts, and where it goes when there are no pins (the chosen city). */
  center: { lat: number; lng: number; zoom: number };
  lang: "en" | "fr";
  apple: boolean;
  className?: string;
}) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletMap | null>(null);
  const pins = useRef(new Map<string, CircleMarker>());
  const focusRef = useRef(focus);
  focusRef.current = focus;

  const openPin = (id: string | null) => {
    const pin = id ? pins.current.get(id) : undefined;
    if (pin && map.current) {
      map.current.setView(pin.getLatLng(), 15);
      pin.openPopup();
    }
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelled || !el.current) return;
      if (!map.current) {
        map.current = L.map(el.current, { scrollWheelZoom: false }).setView([center.lat, center.lng], center.zoom);
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        }).addTo(map.current);
      }
      const m = map.current;
      pins.current.forEach((p) => p.remove());
      pins.current.clear();
      const located = places.filter(hasPin);
      for (const p of located) {
        const dir = directionsUrl(p, apple);
        const html =
          `<strong>${esc(p.name)}</strong><br>${esc(p.address ?? "")}` +
          (p.approximate ? `<br><em>${lang === "fr" ? "Position approximative (campus)" : "Approximate spot (campus)"}</em>` : "") +
          (dir ? `<br><a href="${esc(dir)}" target="_blank" rel="noopener">${lang === "fr" ? "Itinéraire" : "Directions"} →</a>` : "");
        const pin = L.circleMarker([p.lat, p.lng], { radius: 10, color: "#fff", weight: 2, fillColor: CATEGORIES[p.category].color, fillOpacity: 1 })
          .bindPopup(html)
          .addTo(m);
        pins.current.set(p.id, pin);
      }
      if (located.length) m.fitBounds(L.latLngBounds(located.map((p) => [p.lat, p.lng] as [number, number])), { padding: [30, 30], maxZoom: 15, animate: false });
      else m.setView([center.lat, center.lng], center.zoom, { animate: false });
      // A "Show on map" tap that came before the map finished loading.
      openPin(focusRef.current?.id ?? null);
    })();
    return () => {
      cancelled = true;
    };
    // center is a constant object per city: its identity changes only with the city.
  }, [places, center, lang, apple]);

  useEffect(() => openPin(focus?.id ?? null), [focus]);

  useEffect(
    () => () => {
      // Stop any zoom/pan animation first: removing a map mid-animation makes Leaflet throw.
      map.current?.stop();
      map.current?.off();
      map.current?.remove();
      map.current = null;
      pins.current.clear();
    },
    [],
  );

  return (
    <div
      ref={el}
      role="region"
      aria-label={lang === "fr" ? "Carte" : "Map"}
      className={cn("z-0 w-full overflow-hidden rounded-2xl border border-border", className)}
    />
  );
}
