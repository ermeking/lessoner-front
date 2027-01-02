import {
  BookOpen,
  Code,
  Compass,
  Database,
  Languages,
  Sparkles,
  type LucideIcon,
} from "lucide-react";

// `Track.icon` is a free-form string set in the admin; unknown values fall back to a book.
const ICONS: Record<string, LucideIcon> = {
  code: Code,
  book: BookOpen,
  compass: Compass,
  sparkles: Sparkles,
  database: Database,
  languages: Languages,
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
