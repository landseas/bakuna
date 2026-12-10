"use client";

import Link from "next/link";
import { useState } from "react";

const sources = {
  cdc: { label: "CDC: Vaccine schedules for families (United States)", url: "https://www.cdc.gov/vaccines/imz-schedules/index.html" },
  child: { label: "CDC: Birth to age 6 (US schedule)", url: "https://www.cdc.gov/vaccines/imz-schedules/child-easyread.html" },
  teen: { label: "CDC: Ages 7–18 (US schedule)", url: "https://www.cdc.gov/vaccines/imz-schedules/adolescent-easyread.html" },
  adult: { label: "CDC: Ages 19 and older (US schedule)", url: "https://www.cdc.gov/vaccines/imz-schedules/adult-easyread.html" },
  unicef: { label: "UNICEF Philippines: Childhood vaccination", url: "https://www.unicef.org/philippines/vaccines-children-faqs" },
  doh: { label: "DOH: National Immunization Program", url: "https://ro11.doh.gov.ph/immunization-program/" },
  who: { label: "WHO: Vaccination explained", url: "https://www.who.int/news-room/questions-and-answers/item/vaccines-and-immunization-what-is-vaccination" },
  safety: { label: "WHO: Vaccine safety", url: "https://www.who.int/news-room/questions-and-answers/item/vaccines-and-immunization-vaccine-safety" },
  bcg: { label: "WHO: BCG vaccine safety", url: "https://www.who.int/groups/global-advisory-committee-on-vaccine-safety/topics/bcg-vaccines" },
  hpv: { label: "WHO: HPV immunization", url: "https://www.who.int/activities/immunizing-against-hpv/immunizing-against-hpv" },
  rabies: { label: "WHO: Rabies prevention", url: "https://www.who.int/news-room/fact-sheets/detail/rabies" },
  reactions: { label: "WHO: Vaccine reaction information", url: "https://www.who.int/teams/regulation-prequalification/regulation-and-safety/pharmacovigilance/guidance/reaction-rates-information-sheets" },
};

type Source = keyof typeof sources;
const categories = ["All vaccines", "Birth–6 years", "7–18 years", "19+ years"] as const;
type Category = (typeof categories)[number];
type Vaccine = {
  id: string; name: string; disease: string; groups: Category[]; timing: string;
  benefit: string; effects: string; refs: Source[];
};

const vaccines: Vaccine[] = [
  { id: "bcg", name: "BCG", disease: "Tuberculosis (TB)", groups: ["Birth–6 years"], timing: "Usually offered at birth in the Philippine routine program.", benefit: "Helps protect young children from severe forms of tuberculosis, including TB meningitis.", effects: "A small bump or sore at the injection site may develop and heal, sometimes leaving a scar.", refs: ["unicef", "bcg"] },
  { id: "hepb", name: "Hepatitis B", disease: "Hepatitis B infection", groups: ["Birth–6 years", "7–18 years", "19+ years"], timing: "Begins at birth in the routine program. Ask about catch-up doses if needed.", benefit: "Helps prevent hepatitis B infection and its long-term complications, including liver disease.", effects: "Injection-site discomfort or a mild fever may occur.", refs: ["unicef", "child", "adult", "safety", "reactions"] },
  { id: "penta", name: "Pentavalent (DPT-HepB-Hib)", disease: "Diphtheria, tetanus, pertussis (whooping cough), hepatitis B and Hib disease", groups: ["Birth–6 years"], timing: "Given as a series during infancy.", benefit: "Combines protection against five infections, including those that can cause serious breathing problems or meningitis.", effects: "A sore injection site or fever may occur. Ask about reactions specific to the product used.", refs: ["doh", "unicef", "reactions"] },
  { id: "polio", name: "Polio (OPV / IPV)", disease: "Poliomyelitis", groups: ["Birth–6 years"], timing: "Multiple doses are given during childhood. Ask about oral and injected doses.", benefit: "Protects against polio, which can lead to permanent paralysis.", effects: "The injected form may cause temporary pain or redness. Oral and injected products have different safety profiles.", refs: ["unicef", "child", "reactions"] },
  { id: "pcv", name: "Pneumococcal (PCV)", disease: "Pneumococcal disease", groups: ["Birth–6 years", "19+ years"], timing: "Part of infant immunization; some adults may also benefit depending on age and health.", benefit: "Helps prevent illnesses caused by covered pneumococcal bacteria, such as some forms of pneumonia and meningitis.", effects: "Temporary soreness at the injection site or fever may occur.", refs: ["unicef", "child", "adult", "reactions"] },
  { id: "mmr", name: "Measles, Mumps & Rubella (MMR)", disease: "Measles, mumps and rubella", groups: ["Birth–6 years", "7–18 years", "19+ years"], timing: "Part of routine childhood vaccination; ask a clinician about catch-up if you are not protected.", benefit: "Helps prevent measles complications and the other infections covered by this combination vaccine.", effects: "Mild fever or a temporary rash may occur. Soreness at the injection site is also possible.", refs: ["unicef", "child", "reactions"] },
  { id: "hpv", name: "Human Papillomavirus (HPV)", disease: "HPV-related cancers, including cervical cancer", groups: ["7–18 years", "19+ years"], timing: "Most effective when given before exposure to HPV. Ask about school-based vaccination and age eligibility.", benefit: "Reduces the risk of cancers caused by the HPV types covered by the vaccine.", effects: "Temporary soreness or swelling where the vaccine was injected may occur.", refs: ["hpv", "unicef", "teen", "adult", "reactions"] },
  { id: "td", name: "Tetanus & Diphtheria (Td / Tdap)", disease: "Tetanus and diphtheria; also pertussis with Tdap", groups: ["7–18 years", "19+ years"], timing: "Ask a health worker about boosters, pregnancy-related recommendations and wound care.", benefit: "Maintains protection against serious bacterial illnesses after earlier vaccination.", effects: "Pain at the injection site or mild fever may occur.", refs: ["unicef", "teen", "adult", "reactions"] },
  { id: "flu", name: "Influenza (Flu)", disease: "Seasonal influenza", groups: ["Birth–6 years", "7–18 years", "19+ years"], timing: "Ask about annual vaccination, age eligibility and recommended products.", benefit: "Helps reduce the risk of influenza and its serious complications.", effects: "For injected vaccines, soreness or mild fever may occur.", refs: ["child", "teen", "adult", "reactions"] },
  { id: "rotavirus", name: "Rotavirus", disease: "Rotavirus gastroenteritis", groups: ["Birth–6 years"], timing: "Used in early infancy. Ask a pediatrician promptly because age limits apply.", benefit: "Helps prevent severe diarrhea and dehydration caused by rotavirus.", effects: "Temporary irritability, diarrhea or vomiting may occur. Ask about uncommon serious reactions.", refs: ["child", "reactions"] },
  { id: "hepa", name: "Hepatitis A", disease: "Hepatitis A infection", groups: ["Birth–6 years", "7–18 years", "19+ years"], timing: "Ask about childhood vaccination, catch-up and individual risk factors.", benefit: "Helps prevent a viral infection that affects the liver.", effects: "Soreness, headache or mild fever may occur.", refs: ["child", "adult", "reactions"] },
  { id: "varicella", name: "Varicella (Chickenpox)", disease: "Chickenpox", groups: ["Birth–6 years", "7–18 years", "19+ years"], timing: "Ask about vaccination if you are not immune. Live vaccines have specific precautions, including during pregnancy.", benefit: "Helps protect against chickenpox and its complications.", effects: "Soreness, fever or a mild rash may occur.", refs: ["child", "adult", "reactions"] },
  { id: "zoster", name: "Herpes Zoster (Shingles)", disease: "Shingles", groups: ["19+ years"], timing: "Ask about eligibility based on age, immune status and the vaccine available locally.", benefit: "Helps prevent shingles and persistent nerve pain associated with it.", effects: "Temporary soreness, tiredness or fever may occur.", refs: ["adult", "safety"] },
  { id: "meningococcal", name: "Meningococcal (ACWY / B)", disease: "Meningococcal disease", groups: ["7–18 years", "19+ years"], timing: "Recommendations depend on age, risk, travel, and the vaccine product. Ask your healthcare provider.", benefit: "Helps protect against covered strains that can cause meningitis and bloodstream infections.", effects: "Injection-site pain, headache or fever may occur.", refs: ["teen", "adult", "reactions"] },
  { id: "covid", name: "COVID-19", disease: "COVID-19", groups: ["Birth–6 years", "7–18 years", "19+ years"], timing: "Ask about current Philippine guidance, eligibility and available products; recommendations can change.", benefit: "Helps reduce the risk of severe COVID-19 illness.", effects: "Soreness, tiredness or fever may occur. Ask about product-specific risks.", refs: ["child", "teen", "adult", "safety"] },
  { id: "rabies", name: "Rabies", disease: "Rabies virus infection", groups: ["Birth–6 years", "7–18 years", "19+ years"], timing: "Urgent assessment after a possible exposure; preventive vaccination is also used in some high-risk situations.", benefit: "Timely post-exposure treatment can prevent rabies before symptoms develop. Other treatment may also be needed.", effects: "A sore injection site or mild fever may occur.", refs: ["rabies", "reactions"] },
];

const ageGuides: { category: Exclude<Category, "All vaccines">; title: string; description: string; source: Source }[] = [
  { category: "Birth–6 years", title: "Babies & young children", description: "Explore early childhood vaccines and discuss routine doses with your health center.", source: "child" },
  { category: "7–18 years", title: "School-age children & teens", description: "Learn about school-based vaccination, boosters and catch-up protection.", source: "teen" },
  { category: "19+ years", title: "Adults & older adults", description: "Explore vaccines that may be relevant to your age, health and risk factors.", source: "adult" },
];

const myths = [
  { myth: "Vaccines cause autism.", fact: "Large bodies of research have found no causal link between vaccination and autism." },
  { myth: "Healthy people do not need vaccination.", fact: "Vaccination builds protection before exposure, including in people who are currently well." },
  { myth: "Vaccines never cause side effects.", fact: "Temporary reactions are possible. Serious reactions are uncommon, and vaccine safety is monitored." },
];
const faqs = [
  { q: "Where can I get free childhood vaccines?", a: "Routine infant vaccines are provided through public health centers in the Philippines. Ask your barangay health center about eligibility, stock, clinic schedules and any costs for vaccines outside the routine program." },
  { q: "What if I missed a vaccine dose?", a: "Bring your vaccination record to a health worker. They can determine which catch-up doses you need and when to receive them." },
  { q: "What should I bring to my appointment?", a: "Bring any existing vaccination records, identification if required by your facility, and information about allergies, medications and medical conditions." },
  { q: "What should I tell my healthcare provider before vaccination?", a: "Tell them about pregnancy, serious allergies, past vaccine reactions, current illness, immune conditions and medicines. Eligibility and precautions vary by vaccine." },
  { q: "When should I get help after vaccination?", a: "Seek emergency care if you develop trouble breathing, swelling of the face or throat, or collapse. For other unexpected, persistent or worsening symptoms, contact a health professional." },
];

function SourceLink({ id }: { id: Source }) {
  const source = sources[id];
  return <a href={source.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-teal-700 underline decoration-teal-200 underline-offset-4 hover:text-teal-900">{source.label} <span aria-hidden="true">↗</span></a>;
}

export default function VaccineInformationPage() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Category>("All vaccines");
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const filtered = vaccines.filter((vaccine) => {
    const text = `${vaccine.name} ${vaccine.disease} ${vaccine.benefit} ${vaccine.id}`.toLowerCase();
    return (category === "All vaccines" || vaccine.groups.includes(category)) && words.every((word) => text.includes(word));
  });

  return (
    <main className="min-h-screen bg-slate-50 text-slate-800">
      <header className="sticky top-0 z-40 border-b border-slate-100 bg-white">
        <nav aria-label="Main navigation" className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-6">
          <Link href="/" className="text-3xl font-extrabold tracking-tight text-teal-700">bakUna<span className="text-amber-500">!</span></Link>
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Link href="/" className="rounded-full px-3 py-2 text-slate-600 hover:bg-teal-50">Home</Link>
            <Link href="/dashboard" className="rounded-full border border-teal-200 px-4 py-2 text-teal-700 hover:bg-teal-50">Dashboard</Link>
          </div>
        </nav>
      </header>
      <section className="border-b border-teal-100 bg-gradient-to-br from-teal-50 via-white to-cyan-50">
        <div className="mx-auto max-w-7xl px-5 py-12 sm:px-6 md:py-16">
          <p className="mb-4 inline-flex rounded-full border border-teal-100 bg-white px-4 py-2 text-xs font-bold uppercase tracking-wider text-teal-700">Your guide to immunization</p>
          <h1 className="max-w-3xl text-4xl font-extrabold tracking-tight text-slate-900 md:text-5xl">Vaccine Information <span className="text-teal-700">Hub</span></h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-slate-600 md:text-lg">Make informed health decisions. Explore common vaccines, the diseases they protect against, and what to expect before and after vaccination.</p>
          <div className="mt-6 flex flex-wrap gap-3 text-sm font-semibold"><a href="#library" className="rounded-full bg-teal-700 px-5 py-3 text-white hover:bg-teal-800">Explore vaccines</a><a href="#questions" className="rounded-full border border-teal-200 bg-white px-5 py-3 text-teal-800 hover:bg-teal-50">Common questions</a></div>
        </div>
      </section>
      <div className="mx-auto max-w-7xl space-y-12 px-5 py-10 sm:px-6">
        <section aria-labelledby="age-title">
          <h2 id="age-title" className="text-2xl font-bold text-slate-900">Vaccines by age</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">Explore life stages using the CDC family schedule structure. The linked CDC charts describe US recommendations, not the official Philippine schedule.</p>
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            {ageGuides.map((guide) => <article key={guide.category} className="flex flex-col rounded-2xl border border-teal-100 bg-white p-5 shadow-sm">
              <span className="self-start rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800">{guide.category}</span>
              <h3 className="mt-3 text-lg font-bold text-slate-900">{guide.title}</h3>
              <p className="mt-2 flex-1 text-sm leading-6 text-slate-600">{guide.description}</p>
              <a href="#library" onClick={() => { setCategory(guide.category); setQuery(""); }} className="mt-4 self-start rounded-full bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800">Browse vaccines</a>
              <p className="mt-3 text-xs"><SourceLink id={guide.source} /></p>
            </article>)}
          </div>
          <aside className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950"><strong>For Filipino families:</strong> Confirm vaccine timing, eligibility and availability with your local health worker. Use <SourceLink id="doh" /> and <SourceLink id="unicef" /> for Philippine program information. Routine infant vaccines are offered free through barangay health centers; availability and eligibility should be confirmed locally.</aside>
        </section>
        <section aria-labelledby="library-title" id="library" className="scroll-mt-28">
          <h2 id="library-title" className="text-2xl font-bold text-slate-900">Explore vaccines</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">Browse by life stage or search by vaccine or disease. Categories are for browsing, not individual eligibility.</p>
          <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
            <label htmlFor="vaccine-search" className="text-sm font-semibold text-slate-800">Search vaccines</label>
            <input id="vaccine-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="e.g. measles, HPV, hepatitis B" className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-200" />
            <div role="group" aria-label="Filter by life stage" className="mt-4 flex flex-wrap gap-2">
              {categories.map((item) => <button key={item} type="button" aria-pressed={category === item} onClick={() => setCategory(item)} className={`rounded-full px-4 py-2 text-sm font-semibold transition focus-visible:ring-2 focus-visible:ring-teal-600 ${category === item ? "bg-teal-700 text-white" : "bg-slate-100 text-slate-700 hover:bg-teal-50"}`}>{item}</button>)}
            </div>
          </div>
          <p aria-live="polite" className="mb-4 mt-5 text-sm font-medium text-slate-600">{filtered.length} {filtered.length === 1 ? "vaccine" : "vaccines"} found</p>
          {filtered.length === 0 ? <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center"><h3 className="font-bold">No matching vaccines</h3><p className="mt-2 text-sm text-slate-600">Try another keyword or clear the filters.</p><button type="button" onClick={() => { setQuery(""); setCategory("All vaccines"); }} className="mt-4 rounded-full bg-teal-700 px-5 py-2 text-sm font-semibold text-white">Reset filters</button></div> : (
            <div className="grid items-start gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filtered.map((vaccine) => (
                <article key={vaccine.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700" aria-hidden="true"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/></svg></div>
                  <h3 className="text-lg font-bold leading-snug text-slate-900">{vaccine.name}</h3>
                  <p className="mt-2 text-sm font-semibold leading-6 text-teal-800">Protects against: {vaccine.disease}</p>
                  <p className="mt-3 text-sm leading-6 text-slate-600">{vaccine.benefit}</p>
                  <details className="mt-4 border-t border-slate-100 pt-4">
                    <summary className="cursor-pointer text-sm font-bold text-teal-700">Learn more</summary>
                    <div className="mt-4 space-y-3 text-sm leading-6 text-slate-600">
                      <div><h4 className="font-bold text-slate-900">When to ask about it</h4><p>{vaccine.timing}</p></div>
                      <div><h4 className="font-bold text-slate-900">Possible reactions</h4><p>{vaccine.effects}</p></div>
                      <div><h4 className="font-bold text-slate-900">Sources</h4><ul className="space-y-1">{vaccine.refs.map((ref) => <li key={ref}><SourceLink id={ref} /></li>)}</ul></div>
                    </div>
                  </details>
                </article>
              ))}
            </div>
          )}
          <aside className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm leading-6 text-amber-950"><h3 className="font-bold">Possible rabies exposure?</h3><p className="mt-1">After a potentially infectious bite or scratch, immediately wash the wound with soap and running water for at least 15 minutes and seek urgent care at an animal bite treatment center or emergency facility. Do not wait for a routine appointment.</p><p className="mt-2"><SourceLink id="rabies" /></p></aside>
        </section>
        <section aria-labelledby="myths-title">
          <h2 id="myths-title" className="text-2xl font-bold text-slate-900">Myths vs. facts</h2>
          <p className="mt-2 text-sm text-slate-600">Find reliable answers to common misconceptions.</p>
          <div className="mt-5 grid gap-4 md:grid-cols-3">{myths.map(({myth, fact}) => <article key={myth} className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs font-bold uppercase tracking-wide text-amber-800">Myth</p><h3 className="mt-2 font-bold text-slate-900">{myth}</h3><p className="mt-5 text-xs font-bold uppercase tracking-wide text-teal-700">Fact</p><p className="mt-2 text-sm leading-6 text-slate-600">{fact}</p></article>)}</div>
          <p className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm"><SourceLink id="unicef" /><SourceLink id="safety" /><SourceLink id="who" /></p>
        </section>
        <section id="questions" aria-labelledby="faq-title" className="scroll-mt-28">
          <h2 id="faq-title" className="text-2xl font-bold text-slate-900">Frequently asked questions</h2>
          <div className="mt-5 divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white px-5 sm:px-6">{faqs.map(({q,a}) => <details key={q} className="py-4"><summary className="cursor-pointer font-semibold text-slate-900">{q}</summary><p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">{a}</p></details>)}</div>
          <p className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm"><SourceLink id="unicef" /><SourceLink id="safety" /></p>
        </section>
        <section aria-labelledby="sources-title" className="rounded-2xl border border-teal-100 bg-teal-50 p-6 sm:p-8">
          <h2 id="sources-title" className="text-xl font-bold text-teal-900">Trusted information, better decisions</h2>
          <p className="mt-2 text-sm leading-6 text-slate-700">This library is for general health education, not a personal vaccination schedule or medical advice. Ask a qualified health worker to confirm the current Philippine schedule, your eligibility, risks and local availability.</p>
          <ul className="mt-4 space-y-2 text-sm">{(["cdc", "child", "teen", "adult", "doh", "unicef", "who", "safety"] as Source[]).map((id) => <li key={id}><SourceLink id={id} /></li>)}</ul>
          <Link href="/appointments" className="mt-6 inline-flex rounded-full bg-teal-700 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-800">Go to appointment booking</Link>
        </section>
        <footer className="border-t border-slate-200 py-6 text-center text-sm text-slate-500">© 2026 bakUna! • Your Vaccination Records. Anytime. Anywhere.</footer>
      </div>
    </main>
  );
}
