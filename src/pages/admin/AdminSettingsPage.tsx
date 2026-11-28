import React, { useEffect, useState } from 'react';
import { AlertCircle, Check } from 'lucide-react';
import { AdminLayout } from '@/src/components/admin/AdminLayout';
import { ImageManager } from '@/src/components/admin/ImageManager';
import { changeAdminPassword } from '@/src/lib/api/auth';
import { ApiClientError } from '@/src/lib/api/client';
import {
  ApiShopSettings,
  fetchAdminShopSettings,
  updateAdminShopSettings,
} from '@/src/lib/api/settings';

const EMPTY_SETTINGS: ApiShopSettings = {
  shop_name: 'Maison Cake',
  tagline: 'Every Cake Tells a Sweet Story.',
  logo_url: '',
  brand_description: '',
  phone: '',
  whatsapp_number: '',
  email: '',
  address: '',
  district: 'Dhaka',
  business_hours: 'Daily · 10:00 AM – 9:00 PM',
  opening_time: '10:00',
  closing_time: '21:00',
  closed_days: 'None',
  payment_instructions: '',
  currency: 'BDT',
  default_language: 'en',
  delivery_settings: {
    standard_fee_bdt: 120,
    inside_delivery_charge_bdt: 120,
    outside_delivery_charge_bdt: 250,
    free_above_bdt: 3000,
    minimum_order_bdt: 0,
    delivery_areas: ['Banani', 'Gulshan', 'Dhanmondi', 'Uttara', 'Mirpur', 'Bashundhara'],
    accepting_orders: true,
  },
  payment_settings: {
    cash_on_delivery: true,
    bkash: true,
    nagad: true,
    bkash_number: '',
    nagad_number: '',
  },
  social_links: {
    instagram: '',
    facebook: '',
    tiktok: '',
  },
};

export function AdminSettingsPage() {
  const [settings, setSettings] = useState<ApiShopSettings>(EMPTY_SETTINGS);
  const [areasText, setAreasText] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [error, setError] = useState('');

  // Password Change state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwdSaving, setPwdSaving] = useState(false);
  const [pwdError, setPwdError] = useState('');
  const [pwdSuccess, setPwdSuccess] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const loaded = await fetchAdminShopSettings();
        if (active) {
          setSettings(loaded);
          setAreasText((loaded.delivery_settings.delivery_areas || []).join(', '));
          setError('');
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof ApiClientError
              ? err.message
              : 'Failed to load shop settings.'
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSavedNotice(false);

    const parsedAreas = areasText
      .split(',')
      .map((a) => a.trim())
      .filter(Boolean);

    try {
      const updated = await updateAdminShopSettings({
        shop_name: settings.shop_name,
        tagline: settings.tagline,
        logo_url: settings.logo_url,
        brand_description: settings.brand_description,
        phone: settings.phone,
        whatsapp_number: settings.whatsapp_number,
        email: settings.email,
        address: settings.address,
        district: settings.district,
        business_hours: settings.business_hours,
        opening_time: settings.opening_time,
        closing_time: settings.closing_time,
        closed_days: settings.closed_days,
        payment_instructions: settings.payment_instructions,
        delivery_settings: {
          ...settings.delivery_settings,
          standard_fee_bdt: settings.delivery_settings.inside_delivery_charge_bdt,
          delivery_areas: parsedAreas,
        },
        payment_settings: settings.payment_settings,
        social_links: settings.social_links,
        default_language: settings.default_language,
      });
      setSettings(updated);
      setAreasText((updated.delivery_settings.delivery_areas || []).join(', '));
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 3500);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to save shop settings.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdError('');
    setPwdSuccess('');

    if (!currentPassword) {
      setPwdError('Enter your current password.');
      return;
    }
    if (newPassword.length < 12) {
      setPwdError(
        'New password must be at least 12 characters with mixed case, number, and symbol.'
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwdError('New password confirmation does not match.');
      return;
    }

    setPwdSaving(true);
    try {
      await changeAdminPassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPwdSuccess('Password updated and previous sessions invalidated.');
    } catch (err) {
      setPwdError(
        err instanceof ApiClientError ? err.message : 'Unable to update password.'
      );
    } finally {
      setPwdSaving(false);
    }
  };

  return (
    <AdminLayout title="Shop Settings">
      <div className="max-w-3xl space-y-8">
        <p className="text-sm text-[#8A7770]">
          Configure shop branding, hours, delivery charges, payment instructions, social
          links, and administrator security. Infrastructure settings remain exclusively under
          platform owner control.
        </p>

        {error && (
          <div
            role="alert"
            className="p-4 rounded-xl bg-[#E8BFC2]/25 border border-[#C98F94] flex items-center gap-2.5 text-sm text-[#633D3D]"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form
          onSubmit={handleSaveSettings}
          className="bg-[#FFFFFF] border border-[#EDE3DC] rounded-2xl p-6 sm:p-8 space-y-7"
        >
          {/* Brand & Logo */}
          <div className="space-y-4">
            <h2 className="font-serif text-lg font-medium text-[#292321] pb-2 border-b border-[#EDE3DC]">
              Brand Identity &amp; Language
            </h2>

            <ImageManager
              mode="single"
              category="brand"
              label="Shop Logo"
              value={settings.logo_url}
              onChange={(url) => setSettings({ ...settings, logo_url: url })}
              helperText="Optional square or horizontal patisserie emblem stored in Cloudinary."
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-sm font-medium text-[#292321] mb-1.5">
                  Shop Name
                </label>
                <input
                  type="text"
                  disabled={loading || saving}
                  value={settings.shop_name}
                  onChange={(e) => setSettings({ ...settings, shop_name: e.target.value })}
                  className="w-full px-4 py-2.5 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg focus:outline-none focus:border-[#633D3D]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#292321] mb-1.5">
                  Default Language
                </label>
                <select
                  disabled={loading || saving}
                  value={settings.default_language}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      default_language: e.target.value as 'en' | 'bn',
                    })
                  }
                  className="w-full px-4 py-2.5 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg focus:outline-none focus:border-[#633D3D]"
                >
                  <option value="en">English</option>
                  <option value="bn">Bengali (বাংলা)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#292321] mb-1.5">
                Tagline
              </label>
              <input
                type="text"
                disabled={loading || saving}
                value={settings.tagline}
                onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
                className="w-full px-4 py-2.5 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg focus:outline-none focus:border-[#633D3D]"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#292321] mb-1.5">
                Brand Story / Description
              </label>
              <textarea
                rows={3}
                disabled={loading || saving}
                value={settings.brand_description}
                onChange={(e) =>
                  setSettings({ ...settings, brand_description: e.target.value })
                }
                className="w-full px-4 py-2.5 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg focus:outline-none focus:border-[#633D3D]"
              />
            </div>
          </div>

          {/* Contact & Business Hours */}
          <div className="space-y-4 pt-2">
            <h2 className="font-serif text-lg font-medium text-[#292321] pb-2 border-b border-[#EDE3DC]">
              Contact, Location &amp; Business Hours
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-sm font-medium text-[#292321] mb-1.5">
                  Phone Number
                </label>
                <input
                  type="text"
                  disabled={loading || saving}
                  value={settings.phone}
                  onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                  className="w-full px-4 py-2.5 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#292321] mb-1.5">
                  WhatsApp Number
                </label>
                <input
                  type="text"
                  disabled={loading || saving}
                  value={settings.whatsapp_number}
                  onChange={(e) =>
                    setSettings({ ...settings, whatsapp_number: e.target.value })
                  }
                  className="w-full px-4 py-2.5 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-sm font-medium text-[#292321] mb-1.5">
                  Shop Email
                </label>
                <input
                  type="email"
                  disabled={loading || saving}
                  value={settings.email}
                  onChange={(e) => setSettings({ ...settings, email: e.target.value })}
                  className="w-full px-4 py-2.5 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#292321] mb-1.5">
                  Display Hours Summary
                </label>
                <input
                  type="text"
                  disabled={loading || saving}
                  value={settings.business_hours}
                  onChange={(e) =>
                    setSettings({ ...settings, business_hours: e.target.value })
                  }
                  className="w-full px-4 py-2.5 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#292321] mb-1">
                  Opening Time
                </label>
                <input
                  type="text"
                  disabled={loading || saving}
                  value={settings.opening_time}
                  onChange={(e) =>
                    setSettings({ ...settings, opening_time: e.target.value })
                  }
                  className="w-full px-3.5 py-2 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#292321] mb-1">
                  Closing Time
                </label>
                <input
                  type="text"
                  disabled={loading || saving}
                  value={settings.closing_time}
                  onChange={(e) =>
                    setSettings({ ...settings, closing_time: e.target.value })
                  }
                  className="w-full px-3.5 py-2 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#292321] mb-1">
                  Closed Days
                </label>
                <input
                  type="text"
                  disabled={loading || saving}
                  value={settings.closed_days}
                  onChange={(e) =>
                    setSettings({ ...settings, closed_days: e.target.value })
                  }
                  className="w-full px-3.5 py-2 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-[#292321] mb-1.5">
                  Street Address
                </label>
                <input
                  type="text"
                  disabled={loading || saving}
                  value={settings.address}
                  onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                  className="w-full px-4 py-2.5 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#292321] mb-1.5">
                  District
                </label>
                <input
                  type="text"
                  disabled={loading || saving}
                  value={settings.district}
                  onChange={(e) => setSettings({ ...settings, district: e.target.value })}
                  className="w-full px-4 py-2.5 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg"
                />
              </div>
            </div>
          </div>

          {/* Delivery & Payments */}
          <div className="space-y-4 pt-2">
            <h2 className="font-serif text-lg font-medium text-[#292321] pb-2 border-b border-[#EDE3DC]">
              Delivery Rules &amp; Payment Settings
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#292321] mb-1">
                  Inside Dhaka (BDT)
                </label>
                <input
                  type="number"
                  min={0}
                  disabled={loading || saving}
                  value={settings.delivery_settings.inside_delivery_charge_bdt}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      delivery_settings: {
                        ...settings.delivery_settings,
                        inside_delivery_charge_bdt: Number(e.target.value),
                      },
                    })
                  }
                  className="w-full px-3 py-2 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#292321] mb-1">
                  Outside Dhaka (BDT)
                </label>
                <input
                  type="number"
                  min={0}
                  disabled={loading || saving}
                  value={settings.delivery_settings.outside_delivery_charge_bdt}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      delivery_settings: {
                        ...settings.delivery_settings,
                        outside_delivery_charge_bdt: Number(e.target.value),
                      },
                    })
                  }
                  className="w-full px-3 py-2 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#292321] mb-1">
                  Free Above (BDT)
                </label>
                <input
                  type="number"
                  min={0}
                  disabled={loading || saving}
                  value={settings.delivery_settings.free_above_bdt}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      delivery_settings: {
                        ...settings.delivery_settings,
                        free_above_bdt: Number(e.target.value),
                      },
                    })
                  }
                  className="w-full px-3 py-2 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#292321] mb-1">
                  Minimum Order (BDT)
                </label>
                <input
                  type="number"
                  min={0}
                  disabled={loading || saving}
                  value={settings.delivery_settings.minimum_order_bdt}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      delivery_settings: {
                        ...settings.delivery_settings,
                        minimum_order_bdt: Number(e.target.value),
                      },
                    })
                  }
                  className="w-full px-3 py-2 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#292321] mb-1.5">
                Delivery Areas (comma-separated)
              </label>
              <input
                type="text"
                disabled={loading || saving}
                value={areasText}
                onChange={(e) => setAreasText(e.target.value)}
                placeholder="Banani, Gulshan, Dhanmondi, Uttara, Mirpur, Bashundhara"
                className="w-full px-4 py-2.5 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg"
              />
            </div>

            <div className="flex flex-wrap gap-6 pt-1 text-sm text-[#292321]">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.delivery_settings.accepting_orders}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      delivery_settings: {
                        ...settings.delivery_settings,
                        accepting_orders: e.target.checked,
                      },
                    })
                  }
                  className="accent-[#633D3D]"
                />
                <span>Accepting Orders</span>
              </label>

              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.payment_settings.cash_on_delivery}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      payment_settings: {
                        ...settings.payment_settings,
                        cash_on_delivery: e.target.checked,
                      },
                    })
                  }
                  className="accent-[#633D3D]"
                />
                <span>Cash on Delivery</span>
              </label>

              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.payment_settings.bkash}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      payment_settings: {
                        ...settings.payment_settings,
                        bkash: e.target.checked,
                      },
                    })
                  }
                  className="accent-[#633D3D]"
                />
                <span>Manual bKash</span>
              </label>

              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.payment_settings.nagad}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      payment_settings: {
                        ...settings.payment_settings,
                        nagad: e.target.checked,
                      },
                    })
                  }
                  className="accent-[#633D3D]"
                />
                <span>Manual Nagad</span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#292321] mb-1">
                  Public bKash Merchant / Personal Number
                </label>
                <input
                  type="text"
                  disabled={loading || saving}
                  value={settings.payment_settings.bkash_number}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      payment_settings: {
                        ...settings.payment_settings,
                        bkash_number: e.target.value,
                      },
                    })
                  }
                  placeholder="01XXXXXXXXX"
                  className="w-full px-3.5 py-2 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#292321] mb-1">
                  Public Nagad Merchant / Personal Number
                </label>
                <input
                  type="text"
                  disabled={loading || saving}
                  value={settings.payment_settings.nagad_number}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      payment_settings: {
                        ...settings.payment_settings,
                        nagad_number: e.target.value,
                      },
                    })
                  }
                  placeholder="01XXXXXXXXX"
                  className="w-full px-3.5 py-2 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#292321] mb-1.5">
                Public Payment Instructions
              </label>
              <textarea
                rows={2}
                disabled={loading || saving}
                value={settings.payment_instructions}
                onChange={(e) =>
                  setSettings({ ...settings, payment_instructions: e.target.value })
                }
                className="w-full px-4 py-2 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg"
              />
            </div>
          </div>

          {/* Social Links */}
          <div className="space-y-4 pt-2">
            <h2 className="font-serif text-lg font-medium text-[#292321] pb-2 border-b border-[#EDE3DC]">
              Social Links
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#292321] mb-1">
                  Facebook URL
                </label>
                <input
                  type="text"
                  disabled={loading || saving}
                  value={settings.social_links.facebook}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      social_links: { ...settings.social_links, facebook: e.target.value },
                    })
                  }
                  placeholder="https://facebook.com/..."
                  className="w-full px-3.5 py-2 text-xs bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#292321] mb-1">
                  Instagram URL
                </label>
                <input
                  type="text"
                  disabled={loading || saving}
                  value={settings.social_links.instagram}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      social_links: { ...settings.social_links, instagram: e.target.value },
                    })
                  }
                  placeholder="https://instagram.com/..."
                  className="w-full px-3.5 py-2 text-xs bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#292321] mb-1">
                  TikTok URL
                </label>
                <input
                  type="text"
                  disabled={loading || saving}
                  value={settings.social_links.tiktok}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      social_links: { ...settings.social_links, tiktok: e.target.value },
                    })
                  }
                  placeholder="https://tiktok.com/@..."
                  className="w-full px-3.5 py-2 text-xs bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg"
                />
              </div>
            </div>
          </div>

          <div className="pt-4 flex flex-wrap items-center justify-between gap-4 border-t border-[#EDE3DC]">
            <button
              type="submit"
              disabled={loading || saving}
              className="px-6 py-3 bg-[#292321] text-[#FFF9F3] text-sm font-medium rounded-lg hover:bg-[#633D3D] transition-colors disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Shop Settings'}
            </button>

            {savedNotice && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#633D3D]">
                <Check className="w-4 h-4 text-[#C98F94]" />
                <span>Shop settings saved to D1.</span>
              </span>
            )}
          </div>
        </form>

        {/* Change Password Form */}
        <form
          onSubmit={handleChangePassword}
          className="bg-[#FFFFFF] border border-[#EDE3DC] rounded-2xl p-6 sm:p-8 space-y-5"
        >
          <h2 className="font-serif text-lg font-medium text-[#292321] pb-2 border-b border-[#EDE3DC]">
            Administrator Password
          </h2>
          <p className="text-xs text-[#8A7770]">
            Updating your password immediately revokes all other active sessions.
          </p>

          {pwdError && (
            <div className="p-3 rounded-lg bg-[#E8BFC2]/25 border border-[#C98F94] text-xs text-[#633D3D]">
              {pwdError}
            </div>
          )}
          {pwdSuccess && (
            <div className="p-3 rounded-lg bg-[#F7EFE8] border border-[#EDE3DC] text-xs text-[#633D3D]">
              {pwdSuccess}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#292321] mb-1">
                Current Password
              </label>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#292321] mb-1">
                New Password (12+ chars)
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#292321] mb-1">
                Confirm New Password
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FFF9F3] border border-[#EDE3DC] rounded-lg"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={pwdSaving}
            className="px-5 py-2.5 bg-[#633D3D] text-[#FFF9F3] text-sm font-medium rounded-lg hover:bg-[#292321] transition-colors disabled:opacity-60"
          >
            {pwdSaving ? 'Updating Password...' : 'Update Password'}
          </button>
        </form>
      </div>
    </AdminLayout>
  );
}
