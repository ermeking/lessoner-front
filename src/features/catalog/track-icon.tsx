import { BookOpen, Code, Compass, type LucideIcon } from "lucide-react";

// `Track.icon` is a free-form string set in the admin; unknown values fall back to a book.
const ICONS: Record<string, LucideIcon> = {
  code: Code,
  book: BookOpen,
  compass: Compass,
};

export function TrackIcon({
  name,
  className,
}: {
  name: string | null;
  className?: string;
}) {
  const Icon = (name && ICONS[name]) || BookOpen;
  return <Icon className={className} aria-hidden />;
}
