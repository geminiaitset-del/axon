"use client";

import { FlaskConical } from "lucide-react";
import { useEffect, useState } from "react";
import { BRAND_LOGO_SRC, BRAND_NAME } from "@/lib/brand";
import { loadFactoryProfile } from "@/lib/internalStore";

type Props = {
  size?: "sm" | "md" | "lg";
  showFallbackIcon?: boolean;
};

const SIZE_CLASSES = {
  sm: "h-9 w-9",
  md: "h-11 w-11",
  lg: "h-16 w-16",
};

const SIZE_PIXELS = {
  sm: 36,
  md: 44,
  lg: 64,
};

export default function BrandLogo({ size = "md", showFallbackIcon = true }: Props) {
  const [failed, setFailed] = useState(false);
  const [logoSrc, setLogoSrc] = useState(BRAND_LOGO_SRC);

  useEffect(() => {
    const refreshLogo = () => {
      setFailed(false);
      setLogoSrc(loadFactoryProfile().logoPath || BRAND_LOGO_SRC);
    };
    refreshLogo();
    window.addEventListener("axon369:profile-updated", refreshLogo);
    return () => window.removeEventListener("axon369:profile-updated", refreshLogo);
  }, []);

  return (
    <span
      className={`${SIZE_CLASSES[size]} relative grid shrink-0 place-items-center overflow-hidden rounded-lg border border-mix-border bg-white shadow-sm dark:bg-black/20`}
      style={{ width: SIZE_PIXELS[size], height: SIZE_PIXELS[size] }}
    >
      {/* The uploaded logo is served from web/public/axon1.png and reused across the app. */}
      {!failed && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={logoSrc}
          alt={`${BRAND_NAME} logo`}
          className="h-full w-full object-contain"
          width={SIZE_PIXELS[size]}
          height={SIZE_PIXELS[size]}
          style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }}
          onError={() => setFailed(true)}
        />
      )}
      {failed && showFallbackIcon && <FlaskConical className="h-5 w-5 text-mix-accent" aria-hidden />}
    </span>
  );
}
