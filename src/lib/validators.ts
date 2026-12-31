import { EMAIL_PATTERN, GITHUB_URL_PATTERN, LIMITS } from './constants';

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export function validateEmail(email: string): ValidationResult {
  const trimmed = email.trim();
  if (!trimmed) return { valid: false, error: 'Email address is required.' };
  if (trimmed.length < LIMITS.EMAIL_MIN || trimmed.length > LIMITS.EMAIL_MAX) {
    return { valid: false, error: `Email must be between ${LIMITS.EMAIL_MIN} and ${LIMITS.EMAIL_MAX} characters.` };
  }
  if (!EMAIL_PATTERN.test(trimmed)) {
    return { valid: false, error: 'Enter a valid email address.' };
  }
  return { valid: true };
}

export function validatePassword(password: string, requireStrength = true): ValidationResult {
  if (!password) return { valid: false, error: 'Password is required.' };
  if (requireStrength) {
    if (password.length < 8) {
      return { valid: false, error: 'Password must be at least 8 characters long.' };
    }
    if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      return { valid: false, error: 'Password must include both letters and numbers.' };
    }
  }
  return { valid: true };
}

export function validateFullName(name: string): ValidationResult {
  const trimmed = name.trim();
  if (!trimmed) return { valid: false, error: 'Full name is required.' };
  if (trimmed.length < 2) return { valid: false, error: 'Full name must be at least 2 characters.' };
  if (trimmed.length > LIMITS.NAME_MAX) {
    return { valid: false, error: `Full name must be ${LIMITS.NAME_MAX} characters or fewer.` };
  }
  return { valid: true };
}

export function validateRequiredText(value: string, label: string, maxLen: number): ValidationResult {
  const trimmed = value.trim();
  if (!trimmed) return { valid: false, error: `${label} is required.` };
  if (trimmed.length > maxLen) {
    return { valid: false, error: `${label} must be ${maxLen} characters or fewer.` };
  }
  return { valid: true };
}

export function validateOptionalText(value: string, label: string, maxLen: number): ValidationResult {
  if (value.length > maxLen) {
    return { valid: false, error: `${label} must be ${maxLen} characters or fewer.` };
  }
  return { valid: true };
}

export function validateGitHubUrlFormat(url: string): ValidationResult {
  const trimmed = url.trim().replace(/\/+$/, '').replace(/\.git$/, '');
  if (!trimmed) return { valid: false, error: 'GitHub repository URL is required.' };
  if (trimmed.startsWith('http://')) {
    return { valid: false, error: 'Use HTTPS (https://github.com/owner/repository).' };
  }
  if (/^(javascript|data|file|ftp):/i.test(trimmed)) {
    return { valid: false, error: 'Unsupported URL scheme. Only https://github.com URLs are allowed.' };
  }
  if (trimmed.length > LIMITS.GITHUB_URL_MAX || !GITHUB_URL_PATTERN.test(trimmed)) {
    return {
      valid: false,
      error: 'Enter a valid public GitHub URL in the format https://github.com/owner/repository.',
    };
  }
  return { valid: true };
}

export function sanitizeText(input: string, maxLen: number): string {
  return input.trim().slice(0, maxLen);
}

export function sanitizeSafeHref(url: string | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (trimmed.startsWith('https://github.com/') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  return null;
}

export function generateSafeId(prefix: string): string {
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '');
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${cleanPrefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 20)}`;
  }
  return `${cleanPrefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}
