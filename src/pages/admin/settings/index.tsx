import { useState, useEffect, type FormEvent, type ElementType, type ReactNode } from 'react';
import { Helmet } from '@dr.pogodin/react-helmet';
import { ProtectedRoute, useSession, signOut } from '@/lib/auth/auth-client.tsx';
import AdminLayout from '@/layouts/AdminLayout';
import { admin_settings } from 'virtual:content';
import { Settings, Building2, Palette, Clock, User, KeyRound, AlertTriangle, Loader2, CheckCircle, XCircle } from 'lucide-react';
import { useNavigate } from 'react-router';
import { TrackingSettingsTab, StatusesTab } from '@/components/admin/TrackingSettings';

// ── Helpers ───────────────────────────────────────────────────────────────────

type FeedbackState = { type: 'success' | 'error'; message: string } | null;

function useFeedback() {
  const [feedback, setFeedback] = useState<FeedbackState>(null);
  function show(type: 'success' | 'error', message: string) {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 4000);
  }
  return { feedback, show };
}

function FeedbackBanner({ feedback }: { feedback: FeedbackState }) {
  if (!feedback) return null;
  return (
    <div className={`flex items-center gap-2 px-4 py-3 rounded-lg text-sm font-medium mb-4 ${
      feedback.type === 'success'
        ? 'bg-accent/10 text-accent border border-accent/20'
        : 'bg-destructive/10 text-destructive border border-destructive/20'
    }`}>
      {feedback.type === 'success' ? <CheckCircle size={15} /> : <XCircle size={15} />}
      {feedback.message}
    </div>
  );
}

function SectionHeading({ icon: Icon, children }: { icon: ElementType; children: ReactNode }) {
  return (
    <div className="flex items-center gap-2 mb-4 pb-2 border-b border-border">
      <Icon size={16} className="text-secondary" />
      <h3 className="text-sm font-semibold text-foreground">{children}</h3>
    </div>
  );
}

const inputCls = 'w-full px-3 py-2 text-sm border border-input rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring';
const labelCls = 'block text-xs font-medium text-muted-foreground mb-1';

// ── Website Settings Tab ──────────────────────────────────────────────────────

function WebsiteSettingsTab() {
  const { feedback, show } = useFeedback();
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const [fields, setFields] = useState({
    company_name: '',
    company_tagline: '',
    support_email: '',
    support_phone: '',
    website_url: '',
    tracking_prefix: 'TVR',
    default_timezone: 'UTC',
    date_format: 'DD/MM/YYYY',
    time_format: '24h',
    currency: 'USD',
    footer_text: '',
  });

  useEffect(() => {
    fetch('/api/admin/settings')
      .then((r) => r.json())
      .then((data: { settings: Record<string, string> }) => {
        setFields((prev) => ({ ...prev, ...data.settings }));
        setLoaded(true);
      })
      .catch(() => setLoaded(true));
  }, []);

  function set(key: string, value: string) {
    setFields((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ settings: fields }),
      });
      if (res.ok) {
        show('success', admin_settings.website.savedMessage);
      } else {
        show('error', admin_settings.website.errorMessage);
      }
    } catch {
      show('error', admin_settings.website.errorMessage);
    } finally {
      setSaving(false);
    }
  }

  if (!loaded) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 size={24} className="animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-8">
      <FeedbackBanner feedback={feedback} />

      {/* Company info */}
      <div>
        <SectionHeading icon={Building2}>{admin_settings.website.sectionCompany}</SectionHeading>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>{admin_settings.website.fields.companyName}</label>
            <input type="text" value={fields.company_name} onChange={(e) => set('company_name', e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>{admin_settings.website.fields.companyTagline}</label>
            <input type="text" value={fields.company_tagline} onChange={(e) => set('company_tagline', e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>{admin_settings.website.fields.supportEmail}</label>
            <input type="email" value={fields.support_email} onChange={(e) => set('support_email', e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>{admin_settings.website.fields.supportPhone}</label>
            <input type="tel" value={fields.support_phone} onChange={(e) => set('support_phone', e.target.value)} className={inputCls} />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>{admin_settings.website.fields.websiteUrl}</label>
            <input type="url" value={fields.website_url} onChange={(e) => set('website_url', e.target.value)} className={inputCls} />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>{admin_settings.website.fields.footerText}</label>
            <input type="text" value={fields.footer_text} onChange={(e) => set('footer_text', e.target.value)} className={inputCls} />
          </div>
        </div>
      </div>

      {/* Branding & tracking */}
      <div>
        <SectionHeading icon={Palette}>{admin_settings.website.sectionBranding}</SectionHeading>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>{admin_settings.website.fields.trackingPrefix}</label>
            <input
              type="text"
              value={fields.tracking_prefix}
              onChange={(e) => set('tracking_prefix', e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))}
              maxLength={6}
              className={inputCls}
            />
            <p className="text-xs text-muted-foreground mt-1">{admin_settings.website.fields.trackingPrefixHint}</p>
          </div>
          <div>
            <label className={labelCls}>{admin_settings.website.fields.currency}</label>
            <select value={fields.currency} onChange={(e) => set('currency', e.target.value)} className={inputCls}>
              <option value="USD">USD — US Dollar</option>
              <option value="EUR">EUR — Euro</option>
              <option value="GBP">GBP — British Pound</option>
              <option value="NGN">NGN — Nigerian Naira</option>
              <option value="GHS">GHS — Ghanaian Cedi</option>
              <option value="KES">KES — Kenyan Shilling</option>
              <option value="ZAR">ZAR — South African Rand</option>
              <option value="AED">AED — UAE Dirham</option>
              <option value="CAD">CAD — Canadian Dollar</option>
              <option value="AUD">AUD — Australian Dollar</option>
            </select>
          </div>
        </div>
      </div>

      {/* Date & time */}
      <div>
        <SectionHeading icon={Clock}>{admin_settings.website.sectionDateTime}</SectionHeading>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className={labelCls}>{admin_settings.website.fields.timezone}</label>
            <select value={fields.default_timezone} onChange={(e) => set('default_timezone', e.target.value)} className={inputCls}>
              <option value="UTC">UTC</option>
              <option value="Africa/Lagos">Africa/Lagos (WAT)</option>
              <option value="Africa/Nairobi">Africa/Nairobi (EAT)</option>
              <option value="Africa/Johannesburg">Africa/Johannesburg (SAST)</option>
              <option value="Africa/Accra">Africa/Accra (GMT)</option>
              <option value="Europe/London">Europe/London (GMT/BST)</option>
              <option value="Europe/Paris">Europe/Paris (CET)</option>
              <option value="America/New_York">America/New_York (ET)</option>
              <option value="America/Chicago">America/Chicago (CT)</option>
              <option value="America/Los_Angeles">America/Los_Angeles (PT)</option>
              <option value="Asia/Dubai">Asia/Dubai (GST)</option>
              <option value="Asia/Singapore">Asia/Singapore (SGT)</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>{admin_settings.website.fields.dateFormat}</label>
            <select value={fields.date_format} onChange={(e) => set('date_format', e.target.value)} className={inputCls}>
              <option value="DD/MM/YYYY">DD/MM/YYYY</option>
              <option value="MM/DD/YYYY">MM/DD/YYYY</option>
              <option value="YYYY-MM-DD">YYYY-MM-DD (ISO)</option>
              <option value="D MMM YYYY">D MMM YYYY</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>{admin_settings.website.fields.timeFormat}</label>
            <select value={fields.time_format} onChange={(e) => set('time_format', e.target.value)} className={inputCls}>
              <option value="24h">24-hour (14:30)</option>
              <option value="12h">12-hour (2:30 PM)</option>
            </select>
          </div>
        </div>
      </div>

      <div className="flex justify-end pt-2">
        <button
          type="submit"
          disabled={saving}
          className="flex items-center gap-2 px-6 py-2.5 bg-primary text-primary-foreground text-sm font-semibold rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50"
        >
          {saving && <Loader2 size={14} className="animate-spin" />}
          {admin_settings.website.saveButton}
        </button>
      </div>
    </form>
  );
}

// ── Account & Security Tab ────────────────────────────────────────────────────

export function AccountSecurityTab() {
  const { user: sessionUser } = useSession();
  const navigate = useNavigate();
  const { feedback: profileFeedback, show: showProfile } = useFeedback();
  const { feedback: passwordFeedback, show: showPassword } = useFeedback();

  const [name, setName] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [savingPw, setSavingPw] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    if (sessionUser?.name) setName(sessionUser.name);
  }, [sessionUser]);

  async function handleProfileSave(e: FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    try {
      // BetterAuth update-user endpoint
      const res = await fetch('/api/auth/update-user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      });
      if (res.ok) {
        showProfile('success', admin_settings.account.profileSaved);
      } else {
        showProfile('error', 'Failed to update profile.');
      }
    } catch {
      showProfile('error', 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  }

  async function handlePasswordChange(e: FormEvent) {
    e.preventDefault();
    if (newPw !== confirmPw) { showPassword('error', admin_settings.account.passwordMismatch); return; }
    if (newPw.length < 8) { showPassword('error', admin_settings.account.passwordTooShort); return; }
    setSavingPw(true);
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword: currentPw, newPassword: newPw }),
      });
      if (res.ok) {
        showPassword('success', admin_settings.account.passwordSaved);
        setCurrentPw(''); setNewPw(''); setConfirmPw('');
      } else {
        const err = await res.json() as { message?: string };
        showPassword('error', err.message ?? 'Failed to change password.');
      }
    } catch {
      showPassword('error', 'Failed to change password.');
    } finally {
      setSavingPw(false);
    }
  }

  async function handleSignOutAll() {
    if (!window.confirm(admin_settings.account.signOutAllConfirm)) return;
    setSigningOut(true);
    try {
      await signOut();
      navigate('/admin/login');
    } catch {
      setSigningOut(false);
    }
  }

  return (
    <div className="flex flex-col gap-8">
      {/* Profile */}
      <div>
        <SectionHeading icon={User}>{admin_settings.account.sectionProfile}</SectionHeading>
        <FeedbackBanner feedback={profileFeedback} />
        <form onSubmit={handleProfileSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-lg">
          <div>
            <label className={labelCls}>{admin_settings.account.fields.name}</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>{admin_settings.account.fields.email}</label>
            <input type="email" value={sessionUser?.email ?? ''} disabled className={`${inputCls} opacity-50 cursor-not-allowed`} />
          </div>
          <div className="sm:col-span-2 flex justify-end">
            <button type="submit" disabled={savingProfile} className="flex items-center gap-2 px-5 py-2 bg-secondary text-secondary-foreground text-sm font-semibold rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50">
              {savingProfile && <Loader2 size={13} className="animate-spin" />}
              {admin_settings.account.updateProfileButton}
            </button>
          </div>
        </form>
      </div>

      {/* Password */}
      <div>
        <SectionHeading icon={KeyRound}>{admin_settings.account.sectionPassword}</SectionHeading>
        <FeedbackBanner feedback={passwordFeedback} />
        <form onSubmit={handlePasswordChange} className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-lg">
          <div className="sm:col-span-2">
            <label className={labelCls}>{admin_settings.account.fields.currentPassword}</label>
            <input type="password" value={currentPw} onChange={(e) => setCurrentPw(e.target.value)} required className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>{admin_settings.account.fields.newPassword}</label>
            <input type="password" value={newPw} onChange={(e) => setNewPw(e.target.value)} required minLength={10} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>{admin_settings.account.fields.confirmPassword}</label>
            <input type="password" value={confirmPw} onChange={(e) => setConfirmPw(e.target.value)} required minLength={10} className={inputCls} />
          </div>
          <div className="sm:col-span-2 flex justify-end">
            <button type="submit" disabled={savingPw} className="flex items-center gap-2 px-5 py-2 bg-secondary text-secondary-foreground text-sm font-semibold rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50">
              {savingPw && <Loader2 size={13} className="animate-spin" />}
              {admin_settings.account.changePasswordButton}
            </button>
          </div>
        </form>
      </div>

      {/* Danger zone */}
      <div>
        <SectionHeading icon={AlertTriangle}>{admin_settings.account.sectionDanger}</SectionHeading>
        <div className="border border-destructive/30 rounded-xl p-5 bg-destructive/5 max-w-lg">
          <p className="text-sm text-foreground font-medium mb-1">{admin_settings.account.signOutAllButton}</p>
          <p className="text-xs text-muted-foreground mb-4">{admin_settings.account.signOutAllConfirm}</p>
          <button
            onClick={handleSignOutAll}
            disabled={signingOut}
            className="flex items-center gap-2 px-4 py-2 bg-destructive text-destructive-foreground text-sm font-semibold rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {signingOut && <Loader2 size={13} className="animate-spin" />}
            {admin_settings.account.signOutAllButton}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

function SettingsContent() {
  const [activeTab, setActiveTab] = useState<'website' | 'tracking' | 'statuses' | 'account'>('website');

  const tabs: { id: 'website' | 'tracking' | 'statuses' | 'account'; label: string }[] = [
    { id: 'website', label: admin_settings.tabs.website },
    { id: 'tracking', label: 'Tracking & Branding' },
    { id: 'statuses', label: 'Statuses' },
    { id: 'account', label: admin_settings.tabs.account },
  ];

  return (
    <>
      <Helmet>
        <title>Settings — TRANSVORA Admin</title>
        <meta name="description" content="Website and account settings." />
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <h1 className="sr-only">Settings — TRANSVORA Admin</h1>

      <div className="flex items-center gap-2 mb-6">
        <Settings size={20} className="text-foreground" />
        <h2 className="text-xl font-bold text-foreground">{admin_settings.pageTitle}</h2>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-muted p-1 rounded-xl w-fit mb-6">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-5 py-2 text-sm font-medium rounded-lg transition-colors ${
              activeTab === tab.id
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="bg-card border border-border rounded-xl p-6">
        {activeTab === 'website' ? <WebsiteSettingsTab /> : activeTab === 'tracking' ? <TrackingSettingsTab /> : activeTab === 'statuses' ? <StatusesTab /> : <AccountSecurityTab />}
      </div>
    </>
  );
}

export default function AdminSettingsPage() {
  return (
    <ProtectedRoute>
      <AdminLayout
        title="Settings"
        breadcrumb={[{ label: 'Settings' }]}
      >
        <SettingsContent />
      </AdminLayout>
    </ProtectedRoute>
  );
}
