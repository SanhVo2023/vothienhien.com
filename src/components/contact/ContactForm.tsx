'use client';

import { useState } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import Button from '@/components/ui/Button';
import { ContactVerification } from '@/components/ContactVerification';

// Enquiries are checked with Cloudflare Turnstile, saved in the CMS and sent to
// the firm's mailbox by /api/contact (settings: Contact Settings in /admin).
export default function ContactForm({ intake }: { intake?: { enabled?: boolean; turnstileSiteKey?: string | null } }) {
  const t = useTranslations('contact');
  const locale = useLocale();
  const isVi = locale === 'vi';
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    matterType: '',
    message: '',
    languagePreference: locale, // default to the page language, not always vi
  });
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [verified, setVerified] = useState(false);
  const [verificationAttempt, setVerificationAttempt] = useState(0);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    // Clear error when user starts typing
    if (error) setError('');
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!verified || isSubmitting) return;
    const verification = new FormData(e.currentTarget);
    setError('');

    // Client-side validation
    if (!formData.name.trim() || !formData.email.trim() || !formData.message.trim()) {
      setError(isVi ? 'Vui lòng điền đầy đủ các trường bắt buộc.' : 'Please fill in all required fields.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      setError(isVi ? 'Vui lòng nhập địa chỉ email hợp lệ.' : 'Please enter a valid email address.');
      return;
    }

    if (!formData.matterType) {
      setError(isVi ? 'Vui lòng chọn loại vấn đề pháp lý.' : 'Please select a type of legal issue.');
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name.trim(),
          email: formData.email.trim(),
          phone: formData.phone.trim(),
          matterType: formData.matterType,
          message: formData.message.trim(),
          language: formData.languagePreference,
          requestId: verification.get('requestId'),
          token: verification.get('token'),
        }),
      });

      const data: unknown = await response.json().catch(() => null);
      if (!response.ok || !data || typeof data !== 'object' || !('success' in data) || data.success !== true) {
        throw new Error(response.status === 429 ? 'rate_limited' : response.status === 409 ? 'request_conflict' : 'unconfirmed');
      }

      setSubmitted(true);
      setFormData({
        name: '',
        email: '',
        phone: '',
        matterType: '',
        message: '',
        languagePreference: locale,
      });
    } catch (reason) {
      // Each attempt needs a fresh verification; the typed details are kept.
      setVerified(false);
      setVerificationAttempt((value) => value + 1);
      const code = reason instanceof Error ? reason.message : '';
      if (code === 'rate_limited') setError(isVi ? 'Vui lòng chờ một phút rồi xác minh và gửi lại.' : 'Please wait one minute, complete verification and try again.');
      else if (code === 'request_conflict') setError(isVi ? 'Yêu cầu trước đã được lưu với nội dung khác. Vui lòng liên hệ trực tiếp để cập nhật.' : 'Your earlier enquiry was saved with different details. Contact us directly to update it.');
      else setError(isVi ? 'Chưa gửi được yêu cầu. Nội dung của bạn vẫn được giữ lại; vui lòng thử lại hoặc liên hệ qua email.' : 'Your request could not be sent. Your details are still here; try again or contact us by email.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="bg-surface border border-accent/30 p-12 text-center">
        <div className="w-16 h-16 bg-accent/10 rounded-full flex items-center justify-center mx-auto mb-6">
          <svg className="w-8 h-8 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h3 className="text-xl font-heading font-semibold text-primary mb-2">
          {isVi ? 'Cảm ơn bạn đã liên hệ!' : 'Thank you for reaching out!'}
        </h3>
        <p className="text-text-secondary">{t('responseCommitment')}</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Error message */}
      {error && (
        <div className="bg-red-500/10 border border-red-500/30 p-4 text-red-400 text-sm">
          {error}
        </div>
      )}

      <div className="grid gap-6 sm:grid-cols-2">
      {/* Name */}
      <div>
        <label htmlFor="name" className="block text-sm font-medium text-text-primary mb-2">
          {t('name')} <span className="text-accent">*</span>
        </label>
        <input
          type="text"
          id="name"
          name="name"
          required
          value={formData.name}
          onChange={handleChange}
          disabled={isSubmitting}
          className="w-full px-4 py-3 bg-background border border-border-gold/30 text-text-primary focus:border-accent focus:outline-none transition-colors disabled:opacity-50"
          placeholder={t('name')}
        />
      </div>

      {/* Email */}
      <div>
        <label htmlFor="email" className="block text-sm font-medium text-text-primary mb-2">
          {t('email')} <span className="text-accent">*</span>
        </label>
        <input
          type="email"
          id="email"
          name="email"
          required
          value={formData.email}
          onChange={handleChange}
          disabled={isSubmitting}
          className="w-full px-4 py-3 bg-background border border-border-gold/30 text-text-primary focus:border-accent focus:outline-none transition-colors disabled:opacity-50"
          placeholder={t('email')}
        />
      </div>

      </div>

      <div className="grid gap-6 sm:grid-cols-2">
      {/* Phone */}
      <div>
        <label htmlFor="phone" className="block text-sm font-medium text-text-primary mb-2">
          {t('phone')}
        </label>
        <input
          type="tel"
          id="phone"
          name="phone"
          value={formData.phone}
          onChange={handleChange}
          disabled={isSubmitting}
          className="w-full px-4 py-3 bg-background border border-border-gold/30 text-text-primary focus:border-accent focus:outline-none transition-colors disabled:opacity-50"
          placeholder={t('phone')}
        />
      </div>

      {/* Matter Type */}
      <div>
        <label htmlFor="matterType" className="block text-sm font-medium text-text-primary mb-2">
          {t('matterType')} <span className="text-accent">*</span>
        </label>
        <div className="relative">
          <select
            id="matterType"
            name="matterType"
            required
            value={formData.matterType}
            onChange={handleChange}
            disabled={isSubmitting}
            className="w-full px-4 py-3 pr-11 bg-background border border-border-gold/30 text-text-primary focus:border-accent focus:outline-none transition-colors appearance-none disabled:opacity-50"
          >
            <option value="">{t('matterType')}</option>
            <option value="civil">{t('matterTypes.civil')}</option>
            <option value="land">{t('matterTypes.land')}</option>
            <option value="family">{t('matterTypes.family')}</option>
            <option value="corporate">{t('matterTypes.corporate')}</option>
            <option value="criminal">{t('matterTypes.criminal')}</option>
            <option value="labor">{t('matterTypes.labor')}</option>
            <option value="other">{t('matterTypes.other')}</option>
          </select>
          {/* Custom dropdown chevron (appearance-none removes the native one) */}
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-accent/70"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="1.8"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 9l6 6 6-6" />
          </svg>
        </div>
      </div>

      </div>

      {/* Message */}
      <div>
        <label htmlFor="message" className="block text-sm font-medium text-text-primary mb-2">
          {t('message')} <span className="text-accent">*</span>
        </label>
        <textarea
          id="message"
          name="message"
          required
          rows={5}
          value={formData.message}
          onChange={handleChange}
          disabled={isSubmitting}
          className="w-full px-4 py-3 bg-background border border-border-gold/30 text-text-primary focus:border-accent focus:outline-none transition-colors resize-none disabled:opacity-50"
          placeholder={t('message')}
        />
      </div>

      {/* Language Preference */}
      <div>
        <label htmlFor="languagePreference" className="block text-sm font-medium text-text-primary mb-2">
          {t('languagePreference')}
        </label>
        <div className="relative">
          <select
            id="languagePreference"
            name="languagePreference"
            value={formData.languagePreference}
            onChange={handleChange}
            disabled={isSubmitting}
            className="w-full px-4 py-3 pr-11 bg-background border border-border-gold/30 text-text-primary focus:border-accent focus:outline-none transition-colors appearance-none disabled:opacity-50"
          >
            <option value="vi">Tiếng Việt</option>
            <option value="en">English</option>
          </select>
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-accent/70"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="1.8"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 9l6 6 6-6" />
          </svg>
        </div>
      </div>

      {/* Verification (Cloudflare Turnstile) */}
      <div className="text-text-secondary">
        <ContactVerification
          enabled={intake?.enabled}
          siteKey={intake?.turnstileSiteKey}
          locale={isVi ? 'vi' : 'en'}
          resetKey={verificationAttempt}
          onVerified={setVerified}
        />
      </div>

      {/* Submit */}
      <Button type="submit" variant="primary" size="lg" className="w-full" disabled={isSubmitting || !verified}>
        {isSubmitting ? (
          <span className="flex items-center justify-center gap-2">
            <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
            {t('submitting') || 'Submitting...'}
          </span>
        ) : (
          t('submit')
        )}
      </Button>

      <p className="text-text-secondary text-sm text-center">
        {t('responseCommitment')}
      </p>
    </form>
  );
}
