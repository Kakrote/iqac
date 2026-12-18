"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import site from "@/data/site.json";
import type { AccreditationBadgePublic } from "@/lib/cms/types";

const JSON_FALLBACK_BADGES: AccreditationBadgePublic[] = site.accreditation.badges.map((b) => ({
  label: b.label,
  asset: b.asset,
  altText: b.label,
}));

export default function AccreditationCarousel({
  initialBadges,
}: {
  initialBadges?: AccreditationBadgePublic[];
}) {
  const slide = useRef<HTMLDivElement>(null);
  const animation = useRef<gsap.core.Tween | null>(null);
  const [badges, setBadges] = useState<AccreditationBadgePublic[]>(
    initialBadges && initialBadges.length > 0 ? initialBadges : JSON_FALLBACK_BADGES,
  );

  // API-first on client with automatic JSON fallback on any API failure
  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function loadFromCmsApi() {
      try {
        const res = await fetch("/api/cms/accreditations?published=true", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!res.ok) {
          throw new Error(`CMS API failed with HTTP ${res.status}`);
        }
        const payload = (await res.json()) as {
          ok?: boolean;
          data?: AccreditationBadgePublic[];
        };
        if (!payload?.ok || !Array.isArray(payload.data)) {
          throw new Error("Invalid CMS API payload");
        }
        if (active) {
          setBadges(payload.data);
        }
      } catch (err) {
        if (!active || (err instanceof Error && err.name === "AbortError")) return;
        // Fallback to static site.json when CMS API fails
        setBadges(JSON_FALLBACK_BADGES);
      }
    }

    loadFromCmsApi();

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  useLayoutEffect(() => {
    if (!slide.current || badges.length === 0) return;

    const context = gsap.context(() => {
      animation.current = gsap.to(slide.current, {
        xPercent: -50,
        duration: Math.max(12, badges.length * 3.5),
        ease: "none",
        repeat: -1,
      });
    }, slide.current);

    return () => {
      animation.current = null;
      context.revert();
    };
  }, [badges]);

  const setPaused = (paused: boolean) => {
    animation.current?.timeScale(paused ? 0 : 1);
  };

  if (badges.length === 0) {
    return (
      <div className="accreditation-carousel">
        <p className="badge-label">No published accreditations available.</p>
      </div>
    );
  }

  const scrollingBadges = [...badges, ...badges];

  return (
    <div
      className="accreditation-carousel"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div
        className="accreditation-viewport"
        aria-label="Accreditation badges scrolling right to left"
      >
        <div
          ref={slide}
          className="accreditation-slide"
          style={{ width: `${(scrollingBadges.length / 3) * 100}%` }}
        >
          {scrollingBadges.map((badge, index) => {
            const content = (
              <>
                <div className="badge-placeholder">
                  <img src={badge.asset} alt={badge.altText || badge.label} />
                </div>
                <span className="badge-label">
                  {badge.label}
                  {badge.grade ? ` — ${badge.grade}` : ""}
                </span>
              </>
            );

            return badge.linkUrl ? (
              <a
                className="accreditation-badge"
                key={`${badge.id ?? badge.asset}-${index}`}
                href={badge.linkUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{ flexBasis: `${100 / scrollingBadges.length}%` }}
              >
                {content}
              </a>
            ) : (
              <div
                className="accreditation-badge"
                key={`${badge.id ?? badge.asset}-${index}`}
                style={{ flexBasis: `${100 / scrollingBadges.length}%` }}
              >
                {content}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
