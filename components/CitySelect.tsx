"use client";

import { CITIES, CITY_IDS, type CityId } from "@/lib/cities";
import { useCity } from "@/lib/useCity";

export function CitySelect() {
  const [city, setCity] = useCity();
  return (
    <label className="flex items-center gap-1 text-sm">
      <span aria-hidden>📍</span>
      <select
        value={city}
        onChange={(e) => setCity(e.target.value as CityId)}
        aria-label="City / Ville"
        className="h-8 max-w-[11rem] rounded-lg border border-input bg-background px-2 text-sm"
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
