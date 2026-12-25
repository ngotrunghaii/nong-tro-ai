// Never log provider-controlled messages, responses, addresses or message bodies.
const SMTP_ERROR_CODES = new Set([
  'ESOCKET', 'ECONNECTION', 'ETIMEDOUT', 'EAUTH', 'EENVELOPE',
  'ECONFIG', 'EMESSAGE', 'EDNS', 'ECONNREFUSED', 'ECONNRESET', 'ETLS',
]);

export function safeResetEmailError(error) {
  const details = { code: SMTP_ERROR_CODES.has(error?.code) ? error.code : 'UNKNOWN' };
  // SMTP replies are three-digit codes in classes 2 through 5. Do not coerce strings.
  if (Number.isInteger(error?.responseCode) && error.responseCode >= 200 && error.responseCode <= 599) {
    details.smtpStatus = error.responseCode;
  }
  return details;
}
