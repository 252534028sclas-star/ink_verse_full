import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { authService } from '../services/authService';
import { getApiErrorMessage } from '../services/apiClient';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { validateEmail, validatePassword, validateUsername } from '../utilities/validation';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';

export const SignupPage: React.FC = () => {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const { setAuthUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const uErr = validateUsername(username);
    if (uErr) return setError(uErr);
    const eErr = validateEmail(email);
    if (eErr) return setError(eErr);
    const pErr = validatePassword(password);
    if (pErr) return setError(pErr);
    if (password !== confirmPassword) return setError('Passwords do not match.');

    setLoading(true);
    try {
      const user = await authService.signup({
        username: username.trim(),
        email: email.trim().toLowerCase(),
        password,
      });
      setAuthUser(user);
      showToast('Account created! Choose your favorite genres.', 'success');
      navigate('/genres', { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not create account.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Create account</h1>
        <p className="text-sm text-ink-muted mt-1">Join InkVerse and start reading or writing</p>
      </div>

      {error && (
        <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-3.5 py-2.5 text-xs text-red-300">
          {error}
        </div>
      )}

      <Input
        label="Username"
        name="username"
        placeholder="Choose a display name"
        value={username}
        onChange={(e) => setUsername(e.target.value)}
      />

      <Input
        label="Email"
        name="email"
        type="email"
        placeholder="you@gmail.com"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />

      <Input
        label="Password"
        name="password"
        type={showPwd ? 'text' : 'password'}
        placeholder="Minimum 6 characters"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        rightSlot={
          <button
            type="button"
            onClick={() => setShowPwd((v) => !v)}
            className="p-1 text-ink-muted hover:text-ink-text"
            aria-label={showPwd ? 'Hide password' : 'Show password'}
          >
            {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        }
      />

      <Input
        label="Confirm Password"
        name="confirmPassword"
        type={showConfirm ? 'text' : 'password'}
        placeholder="Re-enter password"
        value={confirmPassword}
        onChange={(e) => setConfirmPassword(e.target.value)}
        rightSlot={
          <button
            type="button"
            onClick={() => setShowConfirm((v) => !v)}
            className="p-1 text-ink-muted hover:text-ink-text"
            aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
          >
            {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        }
      />

      <Button type="submit" className="w-full" loading={loading}>
        Sign Up
      </Button>

      <p className="text-center text-xs text-ink-muted">
        Already have an account?{' '}
        <Link to="/login" className="text-ink-accent font-medium hover:underline">
          Log in
        </Link>
      </p>
    </form>
  );
};
