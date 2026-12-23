export function validateUsername(username: string): string | null {
  const t = username.trim();
  if (!t) return 'Username is required.';
  if (t.length < 2 || t.length > 100) return 'Username must be between 2 and 100 characters.';
  return null;
}

export function validateEmail(email: string): string | null {
  const t = email.trim().toLowerCase();
  if (!t) return 'Email is required.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t)) return 'Enter a valid email address.';
  return null;
}

export function validatePassword(password: string): string | null {
  if (!password) return 'Password is required.';
  if (password.length < 6) return 'Password must be at least 6 characters.';
  return null;
}
