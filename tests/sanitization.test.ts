import { sanitizePII } from '../src/sanitization';

describe('PII Sanitization', () => {
    it('should scrub standard email addresses', () => {
        const input = "Contact me at john.doe@example.com for more info.";
        const result = sanitizePII(input);
        expect(result).toBe("Contact me at [EMAIL REDACTED] for more info.");
    });

    it('should scrub creatively obfuscated email addresses', () => {
        const input = "You can reach john dot doe at gmail dot com anytime.";
        const result = sanitizePII(input);
        expect(result).toBe("You can reach [EMAIL REDACTED] anytime.");
    });

    it('should scrub standard phone numbers', () => {
        const input = "Call us at +1-555-019-2838 or (555) 123-4567.";
        const result = sanitizePII(input);
        expect(result).toBe("Call us at [PHONE REDACTED] or [PHONE REDACTED].");
    });

    it('should scrub creatively obfuscated phone numbers', () => {
        const input = "My number is 555 space 1234.";
        const result = sanitizePII(input);
        expect(result).toBe("My number is [PHONE REDACTED].");
    });

    it('should scrub IP addresses', () => {
        const input = "Device IP was 192.168.1.100.";
        const result = sanitizePII(input);
        expect(result).toBe("Device IP was [IP REDACTED].");
    });

    it('should leave normal review text intact', () => {
        const input = "I love this app, it is the best Apple app ever!";
        const result = sanitizePII(input);
        expect(result).toBe("I love this app, it is the best Apple app ever!");
    });
});
