import { notFound } from "next/navigation";

// Without a catch-all, an unknown address under a language prefix gets Next's own English 404
// outside the site layout. This route sends it to `[locale]/not-found.tsx` instead.
export default function CatchAll() {
  notFound();
}
