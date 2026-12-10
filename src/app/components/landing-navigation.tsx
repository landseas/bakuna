"use client";

import { useEffect, useState } from "react";

const sections = [
  { id: "home", label: "Home" },
  { id: "about", label: "About" },
  { id: "features", label: "Features" },
  { id: "users", label: "Who We Serve" },
];

export default function LandingNavigation() {
  const [activeSection, setActiveSection] = useState("home");

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visibleSections = entries
          .filter((entry) => entry.isIntersecting)
          .sort(
            (first, second) =>
              first.boundingClientRect.top - second.boundingClientRect.top
          );

        if (visibleSections[0]) {
          setActiveSection(visibleSections[0].target.id);
        }
      },
      { rootMargin: "-15% 0px -70% 0px" }
    );

    sections.forEach(({ id }) => {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    });

    return () => observer.disconnect();
  }, []);

  return (
    <div className="hidden items-center gap-2 text-sm font-medium text-slate-600 md:flex">
      {sections.map(({ id, label }) => (
        <a
          key={id}
          href={`#${id}`}
          onClick={() => setActiveSection(id)}
          aria-current={activeSection === id ? "location" : undefined}
          className={`rounded-full px-3 py-2 transition-colors ${
            activeSection === id
              ? "bg-teal-100 text-teal-800"
              : "hover:bg-teal-50 hover:text-teal-700"
          }`}
        >
          {label}
        </a>
      ))}
    </div>
  );
}
