"use client";

import { CITIES, CITY_IDS, type CityId } from "@/lib/cities";
import { useCity } from "@/lib/useCity";

export function CitySelect() {
  const [city, setCity] = useCity();
  return (
    <label className="city-select">
      <span aria-hidden>📍</span>
      <select value={city} onChange={(e) => setCity(e.target.value as CityId)} aria-label="City / Ville">
        {CITY_IDS.map((id) => (
          <option key={id} value={id}>
            {id === "other" ? "Other city / Autre ville" : CITIES[id].name}
          </option>
        ))}
      </select>
    </label>
  );
}
