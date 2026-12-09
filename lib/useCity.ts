"use client";

import { useEffect, useState } from "react";
import { isCityId, type CityId } from "./cities";

const KEY = "sc-city";
const EVENT = "sc-city-change";

export function getStoredCity(): CityId | null {
  try {
    const v = localStorage.getItem(KEY);
    return isCityId(v) ? v : null;
  } catch {
    return null;
  }
}

export function setStoredCity(city: CityId) {
  localStorage.setItem(KEY, city);
  window.dispatchEvent(new CustomEvent(EVENT, { detail: city }));
}

/** The city chosen in the header, shared by every page and kept on this device. */
export function useCity(): [CityId, (c: CityId) => void, boolean] {
  const [city, setCity] = useState<CityId>("lille");
  const [chosen, setChosen] = useState(false);
  useEffect(() => {
    const stored = getStoredCity();
    if (stored) {
      setCity(stored);
      setChosen(true);
    }
    const onChange = (e: Event) => {
      const c = (e as CustomEvent).detail;
      if (isCityId(c)) {
        setCity(c);
        setChosen(true);
      }
    };
    window.addEventListener(EVENT, onChange);
    return () => window.removeEventListener(EVENT, onChange);
  }, []);
  return [city, setStoredCity, chosen];
}
