import { useState } from "react";
import { useBackLayer } from "@/lib/back-stack.ts";

/** Страны в меню: сначала Залив и наши языки, потом остальные частые. [регион, код] */
const COUNTRIES: [string, string][] = [
  ["SA", "966"], ["TJ", "992"], ["UZ", "998"], ["AE", "971"], ["KW", "965"], ["QA", "974"], ["BH", "973"], ["OM", "968"],
  ["YE", "967"], ["JO", "962"], ["EG", "20"], ["SY", "963"], ["LB", "961"], ["IQ", "964"], ["SD", "249"], ["MA", "212"],
  ["KG", "996"], ["RU", "7"], ["KZ", "7"], ["TM", "993"], ["AF", "93"], ["PK", "92"], ["IN", "91"], ["BD", "880"],
  ["NP", "977"], ["LK", "94"], ["PH", "63"], ["ID", "62"], ["MY", "60"], ["HK", "852"], ["CN", "86"], ["TR", "90"],
  ["IR", "98"], ["AZ", "994"], ["GB", "44"], ["DE", "49"], ["US", "1"], ["ET", "251"], ["KE", "254"], ["NG", "234"],
];

const COPY: Record<string, [string, string, string]> = {
  ru: ["Код страны", "Свой код", "Номер"],
  en: ["Country code", "Other code", "Number"],
  ar: ["رمز الدولة", "رمز آخر", "الرقم"],
  uz: ["Mamlakat kodi", "Boshqa kod", "Raqam"],
  tj: ["Коди кишвар", "Коди дигар", "Рақам"],
};

const DEF_CODE: Record<string, string> = { tj: "992", uz: "998" };

function flag(region: string): string {
  return String.fromCodePoint(...[...region].map((c) => 0x1f1a5 + c.charCodeAt(0)));
}

function regionName(region: string, lang: string): string {
  try {
    return new Intl.DisplayNames([lang === "tj" ? "tg" : lang, "en"], { type: "region" }).of(region) ?? region;
  } catch {
    return region;
  }
}

/** «+992 93 123 4567» → ["992", "93 123 4567"]; без «+» код не угадываем. */
export function splitPhone(value: string, fallback: string): [string, string] {
  const v = value.trim();
  if (!v.startsWith("+")) return [fallback, v];
  const digits = v.slice(1).replace(/\D/g, "");
  const codes = [...new Set(COUNTRIES.map(([, c]) => c))].sort((a, b) => b.length - a.length);
  const code = codes.find((c) => digits.startsWith(c)) ?? digits.slice(0, 3);
  let i = 1;
  for (let seen = 0; i < v.length && seen < code.length; i++) if (/\d/.test(v[i])) seen++;
  return [code, v.slice(i).replace(/^[\s-]+/, "")];
}

/** Номер телефона: кнопка с кодом страны (меню со странами или свой код) и поле для номера. */
export function PhoneInput({ value, onChange, lang, autoFocus, label }: { value: string; onChange: (v: string) => void; lang: string; autoFocus?: boolean; label: string }) {
  const [title, own, numLabel] = COPY[lang] ?? COPY.en;
  const [code, setCode] = useState(() => splitPhone(value, DEF_CODE[lang] ?? "966")[0]);
  const num = splitPhone(value, code)[1];
  const [open, setOpen] = useState(false);
  const [custom, setCustom] = useState("");
  useBackLayer(open, () => setOpen(false));
  const region = COUNTRIES.find(([, c]) => c === code)?.[0];
  const emit = (c: string, n: string) => {
    // Номер вставили целиком с «+» - берём как есть.
    if (n.trim().startsWith("+")) {
      const [c2, n2] = splitPhone(n, c);
      setCode(c2);
      onChange(`+${c2} ${n2}`.trim());
      return;
    }
    onChange(n.trim() ? `+${c} ${n.replace(/^0+/, "")}` : "");
  };
  const pick = (c: string) => {
    setCode(c);
    setOpen(false);
    emit(c, num);
  };
  return (
    <div className="field phone-field">
      <div className="box">
        <button type="button" className="phone-cc" aria-label={title} aria-expanded={open} onClick={() => setOpen(!open)}>
          {region ? <span aria-hidden="true">{flag(region)}</span> : null}
          <bdi>+{code}</bdi>
          <span className="phone-cc-caret" aria-hidden="true">▾</span>
        </button>
        <input value={num} inputMode="tel" autoComplete="tel-national" dir="ltr" autoFocus={autoFocus} aria-label={`${label} - ${numLabel}`} placeholder="5X XXX XXXX" onChange={(e) => emit(code, e.target.value)} />
      </div>
      {open ? (
        <>
          <div className="phone-cc-dim" onClick={() => setOpen(false)} />
          <div className="phone-cc-menu" role="listbox" aria-label={title}>
            <form className="phone-cc-own" onSubmit={(e) => { e.preventDefault(); const c = custom.replace(/\D/g, ""); if (c) pick(c); }}>
              <span>+</span>
              <input value={custom} inputMode="numeric" maxLength={4} placeholder={own} aria-label={own} onChange={(e) => setCustom(e.target.value.replace(/\D/g, ""))} />
              <button type="submit" disabled={!custom}>✓</button>
            </form>
            {COUNTRIES.map(([r, c]) => (
              <button key={r} type="button" role="option" aria-selected={r === region} className={r === region ? "is-on" : ""} onClick={() => pick(c)}>
                <span aria-hidden="true">{flag(r)}</span>
                <span className="phone-cc-name">{regionName(r, lang)}</span>
                <bdi>+{c}</bdi>
              </button>
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}
