"use client";

import { useEffect, useState } from "react";
import { browserSupportsPasskeys, passkeysSwitchedOn } from "./passkeys";

/**
 * True when passkeys can be offered here: the switch is on and this browser supports them.
 * False on the server and on the first render, so the page hydrates the same way everywhere.
 */
export function usePasskeys(): boolean {
  const [ok, setOk] = useState(false);
  useEffect(() => {
    setOk(passkeysSwitchedOn(process.env.NEXT_PUBLIC_PASSKEYS_ENABLED) && browserSupportsPasskeys());
  }, []);
  return ok;
}
