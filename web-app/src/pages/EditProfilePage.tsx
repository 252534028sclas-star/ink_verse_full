import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Camera } from 'lucide-react';
import { profileService } from '../services/profileService';
import { getApiErrorMessage } from '../services/apiClient';
import { validateEmail, validateUsername } from '../utilities/validation';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';

export const EditProfilePage: React.FC = () => {
  const { user, setAuthUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [username, setUsername] = useState(user?.username || '');
  const [email, setEmail] = useState(user?.email || '');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user?.user_id) return;
    profileService
      .getProfile(user.user_id)
      .then((p) => {
        setUsername(p.username || '');
        setEmail(p.email || '');
      })
      .catch(() => {});
  }, [user?.user_id]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.user_id) return;
    const uErr = validateUsername(username);
    if (uErr) return showToast(uErr, 'error');
    const eErr = validateEmail(email);
    if (eErr) return showToast(eErr, 'error');

    setLoading(true);
    try {
      await profileService.updateProfile(user.user_id, username.trim(), email.trim());
      if (avatarFile) {
        await profileService.updateProfileImage(user.user_id, avatarFile);
      }
      setAuthUser({ ...user, username: username.trim(), email: email.trim() });
      showToast('Profile updated!', 'success');
      navigate('/profile');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to update profile'), 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <button
        type="button"
        onClick={() => navigate('/profile')}
        className="inline-flex items-center gap-2 text-sm text-ink-muted hover:text-ink-text"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Profile
      </button>

      <form onSubmit={handleSave} className="rounded-2xl bg-ink-surface border border-ink-border p-6 space-y-5">
        <h1 className="text-xl font-bold">Edit Profile</h1>

        <label className="flex items-center gap-3 rounded-xl bg-ink-elevated border border-ink-border px-4 py-3 text-sm text-ink-muted cursor-pointer hover:border-ink-accent">
          <Camera className="w-4 h-4 text-ink-accent" />
          <span className="truncate">{avatarFile ? avatarFile.name : 'Change profile picture (optional)'}</span>
          <input
            type="file"
            accept="image/jpeg,image/png"
            className="hidden"
            onChange={(e) => setAvatarFile(e.target.files?.[0] || null)}
          />
        </label>

        <Input label="Username" value={username} onChange={(e) => setUsername(e.target.value)} />
        <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />

        <div className="flex justify-end gap-3 pt-2">
          <Button type="button" variant="secondary" onClick={() => navigate('/profile')}>
            Cancel
          </Button>
          <Button type="submit" loading={loading}>
            Save Changes
          </Button>
        </div>
      </form>
    </div>
  );
};
