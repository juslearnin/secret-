"use client";

import { useId, useState } from "react";
import { Check, Circle, Eye, EyeOff, X } from "lucide-react";
import { PASSWORD_RULES } from "@/lib/password";

type PasswordFieldProps = {
  label: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
  /** Show the live requirements checklist (sign-up, reset, change password). */
  showRules?: boolean;
  /** Mark unmet rules as failed (after the user has tried to submit). */
  attempted?: boolean;
  error?: string;
  disabled?: boolean;
};

export function PasswordField({ label, name, value, onChange, autoComplete, showRules, attempted, error, disabled }: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);
  const rulesId = useId();
  return (
    <div className="field-label">
      <label htmlFor={`${rulesId}-input`}>{label}</label>
      <div className="relative">
        <input
          id={`${rulesId}-input`}
          required
          name={name}
          type={visible ? "text" : "password"}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          aria-describedby={showRules ? rulesId : undefined}
          aria-invalid={Boolean(error)}
          className="field-input pr-12"
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          className="absolute right-2 top-1/2 mt-1 -translate-y-1/2 rounded-full p-2 text-[#6b7a6f] hover:bg-[#e9eddf] hover:text-[#245543]"
        >
          {visible ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      </div>
      {showRules && (
        <ul id={rulesId} className="mt-3 grid gap-1.5 rounded-xl bg-[#f4f0e3] px-3.5 py-3 text-[13px] font-normal sm:grid-cols-2" aria-label="Password requirements">
          {PASSWORD_RULES.map((rule) => {
            const met = rule.test(value);
            const failed = !met && attempted;
            return (
              <li key={rule.id} className={`flex items-start gap-2 ${met ? "text-[#245543]" : failed ? "font-medium text-[#a34343]" : "text-[#6b7a6f]"}`}>
                <span className="mt-[3px] shrink-0">{met ? <Check size={13} /> : failed ? <X size={13} /> : <Circle size={9} className="m-[2px]" />}</span>
                <span>{rule.label}<span className="sr-only">{met ? " (met)" : " (not met)"}</span></span>
              </li>
            );
          })}
        </ul>
      )}
      {error && <span role="alert" className="mt-2 block text-sm font-normal text-[#a34343]">{error}</span>}
    </div>
  );
}
