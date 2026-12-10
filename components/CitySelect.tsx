"use client";

import { MapPinIcon } from "lucide-react";
import { CITIES, CITY_IDS, type CityId } from "@/lib/cities";
import { useCity } from "@/lib/useCity";

export function CitySelect() {
  const [city, setCity] = useCity();
  return (
    <label className="flex items-center gap-1.5">
      <MapPinIcon aria-hidden className="size-5 shrink-0 text-brand" />
      <select
        value={city}
        onChange={(e) => setCity(e.target.value as CityId)}
        aria-label="City / Ville"
        // 16px text: iOS zooms into any field under 16px. 44px tall for touch.
        className="h-11 max-w-[18rem] min-w-0 rounded-lg border border-input bg-background px-2 text-base"
      >
        {CITY_IDS.map((id) => (
          <option key={id} value={id}>
            {id === "other" ? "Other city / Autre ville" : CITIES[id].name}
          </option>
        ))}
      </select>
    </label>
  );
}
