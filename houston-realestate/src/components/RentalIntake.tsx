"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { site } from "@/config/site";
import { trackLead } from "@/lib/track";
import { CheckIcon } from "./Icons";

/**
 * RENTAL INTAKE — a step-by-step version of the rental intake questionnaire.
 * Every submission is emailed through /api/lead (same as the other site forms).
 * Fair housing: no questions about children, age, or other protected traits.
 */

type Q = {
  name: string;
  label: string;
  kind: "text" | "email" | "tel" | "number" | "textarea" | "choice" | "multi";
  required?: boolean;
  options?: string[];
  hint?: string;
  placeholder?: string;
  autoComplete?: string;
  half?: boolean;
  /** Only ask when another answer matches */
  showIf?: (a: Answers) => boolean;
};
type Answers = Record<string, string>;
type Step = { title: string; intro: string; questions: Q[]; extra?: ReactNode };

const hasRecord = (a: Answers) => /Broken lease|Eviction/.test(a.history_issues ?? "");

const steps: Step[] = [
  {
    title: "About you",
    intro: "Takes about 2 minutes. This is not an application — it tells me how to work your file.",
    questions: [
      { name: "first_name", label: "First name", kind: "text", required: true, autoComplete: "given-name", half: true },
      { name: "last_name", label: "Last name", kind: "text", required: true, autoComplete: "family-name", half: true },
      { name: "email", label: "Email", kind: "email", required: true, autoComplete: "email", half: true },
      { name: "phone", label: "Phone", kind: "tel", required: true, autoComplete: "tel", half: true },
      { name: "listing", label: "Home you asked about (optional)", kind: "text", placeholder: "Address or listing number, if you have one" },
    ],
  },
  {
    title: "Who's moving",
    intro: "Every adult on the lease is screened, so I list them up front.",
    questions: [
      { name: "occupants", label: "How many people in total will live in the home?", kind: "number", required: true, half: true },
      { name: "pets", label: "How many pets?", kind: "choice", required: true, options: ["No pets", "1", "2", "3+"], half: true },
      { name: "adults", label: "Full names of everyone 18 or older who will live there", kind: "textarea", required: true, placeholder: "One per line, including you" },
      {
        name: "pet_breeds",
        label: "Pet type and breed",
        kind: "text",
        required: true,
        placeholder: "e.g. dog, Labrador, 60 lbs",
        hint: "Service and assistance animals aren't pets. Tell me separately; they aren't charged pet fees.",
        showIf: (a) => !!a.pets && a.pets !== "No pets",
      },
    ],
  },
  {
    title: "The home",
    intro: "What you're looking for and when.",
    questions: [
      { name: "move_date", label: "Expected move date", kind: "text", required: true, placeholder: "e.g. Jan 15", half: true },
      { name: "bedrooms", label: "Bedrooms", kind: "choice", required: true, options: ["1", "2", "3", "4", "5+"], half: true },
      { name: "area", label: "Where do you want to live?", kind: "text", required: true, placeholder: "e.g. Spring, The Woodlands, Conroe", half: true },
      { name: "budget", label: "Monthly budget", kind: "text", required: true, placeholder: "e.g. $1,800–$2,100", half: true },
      { name: "dealbreakers", label: "Any dealbreakers?", kind: "textarea", required: true, placeholder: "e.g. no two-story, need a fenced yard" },
    ],
  },
  {
    title: "Work & income",
    intro: "Most homes ask for income of about 3× the rent, based on gross pay.",
    questions: [
      { name: "job", label: "Job position", kind: "text", required: true, half: true },
      { name: "job_length", label: "Time at this job / business", kind: "text", required: true, placeholder: "e.g. 2 years", half: true },
      {
        name: "gross_income",
        label: "Monthly gross income (before taxes)",
        kind: "text",
        required: true,
        placeholder: "e.g. $5,200",
        hint: "Before taxes and deductions. Example: 80 hours × $25/hr = $2,000 gross, even if your check says $1,007.",
      },
      { name: "pay_frequency", label: "How are you paid?", kind: "choice", required: true, options: ["Monthly", "Biweekly", "Weekly", "Daily"] },
      { name: "bank_statements", label: "Do you have bank statements?", kind: "choice", required: true, options: ["Yes", "No"], half: true },
      { name: "military", label: "Have you served in the military? (optional)", kind: "choice", options: ["Yes", "No"], half: true },
    ],
  },
  {
    title: "Rental history",
    intro: "Honest answers help me find homes that will approve you. Nothing here is a deal-breaker by itself.",
    questions: [
      { name: "credit", label: "Credit score (estimate is fine)", kind: "choice", required: true, options: ["750+", "700–749", "650–699", "600–649", "Under 600", "Not sure"] },
      { name: "rental_history", label: "How is your rental history?", kind: "choice", required: true, options: ["Great", "Not great", "No rental history"] },
      { name: "current_rent", label: "Current or most recent rent", kind: "text", required: true, placeholder: "e.g. $1,650, or never rented", half: true },
      { name: "history_issues", label: "Any evictions or broken leases?", kind: "multi", required: true, options: ["Broken lease", "Eviction", "None"] },
      { name: "owed", label: "How much is owed?", kind: "text", required: true, placeholder: "e.g. $0, $1,200", half: true, showIf: hasRecord },
      { name: "record_year", label: "What year?", kind: "text", required: true, placeholder: "e.g. 2022", half: true, showIf: hasRecord },
      {
        name: "background",
        label: "A background check is run on every adult applicant. Anything you'd like me to know first? (optional)",
        kind: "textarea",
      },
    ],
  },
  {
    title: "Last step",
    intro: "Almost done.",
    questions: [
      { name: "worked_with_realtor", label: "Have you worked with a REALTOR® before?", kind: "choice", required: true, options: ["Yes", "No"], half: true },
      { name: "referred_by", label: "Were you referred? Who by?", kind: "text", placeholder: "Leave blank if not", half: true },
      { name: "anything_else", label: "Anything else about why you're moving?", kind: "textarea" },
    ],
  },
];

const tcpa =
  "By checking this box, you agree that a representative of a Keller Williams® market center or Keller Williams Realty, LLC may contact you at the telephone number you provided, even if your number is on a federal, state, or internal Do Not Call list, and may send marketing calls and texts to you using an automated system for selection or dialing of numbers or pre-recorded or artificial voice messages that relate to real estate products or services. Your consent is not required to purchase products or services. You may unsubscribe at any time.";

export function RentalIntake() {
  const [step, setStep] = useState(0);
  const [a, setA] = useState<Answers>({});
  const [missing, setMissing] = useState<string[]>([]);
  const [terms, setTerms] = useState(false);
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [error, setError] = useState("");
  const started = useRef(0);
  const top = useRef<HTMLDivElement>(null);
  const honeypot = useRef<HTMLInputElement>(null);

  useEffect(() => {
    started.current = Date.now();
  }, []);

  const last = step === steps.length - 1;
  const visible = steps[step].questions.filter((q) => !q.showIf || q.showIf(a));
  const set = (name: string, value: string) => {
    setA((prev) => ({ ...prev, [name]: value }));
    setMissing((m) => m.filter((n) => n !== name));
  };
  const toggleMulti = (name: string, opt: string) => {
    const cur = (a[name] ?? "").split(", ").filter(Boolean);
    let next = cur.includes(opt) ? cur.filter((o) => o !== opt) : [...cur, opt];
    next = opt === "None" ? next.filter((o) => o === "None") : next.filter((o) => o !== "None");
    set(name, next.join(", "));
  };

  function check(): boolean {
    const bad = visible.filter((q) => q.required && !(a[q.name] ?? "").trim()).map((q) => q.name);
    if (a.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(a.email) && !bad.includes("email")) bad.push("email");
    setMissing(bad);
    return bad.length === 0;
  }
  const go = (to: number) => {
    setStep(to);
    setMissing([]);
    top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  async function submit() {
    if (!check()) return;
    if (!terms) {
      setError("Please agree to the Terms of Use and Privacy Policy.");
      return;
    }
    setStatus("sending");
    setError("");
    const shown = new Set(steps.flatMap((s) => s.questions.filter((q) => !q.showIf || q.showIf(a)).map((q) => q.name)));
    const data: Answers = { name: `${a.first_name ?? ""} ${a.last_name ?? ""}`.trim() };
    for (const s of steps) for (const q of s.questions) if (shown.has(q.name) && a[q.name]) data[q.label] = a[q.name];
    data.email = a.email ?? "";
    data.terms_agreed = "Yes";
    data.consent = consent ? "yes" : "no";
    data.company_website = honeypot.current?.value ?? "";
    try {
      const res = await fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ form: "rental intake", page: window.location.pathname, elapsedMs: Date.now() - started.current, data }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Something went wrong.");
      setStatus("done");
      trackLead("rental-intake");
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error ? err.message : "Something went wrong.");
    }
  }

  if (status === "done") {
    return (
      <div role="status" className="card-static mx-auto max-w-2xl p-10 text-center">
        <span className="mx-auto grid size-16 place-items-center rounded-full bg-accent text-navy-deep">
          <CheckIcon className="size-8" />
        </span>
        <p className="mt-5 font-display text-3xl font-semibold text-navy">Got it, {a.first_name || "thank you"}.</p>
        <p className="mt-3 text-muted">
          I&apos;ll review your answers and reach out with homes that fit. Questions? Call or text {site.phone}.
        </p>
      </div>
    );
  }

  const pct = Math.round(((step + 1) / steps.length) * 100);

  return (
    <div ref={top} className="mx-auto max-w-3xl scroll-mt-24">
      {/* Progress */}
      <div className="mb-6">
        <div className="flex items-baseline justify-between gap-4 text-sm">
          <span className="font-semibold text-navy">
            Step {step + 1} of {steps.length} · {steps[step].title}
          </span>
          <span className="text-muted tabular-nums">{pct}%</span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-black/10" aria-hidden="true">
          <div className="h-full rounded-full bg-accent transition-all duration-500" style={{ width: `${pct}%` }} />
        </div>
        <ol className="mt-3 hidden gap-2 sm:flex">
          {steps.map((s, i) => (
            <li key={s.title} className="min-w-0 flex-1">
              <button
                type="button"
                disabled={i > step}
                onClick={() => go(i)}
                className={`w-full truncate rounded-full px-2 py-1 text-xs font-medium ${i === step ? "bg-navy text-white" : i < step ? "bg-accent/30 text-navy hover:bg-accent/50" : "text-muted"}`}
              >
                {s.title}
              </button>
            </li>
          ))}
        </ol>
      </div>

      <div className="card-static p-6 sm:p-10">
        <h2 className="font-display text-3xl font-semibold text-navy">{steps[step].title}</h2>
        <p className="mt-2 text-muted">{steps[step].intro}</p>

        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2">
          {visible.map((q) => {
            const id = `ri-${q.name}`;
            const bad = missing.includes(q.name);
            const val = a[q.name] ?? "";
            return (
              <div key={q.name} className={q.half ? "sm:col-span-1" : "sm:col-span-2"}>
                <label htmlFor={q.kind === "choice" || q.kind === "multi" ? undefined : id} className="label" id={`${id}-l`}>
                  {q.label}
                  {q.required && <span aria-hidden="true" className="text-accent-dark"> *</span>}
                </label>
                {q.hint && <p className="mb-2 text-sm text-muted">{q.hint}</p>}
                {q.kind === "choice" || q.kind === "multi" ? (
                  <div role={q.kind === "choice" ? "radiogroup" : "group"} aria-labelledby={`${id}-l`} className="flex flex-wrap gap-2">
                    {q.options!.map((o) => {
                      const on = q.kind === "choice" ? val === o : val.split(", ").includes(o);
                      return (
                        <button
                          key={o}
                          type="button"
                          role={q.kind === "choice" ? "radio" : "checkbox"}
                          aria-checked={on}
                          onClick={() => (q.kind === "choice" ? set(q.name, o) : toggleMulti(q.name, o))}
                          className={`min-h-11 rounded-full border px-4 py-2 text-sm font-medium transition ${on ? "border-navy bg-navy text-white" : "border-slate-300 bg-white text-ink hover:border-navy"}`}
                        >
                          {o}
                        </button>
                      );
                    })}
                  </div>
                ) : q.kind === "textarea" ? (
                  <textarea id={id} rows={3} className="field" value={val} placeholder={q.placeholder} onChange={(e) => set(q.name, e.target.value)} />
                ) : (
                  <input
                    id={id}
                    type={q.kind}
                    inputMode={q.kind === "number" ? "numeric" : undefined}
                    min={q.kind === "number" ? 1 : undefined}
                    className="field"
                    value={val}
                    placeholder={q.placeholder}
                    autoComplete={q.autoComplete}
                    onChange={(e) => set(q.name, e.target.value)}
                  />
                )}
                {bad && <p className="mt-1.5 text-sm font-medium text-red-700">{q.name === "email" && val ? "Please enter a valid email." : "Please answer this one."}</p>}
              </div>
            );
          })}
        </div>

        {last && (
          <div className="mt-8 space-y-4 border-t border-black/10 pt-6 text-sm">
            <label className="flex items-start gap-3">
              <input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-[var(--brand-accent)]" />
              <span>
                I agree to the{" "}
                <Link href="/terms" className="underline" target="_blank">
                  Terms of Use
                </Link>{" "}
                and that my information will be handled under the{" "}
                <Link href="/privacy" className="underline" target="_blank">
                  Privacy Policy
                </Link>
                . <span className="text-accent-dark">*</span>
              </span>
            </label>
            <label className="flex items-start gap-3">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-[var(--brand-accent)]" />
              <span className="text-muted">{tcpa}</span>
            </label>
          </div>
        )}

        <input ref={honeypot} type="text" name="company_website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />

        {error && (
          <p role="alert" className="mt-6 text-sm font-medium text-red-700">
            {error}
          </p>
        )}

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
          {step > 0 ? (
            <button type="button" className="btn-outline" onClick={() => go(step - 1)}>
              Back
            </button>
          ) : (
            <span />
          )}
          {last ? (
            <button type="button" className="btn-primary" onClick={submit} disabled={status === "sending"}>
              {status === "sending" ? "Sending…" : "Send my answers"}
            </button>
          ) : (
            <button type="button" className="btn-primary" onClick={() => check() && go(step + 1)}>
              Next
            </button>
          )}
        </div>
      </div>

      <p className="mt-6 text-center text-xs text-muted">
        {site.agentName}, REALTOR® · {site.brokerage.name} · TX License #{site.licenseNumber}. Equal Housing Opportunity.
      </p>
    </div>
  );
}
