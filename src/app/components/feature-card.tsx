"use client";

import { useEffect, useRef, useState } from "react";

type FeatureCardProps = {
  icon: string;
  title: string;
  description: string;
  index: number;
};

export default function FeatureCard({
  icon,
  title,
  description,
  index,
}: FeatureCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const card = cardRef.current;
    if (
      !card ||
      !("IntersectionObserver" in window) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsVisible(entry.isIntersecting);
      },
      { threshold: 0.15 }
    );

    observer.observe(card);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={cardRef}
      style={{ transitionDelay: isVisible ? `${index * 100}ms` : "0ms" }}
      className={`h-full rounded-3xl border border-white/70 bg-white p-8 shadow-sm transition duration-700 hover:-translate-y-1 hover:bg-teal-50 hover:shadow-xl motion-reduce:transition-none ${
        isVisible ? "translate-x-0 opacity-100" : "-translate-x-12 opacity-0"
      }`}
    >
      <div className="inline-flex rounded-2xl bg-teal-50 p-4 text-3xl">
        {icon}
      </div>

      <h3 className="mt-6 text-xl font-bold text-teal-950">{title}</h3>

      <p className="mt-3 leading-7 text-slate-600">{description}</p>
    </div>
  );
}
