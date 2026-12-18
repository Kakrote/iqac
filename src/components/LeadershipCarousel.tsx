"use client";

import { useState } from "react";
import images from "@/data/images.json";
import site from "@/data/site.json";

export interface LeadershipMessageItem {
  quote: string;
  name: string;
  role: string;
  asset?: string;
}

export default function LeadershipCarousel({
  messages = site.leadership.messages,
}: {
  messages?: LeadershipMessageItem[];
}) {
  const safeMessages: LeadershipMessageItem[] =
    messages.length > 0 ? messages : site.leadership.messages;
  const [activeIndex, setActiveIndex] = useState(0);
  const currentIndex = activeIndex % safeMessages.length;
  const activeMessage = safeMessages[currentIndex];

  const move = (direction: number) => {
    setActiveIndex(
      (current) => (current + direction + safeMessages.length) % safeMessages.length,
    );
  };

  return (
    <div className="leader-carousel">
      <div className="leader-profile">
        {activeMessage.asset ? (
          <img
            className="placeholder object-cover"
            src={activeMessage.asset}
            alt={activeMessage.name}
          />
        ) : (
          <div className="placeholder">
            <span>{images.leader.label}</span>
          </div>
        )}
        <div>
          <p>{activeMessage.quote}</p>
          <h3>{activeMessage.name}</h3>
          <span>{activeMessage.role}</span>
        </div>
      </div>
      <div className="carousel-controls">
        <button type="button" onClick={() => move(-1)} aria-label="Previous leadership message">
          ←
        </button>
        <span>
          {String(currentIndex + 1).padStart(2, "0")} /{" "}
          {String(safeMessages.length).padStart(2, "0")}
        </span>
        <button type="button" onClick={() => move(1)} aria-label="Next leadership message">
          →
        </button>
      </div>
    </div>
  );
}
