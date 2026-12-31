import { useState, type ReactNode } from "react";
import { getInstitutionLogoUrl } from "../../lib/institutions";

interface InstitutionLogoProps {
  institution: string | null | undefined;
  /** Used when the institution is empty or unknown. */
  name?: string;
  className: string;
  /** Shown when there is no logo or it fails to load. */
  fallback?: ReactNode;
}

/** Decorative: the institution's name is always shown next to it. */
export default function InstitutionLogo({
  institution,
  name,
  className,
  fallback = null,
}: InstitutionLogoProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const url = getInstitutionLogoUrl(institution) ?? getInstitutionLogoUrl(name);

  if (!url || url === failedUrl) return fallback;

  return (
    <img
      src={url}
      alt=""
      onError={() => setFailedUrl(url)}
      className={`shrink-0 object-cover ${className}`}
    />
  );
}
