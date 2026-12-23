import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authService } from '../services/authService';
import { getApiErrorMessage } from '../services/apiClient';
import { useToast } from '../hooks/useToast';
import { validateEmail, validatePassword } from '../utilities/validation';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';

export const ForgotPasswordPage: React.FC = () => {
  const [step, setStep] = useState<'request' | 'confirm'>('request');
  const [email, setEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleRequestToken = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);
    const eErr = validateEmail(email);
    if (eErr) return setError(eErr);

    setLoading(true);
    try {
      const res = await authService.requestResetToken(email.trim().toLowerCase());
      setInfoMsg(res.message || 'If that email exists, a reset token has been issued.');
      if (res.reset_token) {
        setResetToken(res.reset_token);
      }
      setStep('confirm');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to initiate password reset.'));
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!resetToken.trim()) return setError('Reset token is required.');
    const pErr = validatePassword(newPassword);
    if (pErr) return setError(pErr);

    setLoading(true);
    try {
      const res = await authService.confirmPasswordReset({
        email: email.trim().toLowerCase(),
        reset_token: resetToken.trim(),
        new_password: newPassword,
      });
      showToast(res.message || 'Password updated successfully!', 'success');
      navigate('/login');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Invalid or expired reset token.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Reset password</h1>
        <p className="text-sm text-ink-muted mt-1">
          {step === 'request'
            ? 'Request a time-limited reset token for your account'
            : 'Enter your reset token and choose a new password'}
        </p>
      </div>

      {error && (
        <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-3.5 py-2.5 text-xs text-red-300">
          {error}
        </div>
      )}
      {infoMsg && (
        <div className="rounded-xl bg-ink-accent/10 border border-ink-accent/30 px-3.5 py-2.5 text-xs text-ink-accent">
          {infoMsg}
        </div>
      )}

      {step === 'request' ? (
        <form onSubmit={handleRequestToken} className="space-y-4">
          <Input
            label="Email Address"
            type="email"
            placeholder="you@gmail.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Button type="submit" className="w-full" loading={loading}>
            Send Reset Token
          </Button>
        </form>
      ) : (
        <form onSubmit={handleConfirmReset} className="space-y-4">
          <Input
            label="Reset Token"
            placeholder="Paste reset token"
            value={resetToken}
            onChange={(e) => setResetToken(e.target.value)}
          />
          <Input
            label="New Password"
            type="password"
            placeholder="Minimum 6 characters"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
          <div className="flex gap-2">
            <Button type="button" variant="secondary" className="flex-1" onClick={() => setStep('request')}>
              Back
            </Button>
            <Button type="submit" className="flex-1" loading={loading}>
              Update Password
            </Button>
          </div>
        </form>
      )}

      <p className="text-center text-xs text-ink-muted">
        Remembered it?{' '}
        <Link to="/login" className="text-ink-accent font-medium hover:underline">
          Back to login
        </Link>
      </p>
    </div>
  );
};
