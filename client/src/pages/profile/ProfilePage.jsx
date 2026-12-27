import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { EmptyState } from '../../components/common/EmptyState.jsx';

export function ProfilePage() {
  const { username } = useParams();
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [bio, setBio] = useState('');
  const [name, setName] = useState('');

  useDocumentTitle(profile ? `@${profile.username}` : 'Profile');

  useEffect(() => {
    setLoading(true);
    api
      .get(`/users/${username}`)
      .then(({ data }) => {
        setProfile(data.profile);
        setBio(data.profile.bio || '');
        setName(data.profile.name || '');
      })
      .catch(() => setProfile(null))
      .finally(() => setLoading(false));
  }, [username]);

  const isMe = user && profile && user.username === profile.username;

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.patch('/users/me', { name, bio });
      setProfile((p) => ({ ...p, name: data.user.name, bio: data.user.bio }));
      setEditing(false);
      await refreshUser();
      toast('Profile updated', 'success');
    } catch {
      toast('Could not update profile', 'error');
    }
  };

  if (loading) {
    return <div className="max-w-5xl mx-auto px-4 py-12 text-sm text-secondary">Loading profile...</div>;
  }

  if (!profile) {
    return <EmptyState title="Profile not found" />;
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="surface-card p-6 md:p-8 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <span className="font-mono-meta text-xs uppercase text-muted">@{profile.username}</span>
          <h1 className="font-editorial text-3xl font-semibold mt-1">{profile.name}</h1>
          {profile.bio && <p className="text-secondary mt-2 max-w-xl">{profile.bio}</p>}
          <p className="font-mono-meta text-xs text-muted mt-3">
            Member since {new Date(profile.createdAt).toLocaleDateString()}
          </p>
        </div>

        {isMe && (
          <button
            onClick={() => setEditing((v) => !v)}
            className="px-3 py-1.5 text-sm border border-hairline bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)] shrink-0"
          >
            {editing ? 'Cancel' : 'Edit Profile'}
          </button>
        )}
      </div>

      {editing && (
        <form onSubmit={handleSaveProfile} className="surface-card p-6 space-y-4 max-w-xl">
          <div>
            <label className="block text-xs font-mono-meta uppercase text-muted mb-1">Display Name</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 border border-hairline bg-[var(--bg-canvas)] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-mono-meta uppercase text-muted mb-1">Bio</label>
            <textarea
              rows={3}
              maxLength={300}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full px-3 py-2 border border-hairline bg-[var(--bg-canvas)] text-sm"
            />
          </div>
          <button type="submit" className="px-4 py-2 text-sm bg-[var(--text-primary)] text-[var(--bg-canvas)]">
            Save Changes
          </button>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="surface-card p-6">
          <h2 className="font-editorial text-xl font-semibold mb-4">
            Collections ({profile.collections?.length || 0})
          </h2>
          {profile.collections?.length ? (
            <ul className="space-y-3">
              {profile.collections.map((c) => (
                <li key={c._id} className="border-b border-hairline pb-2 last:border-0">
                  <Link to={`/collection/${c.slug}`} className="font-medium text-sm hover:text-[var(--accent)]">
                    {c.title}
                  </Link>
                  <div className="text-xs text-muted font-mono-meta">
                    {c.applications?.length || 0} apps
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">No public collections yet.</p>
          )}
        </section>

        <section className="surface-card p-6">
          <h2 className="font-editorial text-xl font-semibold mb-4">
            Saved Apps ({profile.bookmarks?.length || 0})
          </h2>
          {profile.bookmarks?.length ? (
            <ul className="space-y-2.5">
              {profile.bookmarks.map((a) => (
                <li key={a._id} className="flex items-center justify-between text-sm">
                  <Link to={`/app/${a.slug}`} className="hover:text-[var(--accent)] font-medium">
                    {a.name}
                  </Link>
                  <span className="font-mono-meta text-xs text-muted">{a.pricingModel}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">No public bookmarks.</p>
          )}
        </section>
      </div>
    </div>
  );
}
