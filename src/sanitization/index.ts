/**
 * Sanitizes input text by removing PII (Emails, Phone numbers, obfuscated emails/phones).
 */
export const sanitizePII = (text: string): string => {
    if (!text) return text;
    
    let sanitized = text;

    // 1. Email Redaction
    const emailRegex = /[\w.-]+@[\w.-]+\.\w+/gi;
    sanitized = sanitized.replace(emailRegex, '[EMAIL REDACTED]');

    // 2. Creative Obfuscated Email (e.g. john dot doe at email dot com)
    const obfuscatedEmailRegex = /\b\w+\s+(?:dot|dt)\s+\w+\s+(?:at|@)\s+\w+\s+(?:dot|dt)\s+\w+\b/gi;
    sanitized = sanitized.replace(obfuscatedEmailRegex, '[EMAIL REDACTED]');

    // 3. Phone Number Redaction (basic international and local formats)
    const phoneRegex = /(?:\+?\d{1,3}[\s-]?)?\(?\d{3}\)?[\s-]?\d{3}[\s-]?\d{4}\b/g;
    sanitized = sanitized.replace(phoneRegex, '[PHONE REDACTED]');
    
    // 4. Creative Obfuscated Phone (e.g. 555 space 1234)
    const obfuscatedPhoneRegex = /\b\d{3}\s+(?:space|dash)\s+\d{4}\b/gi;
    sanitized = sanitized.replace(obfuscatedPhoneRegex, '[PHONE REDACTED]');

    // 5. IP Addresses
    const ipRegex = /\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/g;
    sanitized = sanitized.replace(ipRegex, '[IP REDACTED]');

    // Maintain Allowlist
    const allowlist = ['Apple', 'Google', 'App', 'Store'];
    // For now, allowlist doesn't conflict directly with email/phone/IP, but if we add Name redaction 
    // it would check against the allowlist.

    return sanitized;
};
