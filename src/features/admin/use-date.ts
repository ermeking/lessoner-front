"use client";

import { useFormatter } from "next-intl";

/** Dates of the admin panel, always in the time of Bishkek. */
export function useDate() {
  const format = useFormatter();
  return (iso: string) =>
    format.dateTime(new Date(iso), {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Bishkek",
    });
}
