"use client";

import { useSyncExternalStore } from "react";
import { toISODate } from "./card-details";

const subscribe = () => () => {};
const getSnapshot = () => toISODate(new Date());
const getServerSnapshot = () => null;

/** Local date "YYYY-MM-DD", or null on the server / first hydration render. */
export function useToday(): string | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
