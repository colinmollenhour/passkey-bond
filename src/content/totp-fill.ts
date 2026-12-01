/** Fill one unambiguous OTP field. Sites with split or custom widgets can use copy. */
export function fillTotpField(code: string): boolean {
  if (!/^\d{6,10}$/.test(code)) return false;
  const candidates = Array.from(document.querySelectorAll('input')).filter((input) => {
    if (!['text', 'number', 'tel', 'password'].includes(input.type)) return false;
    if (
      input.matches(
        ':disabled, [autocomplete~=current-password i], [autocomplete~=new-password i], [autocomplete~=username i]'
      ) ||
      input.readOnly ||
      input.closest('[inert], [aria-hidden="true"]')
    )
      return false;
    if (input.maxLength >= 0 && input.maxLength < code.length) return false;
    return input.getClientRects().length > 0 && getComputedStyle(input).visibility === 'visible';
  });
  const explicit = candidates.filter((input) =>
    input.autocomplete.split(/\s+/).includes('one-time-code')
  );
  const recognized = explicit.length
    ? explicit
    : candidates.filter((input) =>
        /(?:^|[^a-z])(?:totp|otp|2fa|mfa|one[\s_-]*time[\s_-]*(?:code|password)|(?:verification|authenticator|authentication)[\s_-]*code)(?:$|[^a-z])/i.test(
          [
            input.name,
            input.id,
            input.getAttribute('aria-label'),
            input.placeholder,
            ...Array.from(input.labels || [], (label) => label.textContent),
          ]
            .join(' ')
            // Split camelCase names (otpCode, OTPInput) so the word boundaries match.
            .replace(/([a-z\d])([A-Z])/g, '$1 $2')
            .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
        )
      );
  const field =
    recognized.find((input) => input === document.activeElement) ??
    (recognized.length === 1 ? recognized[0] : undefined);
  if (!field) return false;
  const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
  setValue.call(field, code);
  field.dispatchEvent(new Event('input', { bubbles: true }));
  field.dispatchEvent(new Event('change', { bubbles: true }));
  return true;
}
