// Mirrors the default Amazon Cognito user pool password policy. Keeping every rule here lets the UI
// report all unmet requirements at once instead of surfacing them one failed request at a time.
export type PasswordRule = { id: string; label: string; test: (password: string) => boolean };

export const PASSWORD_RULES: PasswordRule[] = [
  { id: "length", label: "At least 8 characters", test: (p) => p.length >= 8 },
  { id: "lower", label: "One lowercase letter", test: (p) => /[a-z]/.test(p) },
  { id: "upper", label: "One uppercase letter", test: (p) => /[A-Z]/.test(p) },
  { id: "number", label: "One number", test: (p) => /\d/.test(p) },
  { id: "symbol", label: "One special character (e.g. ! @ # $ %)", test: (p) => /[^A-Za-z0-9\s]/.test(p) },
  { id: "spaces", label: "No spaces at the start or end", test: (p) => p === p.trim() },
];

export function unmetPasswordRules(password: string): PasswordRule[] {
  return PASSWORD_RULES.filter((rule) => !rule.test(password));
}

export function passwordSummary(password: string): string {
  const missing = unmetPasswordRules(password);
  if (!missing.length) return "";
  return `Your password still needs: ${missing.map((rule) => rule.label.charAt(0).toLowerCase() + rule.label.slice(1)).join("; ")}.`;
}
