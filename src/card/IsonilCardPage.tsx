import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Bookmark,
  Briefcase,
  Calculator,
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  FileText,
  Globe,
  LayoutDashboard,
  Mail,
  MapPin,
  MessageCircle,
  Nfc,
  Phone,
  Share2,
  UserPlus,
  X,
} from 'lucide-react';
import {
  DEFAULT_LANGUAGE,
  ISONIL_CONTACT,
  STORAGE_FAVORITE_KEY,
  STORAGE_LANG_KEY,
  type CardLanguage,
} from './constants';
import { CARD_TRANSLATIONS } from './translations';
import { downloadIsonilVCard } from './vcard';
import { QrCodePanel } from './QrCodePanel';
import { HomeScreenPromptBox } from './HomeScreenPromptBox';
import { FacebookIcon, InstagramIcon, LinkedInIcon } from './SocialIcons';

const FavoritesModal = lazy(() =>
  import('./FavoritesModal').then((mod) => ({ default: mod.FavoritesModal }))
);
const NfcSettingsModal = lazy(() =>
  import('./NfcSettingsModal').then((mod) => ({ default: mod.NfcSettingsModal }))
);
const NfcTapHelpModal = lazy(() =>
  import('./NfcTapHelpModal').then((mod) => ({ default: mod.NfcTapHelpModal }))
);
const QuickInquiryModal = lazy(() =>
  import('./QuickInquiryModal').then((mod) => ({ default: mod.QuickInquiryModal }))
);

const LANGUAGE_ORDER: CardLanguage[] = ['fr', 'en', 'ar'];

function getInitialLanguage(): CardLanguage {
  try {
    const queryLang = new URLSearchParams(window.location.search).get('lang')?.toLowerCase();
    if (queryLang === 'fr' || queryLang === 'en' || queryLang === 'ar') {
      return queryLang;
    }
  } catch {
    // Ignore malformed query string
  }

  try {
    const stored = window.localStorage.getItem(STORAGE_LANG_KEY);
    if (stored === 'fr' || stored === 'en' || stored === 'ar') {
      return stored;
    }
  } catch {
    // Proceed to browser language detection
  }

  try {
    const candidates =
      navigator.languages && navigator.languages.length > 0
        ? navigator.languages
        : [navigator.language];
    for (const locale of candidates) {
      const base = locale?.toLowerCase().split('-')[0];
      if (base === 'ar' || base === 'en' || base === 'fr') {
        return base;
      }
    }
  } catch {
    // Fallback safely to French
  }

  return DEFAULT_LANGUAGE;
}

function triggerSubtleHaptic(): void {
  try {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(10);
    }
  } catch {
    // Silently ignore unsupported or blocked vibration APIs
  }
}

function getSavedFavorite(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_FAVORITE_KEY) === 'true';
  } catch {
    return false;
  }
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Proceed to fallback textarea copy
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.className = 'fixed -top-[9999px] left-0 opacity-0';
    document.body.appendChild(textarea);
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    const copied = document.execCommand('copy');
    document.body.removeChild(textarea);
    return copied;
  } catch {
    return false;
  }
}

interface SectionHeadingProps {
  id: string;
  label: string;
  isRtl: boolean;
}

function SectionHeading({ id, label, isRtl }: SectionHeadingProps) {
  return (
    <div className="flex items-center gap-3 mb-3">
      <span aria-hidden="true" className="isonil-gold-rule-start h-px flex-1" />
      <h2
        id={id}
        className={`text-[#DFC57B] font-semibold shrink-0 text-center ${
          isRtl ? 'text-xs sm:text-[13px] tracking-normal' : 'text-[10.5px] sm:text-[11px] uppercase tracking-[0.16em]'
        }`}
      >
        {label}
      </h2>
      <span aria-hidden="true" className="isonil-gold-rule-end h-px flex-1" />
    </div>
  );
}

export function IsonilCardPage() {
  const [lang, setLang] = useState<CardLanguage>(getInitialLanguage);
  const [initialIntroDir] = useState<'ltr' | 'rtl'>(() => CARD_TRANSLATIONS[lang].dir);
  const [introSettled, setIntroSettled] = useState(false);
  const [isFavorite, setIsFavorite] = useState<boolean>(getSavedFavorite);
  const [favoritesModalOpen, setFavoritesModalOpen] = useState(false);
  const [inquiryModalOpen, setInquiryModalOpen] = useState(false);
  const [nfcTapHelpOpen, setNfcTapHelpOpen] = useState(false);
  const [mobileDetailsOpen, setMobileDetailsOpen] = useState(false);
  const [nfcModalOpen, setNfcModalOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    return window.location.hash === '#nfc-settings' || params.get('admin') === 'nfc';
  });
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<
    'url' | 'phone' | 'email' | 'address' | 'all' | 'inquiry' | null
  >(null);
  const [contactSavedFeedback, setContactSavedFeedback] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);
  const [langAnimPhase, setLangAnimPhase] = useState<'idle' | 'a' | 'b'>('idle');

  const toastTimerRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const vcardTimerRef = useRef<number | null>(null);

  const t = CARD_TRANSLATIONS[lang];
  const isRtl = t.dir === 'rtl';
  const langAnimClass =
    langAnimPhase === 'idle' ? '' : langAnimPhase === 'a' ? 'isonil-lang-a' : 'isonil-lang-b';

  const whatsappDirectHref = `${ISONIL_CONTACT.whatsappHref}?text=${encodeURIComponent(
    t.prefill.whatsappMessage
  )}`;
  const emailDirectHref = `${ISONIL_CONTACT.emailHref}?subject=${encodeURIComponent(
    t.prefill.emailSubject
  )}`;

  const handleSelectLanguage = (nextLang: CardLanguage) => {
    if (nextLang === lang) return;
    triggerSubtleHaptic();
    setIntroSettled(true);
    setLang(nextLang);
    setLangAnimPhase((prev) => (prev === 'a' ? 'b' : 'a'));
    try {
      window.localStorage.setItem(STORAGE_LANG_KEY, nextLang);
    } catch {
      // Ignore restricted storage errors gracefully
    }
  };

  useEffect(() => {
    const previousTitle = document.title;
    const previousLang = document.documentElement.lang;
    const previousDir = document.documentElement.dir;
    const descriptionMeta = document.querySelector('meta[name="description"]');
    const ogTitleMeta = document.querySelector('meta[property="og:title"]');
    const ogDescMeta = document.querySelector('meta[property="og:description"]');
    const twitterTitleMeta = document.querySelector('meta[name="twitter:title"]');
    const twitterDescMeta = document.querySelector('meta[name="twitter:description"]');

    const previousDescription = descriptionMeta?.getAttribute('content') ?? null;
    const previousOgTitle = ogTitleMeta?.getAttribute('content') ?? null;
    const previousOgDesc = ogDescMeta?.getAttribute('content') ?? null;
    const previousTwitterTitle = twitterTitleMeta?.getAttribute('content') ?? null;
    const previousTwitterDesc = twitterDescMeta?.getAttribute('content') ?? null;

    document.title = t.metaTitle;
    document.documentElement.lang = lang;
    document.documentElement.dir = t.dir;
    descriptionMeta?.setAttribute('content', t.metaDescription);
    ogTitleMeta?.setAttribute('content', t.metaTitle);
    ogDescMeta?.setAttribute('content', t.metaDescription);
    twitterTitleMeta?.setAttribute('content', t.share.title);
    twitterDescMeta?.setAttribute('content', t.share.text);

    return () => {
      document.title = previousTitle;
      document.documentElement.lang = previousLang;
      document.documentElement.dir = previousDir;
      if (descriptionMeta && previousDescription !== null) {
        descriptionMeta.setAttribute('content', previousDescription);
      }
      if (ogTitleMeta && previousOgTitle !== null) {
        ogTitleMeta.setAttribute('content', previousOgTitle);
      }
      if (ogDescMeta && previousOgDesc !== null) {
        ogDescMeta.setAttribute('content', previousOgDesc);
      }
      if (twitterTitleMeta && previousTwitterTitle !== null) {
        twitterTitleMeta.setAttribute('content', previousTwitterTitle);
      }
      if (twitterDescMeta && previousTwitterDesc !== null) {
        twitterDescMeta.setAttribute('content', previousTwitterDesc);
      }
    };
  }, [lang, t.dir, t.metaTitle, t.metaDescription, t.share.title, t.share.text]);

  useEffect(() => {
    const introDoneTimer = window.setTimeout(() => {
      setIntroSettled(true);
    }, 3750);

    const handleHashChange = () => {
      const params = new URLSearchParams(window.location.search);
      setNfcModalOpen(
        window.location.hash === '#nfc-settings' || params.get('admin') === 'nfc'
      );
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => {
      window.clearTimeout(introDoneTimer);
      window.removeEventListener('hashchange', handleHashChange);
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      if (vcardTimerRef.current !== null) window.clearTimeout(vcardTimerRef.current);
    };
  }, []);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  }, []);

  const handleCopyValue = useCallback(
    async (
      field: 'url' | 'phone' | 'email' | 'address' | 'all' | 'inquiry',
      value: string,
      successText: string
    ) => {
      const ok = await copyTextToClipboard(value);
      if (!ok) {
        showToast(t.toasts.copyError);
        return;
      }
      triggerSubtleHaptic();
      setCopiedField(field);
      showToast(successText);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedField(null);
      }, 2200);
    },
    [showToast, t.toasts.copyError]
  );

  const handleCopyAllDetails = useCallback(() => {
    const summaryBlock = [
      ISONIL_CONTACT.company,
      t.businessActivity,
      `${t.fields.phoneAndWhatsapp}: ${ISONIL_CONTACT.phoneDisplay}`,
      `${t.fields.email}: ${ISONIL_CONTACT.email}`,
      `${t.fields.website}: ${ISONIL_CONTACT.websiteUrl}`,
      `${t.fields.clientPortal}: ${ISONIL_CONTACT.clientPortalUrl}`,
      `${t.fields.address}: ${ISONIL_CONTACT.address}`,
      `${t.sections.permanentLinkLabel}: ${ISONIL_CONTACT.cardCanonicalUrl}`,
    ].join('\n');
    void handleCopyValue('all', summaryBlock, t.toasts.allDetailsCopied);
  }, [handleCopyValue, t]);

  const triggerSaveContactFeedback = useCallback(() => {
    triggerSubtleHaptic();
    setContactSavedFeedback(true);
    showToast(t.toasts.vcfDownloaded);
    if (vcardTimerRef.current !== null) {
      window.clearTimeout(vcardTimerRef.current);
    }
    vcardTimerRef.current = window.setTimeout(() => {
      setContactSavedFeedback(false);
    }, 2400);
  }, [showToast, t.toasts.vcfDownloaded]);

  const handleSaveContact = useCallback(() => {
    downloadIsonilVCard();
    triggerSaveContactFeedback();
  }, [triggerSaveContactFeedback]);

  const handleShareCard = async () => {
    triggerSubtleHaptic();
    const sharePayload = {
      title: t.share.title,
      text: t.share.text,
      url: ISONIL_CONTACT.cardCanonicalUrl,
    };

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share(sharePayload);
        showToast(t.toasts.shareCompleted);
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          return;
        }
      }
    }

    await handleCopyValue('url', ISONIL_CONTACT.cardCanonicalUrl, t.toasts.shareFallbackCopied);
  };

  const handleToggleFavorite = () => {
    triggerSubtleHaptic();
    const nextState = !isFavorite;
    setIsFavorite(nextState);
    try {
      window.localStorage.setItem(STORAGE_FAVORITE_KEY, String(nextState));
    } catch {
      // Ignore storage errors
    }
    showToast(nextState ? t.toasts.favoriteSaved : t.toasts.favoriteRemoved);
  };

  const handleOpenFavorites = () => {
    triggerSubtleHaptic();
    setFavoritesModalOpen(true);
  };

  // Uniform, clean 2-column paired action card (engineered for 360px–430px mobile & desktop)
  const pairCardClass =
    'isonil-btn isonil-glass-tile group w-full min-w-0 min-h-[82px] sm:min-h-[88px] px-2.5 sm:px-4 py-3 sm:py-3.5 rounded-2xl border text-[#F1F5F9] hover:text-white text-[12px] min-[390px]:text-[12.5px] sm:text-[13.5px] font-medium flex flex-col items-center justify-center gap-2 text-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#79C8E8] cursor-pointer';

  const iconBadgeBase =
    'isonil-btn-icon w-9 h-9 sm:w-10 sm:h-10 rounded-xl border flex items-center justify-center shrink-0';

  return (
    <div
      dir={t.dir}
      lang={lang}
      className={`min-h-[100dvh] w-full max-w-full relative overflow-x-clip bg-[#0B192C] text-white ${
        isRtl ? 'font-[var(--font-arabic)]' : 'font-[var(--font-sans)]'
      }`}
    >
      {/* Whisper-quiet ambient depth */}
      <div
        aria-hidden="true"
        className="isonil-bg-atmosphere pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="absolute -top-36 start-1/2 -translate-x-1/2 rtl:translate-x-1/2 w-[640px] h-[340px] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(121,200,232,0.08),transparent_72%)] blur-3xl" />
        <div className="absolute bottom-[-14%] end-[6%] w-[440px] h-[280px] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(223,197,123,0.04),transparent_75%)] blur-3xl" />
      </div>

      <a
        href="#isonil-card-main"
        aria-label={t.skipToContent}
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:start-3 focus:z-50 focus:px-4 focus:py-2.5 focus:rounded-xl focus:bg-[#F8FAFC] focus:text-[#0B192C] focus:text-sm focus:font-semibold focus:shadow-lg focus:outline-2 focus:outline-offset-2 focus:outline-[#79C8E8]"
      >
        {t.skipToContent}
      </a>

      <main id="isonil-card-main" className="relative z-10 w-full max-w-[1100px] mx-auto safe-area-main">
        {/* Compact Mobile-First Top Bar: saves vertical space on phones, balanced on desktop */}
        <header className="isonil-fade flex items-center justify-center sm:justify-between gap-3 mb-3.5 sm:mb-6 no-print">
          <p
            className={`hidden sm:inline-flex items-center gap-2.5 text-[13px] font-medium text-[#A9BCCF] leading-snug ${
              isRtl ? '' : 'tracking-[0.03em]'
            } ${langAnimClass}`}
          >
            <span
              aria-hidden="true"
              className="inline-block w-5 h-px bg-gradient-to-r rtl:bg-gradient-to-l from-[#DFC57B]/85 to-transparent shrink-0"
            />
            <span>{t.cardKicker}</span>
          </p>

          <div
            role="group"
            aria-label={t.languageSelectorAria}
            className="isonil-glass-switcher inline-flex items-center p-1 rounded-xl border max-w-full shrink-0"
          >
            {LANGUAGE_ORDER.map((code) => {
              const active = lang === code;
              const label = CARD_TRANSLATIONS[code].switcherLabel;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => handleSelectLanguage(code)}
                  aria-label={`${t.languageSelectorAria}: ${CARD_TRANSLATIONS[code].langName}`}
                  aria-pressed={active}
                  lang={code}
                  className={`isonil-tab-btn min-h-[44px] min-w-[54px] sm:min-w-[46px] px-3 sm:px-3.5 py-1.5 rounded-lg text-xs sm:text-[13px] font-semibold whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#79C8E8] cursor-pointer ${
                    active
                      ? 'bg-[#79C8E8]/18 border border-[#79C8E8]/50 text-[#F8FAFC] shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]'
                      : 'border border-transparent text-[#94A8BC] hover:text-white hover:bg-white/[0.05]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </header>

        {/* Balanced 2-Column Desktop / Mobile-First Single-Column Stack */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 lg:gap-7 items-start">
          {/* MAIN EXECUTIVE CARD */}
          <article className="isonil-enter isonil-delay-1 isonil-glass-shell order-1 lg:col-span-8 rounded-2xl border overflow-hidden flex flex-col min-w-0">
            {/* A. Clean Brand Header: Official Logo + ISONIL + Concise Activity */}
            <div className="isonil-glass-header relative px-4 min-[390px]:px-5 sm:px-7 py-5 sm:py-6 border-b border-[#94B0CC]/14">
              <div
                data-intro-dir={initialIntroDir}
                className={`relative z-10 ${introSettled ? 'isonil-intro-settled' : ''}`}
              >
                <div className="flex items-center gap-3.5 min-[390px]:gap-4 sm:gap-5">
                  {/* Official ISONIL Logo — original proportions preserved, #E50914 strictly inside logo */}
                  <div className="isonil-intro-frame isonil-glass-logo w-[64px] h-[64px] min-[390px]:w-[70px] min-[390px]:h-[70px] sm:w-[82px] sm:h-[82px] shrink-0 rounded-2xl border border-[#CBD5E1]/28 flex items-center justify-center p-1">
                    {!logoFailed ? (
                      <picture className="isonil-intro-mark w-full h-full flex items-center justify-center">
                        <source srcSet={ISONIL_CONTACT.logoWebpSrc} type="image/webp" />
                        <img
                          src={ISONIL_CONTACT.logoSrc}
                          alt={t.aria.logoAlt}
                          width={82}
                          height={82}
                          decoding="sync"
                          fetchPriority="high"
                          referrerPolicy="no-referrer"
                          onError={() => setLogoFailed(true)}
                          className="w-full h-full object-contain scale-[1.12] [clip-path:inset(5.5%)] bg-transparent"
                        />
                      </picture>
                    ) : (
                      <span className="isonil-intro-mark text-3xl sm:text-4xl font-bold text-[#E50914] tracking-tight">
                        i
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 text-start">
                    <h1 className="isonil-intro-brand text-[24px] min-[390px]:text-[27px] sm:text-[32px] font-bold tracking-[0.1em] text-[#FFFFFF] leading-none">
                      <span dir="ltr" className="ltr-isolate">
                        {ISONIL_CONTACT.company}
                      </span>
                    </h1>
                    <p
                      dir={t.dir}
                      className={`isonil-intro-slogan mt-1.5 sm:mt-2 text-xs min-[390px]:text-[13px] sm:text-[15px] font-normal text-[#C2D1E0] leading-snug ${langAnimClass}`}
                    >
                      {t.businessActivity}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Card Body: Strict Logical 2-Per-Row Paired Layout */}
            <div className="p-4 min-[390px]:p-5 sm:p-7 flex flex-col gap-5 sm:gap-6">
              {/* B. Group 1 — Contact (2x2: WhatsApp | Call, Email | Save Contact) */}
              <section
                aria-labelledby="isonil-group-contact-heading"
                className={langAnimClass || undefined}
              >
                <SectionHeading
                  id="isonil-group-contact-heading"
                  label={t.sections.groupContact}
                  isRtl={isRtl}
                />

                <div className="grid grid-cols-2 gap-2.5 min-[390px]:gap-3 sm:gap-3.5">
                  {/* 1. WhatsApp */}
                  <a
                    href={whatsappDirectHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={t.aria.whatsappAction}
                    className={`isonil-enter isonil-delay-2 ${pairCardClass}`}
                  >
                    <span
                      aria-hidden="true"
                      className={`${iconBadgeBase} bg-[#25D366]/12 border-[#25D366]/28 text-[#25D366] group-hover:bg-[#25D366]/18`}
                    >
                      <MessageCircle strokeWidth={1.75} className="w-[18px] h-[18px] sm:w-[19px] sm:h-[19px]" />
                    </span>
                    <span className="leading-snug text-balance">{t.actions.whatsapp}</span>
                  </a>

                  {/* 2. Call */}
                  <a
                    href={ISONIL_CONTACT.phoneHref}
                    aria-label={t.aria.callAction}
                    className={`isonil-enter isonil-delay-3 ${pairCardClass}`}
                  >
                    <span
                      aria-hidden="true"
                      className={`${iconBadgeBase} bg-[#38BDF8]/12 border-[#38BDF8]/28 text-[#38BDF8] group-hover:bg-[#38BDF8]/18`}
                    >
                      <Phone strokeWidth={1.75} className="w-[18px] h-[18px] sm:w-[19px] sm:h-[19px]" />
                    </span>
                    <span className="leading-snug text-balance">{t.actions.call}</span>
                  </a>

                  {/* 3. Email */}
                  <a
                    href={emailDirectHref}
                    aria-label={t.aria.emailAction}
                    className={`isonil-enter isonil-delay-4 ${pairCardClass}`}
                  >
                    <span
                      aria-hidden="true"
                      className={`${iconBadgeBase} bg-[#F5B942]/12 border-[#F5B942]/28 text-[#F5B942] group-hover:bg-[#F5B942]/18`}
                    >
                      <Mail strokeWidth={1.75} className="w-[18px] h-[18px] sm:w-[19px] sm:h-[19px]" />
                    </span>
                    <span className="leading-snug text-balance">{t.actions.email}</span>
                  </a>

                  {/* 4. Save Contact (Highlighted Cyan Rim — Client-Side vCard Blob) */}
                  <button
                    type="button"
                    onClick={handleSaveContact}
                    aria-label={t.aria.saveContactAction}
                    className={`isonil-enter isonil-delay-5 isonil-btn-primary group w-full min-w-0 min-h-[82px] sm:min-h-[88px] px-2.5 sm:px-4 py-3 sm:py-3.5 rounded-2xl text-[#FFFFFF] text-[12px] min-[390px]:text-[12.5px] sm:text-[13.5px] font-semibold flex flex-col items-center justify-center gap-2 text-center shadow-[0_10px_24px_-14px_rgba(121,200,232,0.36)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#79C8E8] cursor-pointer ${
                      contactSavedFeedback
                        ? 'border border-[#2DD4BF]/75 bg-gradient-to-b from-[#2DD4BF]/22 via-[#13334F] to-[#0E233B]'
                        : 'border border-[#79C8E8]/50 hover:border-[#79C8E8]/80 bg-gradient-to-b from-[#79C8E8]/16 via-[#142F50] to-[#0E223B] hover:from-[#79C8E8]/24'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`${iconBadgeBase} ${
                        contactSavedFeedback
                          ? 'bg-[#25D366]/18 border-[#25D366]/40 text-[#25D366]'
                          : 'bg-[#2DD4BF]/14 border-[#2DD4BF]/32 text-[#2DD4BF]'
                      }`}
                    >
                      {contactSavedFeedback ? (
                        <Check strokeWidth={2.1} className="isonil-check-pop w-[18px] h-[18px] sm:w-[19px] sm:h-[19px]" />
                      ) : (
                        <UserPlus strokeWidth={1.75} className="w-[18px] h-[18px] sm:w-[19px] sm:h-[19px]" />
                      )}
                    </span>
                    <span className="leading-snug text-balance">
                      {contactSavedFeedback ? t.actions.contactReady : t.actions.saveContact}
                    </span>
                  </button>
                </div>
              </section>

              {/* C. Group 2 — Digital Services (2x2: Request Quote [Gold Accent] | Thermal Calc, Client Portal | Profile) */}
              <section
                aria-labelledby="isonil-group-services-heading"
                className={langAnimClass || undefined}
              >
                <SectionHeading
                  id="isonil-group-services-heading"
                  label={t.sections.groupDigitalServices}
                  isRtl={isRtl}
                />

                <div className="grid grid-cols-2 gap-2.5 min-[390px]:gap-3 sm:gap-3.5">
                  {/* 1. Request a Quote — Distinguished Brushed-Gold Primary Business Goal */}
                  <button
                    type="button"
                    onClick={() => {
                      triggerSubtleHaptic();
                      setInquiryModalOpen(true);
                    }}
                    aria-haspopup="dialog"
                    aria-label={t.aria.requestQuoteAction}
                    className="isonil-enter isonil-delay-6 isonil-btn isonil-gold-cta group w-full min-w-0 min-h-[82px] sm:min-h-[88px] px-2.5 sm:px-4 py-3 sm:py-3.5 rounded-2xl border text-[#FFFFFF] text-[12px] min-[390px]:text-[12.5px] sm:text-[13.5px] font-semibold flex flex-col items-center justify-center gap-2 text-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DFC57B] cursor-pointer"
                  >
                    <span
                      aria-hidden="true"
                      className={`${iconBadgeBase} bg-[#DFC57B]/16 border-[#DFC57B]/38 text-[#DFC57B] group-hover:bg-[#DFC57B]/24`}
                    >
                      <Briefcase strokeWidth={1.75} className="w-[18px] h-[18px] sm:w-[19px] sm:h-[19px]" />
                    </span>
                    <span className="leading-snug text-balance">{t.actions.requestQuote}</span>
                  </button>

                  {/* 2. Thermal Calculator */}
                  <a
                    href={ISONIL_CONTACT.thermalCalculatorUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={t.aria.thermalCalculatorAction}
                    className={`relative isonil-enter isonil-delay-7 ${pairCardClass}`}
                  >
                    <ArrowUpRight
                      strokeWidth={1.65}
                      aria-hidden="true"
                      className="absolute top-2.5 end-2.5 w-3.5 h-3.5 text-[#94A8BC]/65 group-hover:text-[#FB923C] transition-colors rtl:-scale-x-100 pointer-events-none"
                    />
                    <span
                      aria-hidden="true"
                      className={`${iconBadgeBase} bg-[#FB923C]/12 border-[#FB923C]/28 text-[#FB923C] group-hover:bg-[#FB923C]/18`}
                    >
                      <Calculator strokeWidth={1.75} className="w-[18px] h-[18px] sm:w-[19px] sm:h-[19px]" />
                    </span>
                    <span className="leading-snug text-balance">{t.actions.thermalCalculator}</span>
                  </a>

                  {/* 3. Client Portal */}
                  <a
                    href={ISONIL_CONTACT.clientPortalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={t.aria.clientPortalAction}
                    className={`relative isonil-enter isonil-delay-8 ${pairCardClass}`}
                  >
                    <ArrowUpRight
                      strokeWidth={1.65}
                      aria-hidden="true"
                      className="absolute top-2.5 end-2.5 w-3.5 h-3.5 text-[#94A8BC]/65 group-hover:text-[#60A5FA] transition-colors rtl:-scale-x-100 pointer-events-none"
                    />
                    <span
                      aria-hidden="true"
                      className={`${iconBadgeBase} bg-[#60A5FA]/12 border-[#60A5FA]/28 text-[#60A5FA] group-hover:bg-[#60A5FA]/18`}
                    >
                      <LayoutDashboard strokeWidth={1.75} className="w-[18px] h-[18px] sm:w-[19px] sm:h-[19px]" />
                    </span>
                    <span className="leading-snug text-balance">{t.actions.clientPortal}</span>
                  </a>

                  {/* 4. Company Profile */}
                  <a
                    href={ISONIL_CONTACT.companyProfileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={t.aria.companyProfileAction}
                    className={`relative isonil-enter isonil-delay-9 ${pairCardClass}`}
                  >
                    <ArrowUpRight
                      strokeWidth={1.65}
                      aria-hidden="true"
                      className="absolute top-2.5 end-2.5 w-3.5 h-3.5 text-[#94A8BC]/65 group-hover:text-[#A78BFA] transition-colors rtl:-scale-x-100 pointer-events-none"
                    />
                    <span
                      aria-hidden="true"
                      className={`${iconBadgeBase} bg-[#A78BFA]/12 border-[#A78BFA]/28 text-[#A78BFA] group-hover:bg-[#A78BFA]/18`}
                    >
                      <FileText strokeWidth={1.75} className="w-[18px] h-[18px] sm:w-[19px] sm:h-[19px]" />
                    </span>
                    <span className="leading-snug text-balance">{t.actions.companyProfile}</span>
                  </a>
                </div>
              </section>

              {/* D. Group 3 — Company Information (1x2: Website | Map Location) */}
              <section
                aria-labelledby="isonil-group-company-heading"
                className={langAnimClass || undefined}
              >
                <SectionHeading
                  id="isonil-group-company-heading"
                  label={t.sections.groupCompanyInfo}
                  isRtl={isRtl}
                />

                <div className="grid grid-cols-2 gap-2.5 min-[390px]:gap-3 sm:gap-3.5">
                  {/* 1. Website */}
                  <a
                    href={ISONIL_CONTACT.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={t.aria.websiteAction}
                    className={`relative isonil-enter isonil-delay-10 ${pairCardClass}`}
                  >
                    <ArrowUpRight
                      strokeWidth={1.65}
                      aria-hidden="true"
                      className="absolute top-2.5 end-2.5 w-3.5 h-3.5 text-[#94A8BC]/65 group-hover:text-[#38BDF8] transition-colors rtl:-scale-x-100 pointer-events-none"
                    />
                    <span
                      aria-hidden="true"
                      className={`${iconBadgeBase} bg-[#38BDF8]/12 border-[#38BDF8]/28 text-[#38BDF8] group-hover:bg-[#38BDF8]/18`}
                    >
                      <Globe strokeWidth={1.75} className="w-[18px] h-[18px] sm:w-[19px] sm:h-[19px]" />
                    </span>
                    <span className="leading-snug text-balance">{t.actions.website}</span>
                  </a>

                  {/* 2. Map Location */}
                  <a
                    href={ISONIL_CONTACT.mapsHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={t.aria.locationAction}
                    className={`relative isonil-enter isonil-delay-11 ${pairCardClass}`}
                  >
                    <ArrowUpRight
                      strokeWidth={1.65}
                      aria-hidden="true"
                      className="absolute top-2.5 end-2.5 w-3.5 h-3.5 text-[#94A8BC]/65 group-hover:text-[#FB7185] transition-colors rtl:-scale-x-100 pointer-events-none"
                    />
                    <span
                      aria-hidden="true"
                      className={`${iconBadgeBase} bg-[#FB7185]/12 border-[#FB7185]/28 text-[#FB7185] group-hover:bg-[#FB7185]/18`}
                    >
                      <MapPin strokeWidth={1.75} className="w-[18px] h-[18px] sm:w-[19px] sm:h-[19px]" />
                    </span>
                    <span className="leading-snug text-balance">{t.actions.location}</span>
                  </a>
                </div>
              </section>

              {/* E. Group 4 — Follow Us: Native Dark-Navy Architectural Social Cards (LinkedIn, Facebook, Instagram ONLY) */}
              <section
                aria-labelledby="isonil-follow-us-heading"
                className={`isonil-enter isonil-delay-11 no-print ${langAnimClass}`}
              >
                <SectionHeading
                  id="isonil-follow-us-heading"
                  label={t.sections.followUs}
                  isRtl={isRtl}
                />

                <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                  {/* LinkedIn */}
                  <a
                    href={ISONIL_CONTACT.socialLinks.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={t.aria.linkedinAction}
                    className="isonil-btn isonil-glass-tile group min-h-[54px] px-2.5 sm:px-3.5 py-2.5 rounded-2xl border flex items-center justify-center gap-2 text-[#E2E8F0] hover:text-white hover:!border-[#38BDF8]/45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#79C8E8]"
                  >
                    <span
                      aria-hidden="true"
                      className="isonil-btn-icon w-8 h-8 rounded-lg bg-[#0A66C2]/18 border border-[#38BDF8]/25 text-[#38BDF8] flex items-center justify-center shrink-0"
                    >
                      <LinkedInIcon className="w-[16px] h-[16px]" />
                    </span>
                    <span dir="ltr" className="ltr-isolate text-[11.5px] sm:text-xs font-medium truncate">
                      LinkedIn
                    </span>
                  </a>

                  {/* Facebook */}
                  <a
                    href={ISONIL_CONTACT.socialLinks.facebook}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={t.aria.facebookAction}
                    className="isonil-btn isonil-glass-tile group min-h-[54px] px-2.5 sm:px-3.5 py-2.5 rounded-2xl border flex items-center justify-center gap-2 text-[#E2E8F0] hover:text-white hover:!border-[#60A5FA]/45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#79C8E8]"
                  >
                    <span
                      aria-hidden="true"
                      className="isonil-btn-icon w-8 h-8 rounded-lg bg-[#1877F2]/18 border border-[#60A5FA]/25 text-[#60A5FA] flex items-center justify-center shrink-0"
                    >
                      <FacebookIcon className="w-[16px] h-[16px]" />
                    </span>
                    <span dir="ltr" className="ltr-isolate text-[11.5px] sm:text-xs font-medium truncate">
                      Facebook
                    </span>
                  </a>

                  {/* Instagram */}
                  <a
                    href={ISONIL_CONTACT.socialLinks.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={t.aria.instagramAction}
                    className="isonil-btn isonil-glass-tile group min-h-[54px] px-2.5 sm:px-3.5 py-2.5 rounded-2xl border flex items-center justify-center gap-2 text-[#E2E8F0] hover:text-white hover:!border-[#F472B6]/45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#79C8E8]"
                  >
                    <span
                      aria-hidden="true"
                      className="isonil-btn-icon w-8 h-8 rounded-lg bg-[#E1306C]/16 border border-[#F472B6]/28 text-[#F472B6] flex items-center justify-center shrink-0"
                    >
                      <InstagramIcon className="w-[16px] h-[16px]" />
                    </span>
                    <span dir="ltr" className="ltr-isolate text-[11.5px] sm:text-xs font-medium truncate">
                      Instagram
                    </span>
                  </a>
                </div>
              </section>

              {/* Clean 2-Column Utility Pair (Share Card | Favorites) — Zero Cramped Truncation on Mobile */}
              <div className="no-print">
                <div className="isonil-glass-well rounded-2xl border overflow-hidden grid grid-cols-2 divide-x divide-[#94B0CC]/14 rtl:divide-x-reverse">
                  <button
                    type="button"
                    onClick={handleShareCard}
                    aria-label={t.aria.shareCardAction}
                    className="group min-h-[48px] px-3 sm:px-4 py-2.5 text-xs sm:text-[13px] font-medium text-[#E2E8F0] hover:text-white hover:bg-white/[0.04] inline-flex items-center justify-center gap-2 transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#79C8E8] cursor-pointer"
                  >
                    <Share2 strokeWidth={1.7} className="w-4 h-4 text-[#38BDF8] shrink-0" />
                    <span className="truncate">{t.actions.shareCard}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleOpenFavorites}
                    aria-haspopup="dialog"
                    aria-label={t.aria.favoritesAction}
                    className="group min-h-[48px] px-3 sm:px-4 py-2.5 text-xs sm:text-[13px] font-medium text-[#E2E8F0] hover:text-white hover:bg-white/[0.04] inline-flex items-center justify-center gap-2 transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#79C8E8] cursor-pointer"
                  >
                    <Bookmark
                      strokeWidth={1.7}
                      className={`w-4 h-4 shrink-0 ${
                        isFavorite
                          ? 'fill-[#DFC57B] text-[#DFC57B]'
                          : 'text-[#DFC57B]'
                      }`}
                    />
                    <span className={`truncate ${isFavorite ? 'text-[#DFC57B]' : ''}`}>
                      {isFavorite ? t.actions.savedInFavorites : t.actions.addToFavorites}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </article>

          {/* STANDALONE SIDEBAR: Cyan #79C8E8 Real QR Code + Official Contact Ledger */}
          <aside className="order-2 lg:col-span-4 min-w-0 flex flex-col gap-4 sm:gap-5">
            {/* F. Group 5 — Digital Business Card & Cyan QR Code */}
            <div id="isonil-qr-section" className="isonil-enter isonil-delay-2 scroll-mt-4">
              <QrCodePanel
                t={t}
                langAnimClass={langAnimClass}
                onNotify={showToast}
                onCopyUrl={() =>
                  handleCopyValue('url', ISONIL_CONTACT.cardCanonicalUrl, t.toasts.linkCopied)
                }
                urlCopied={copiedField === 'url'}
              />
            </div>

            {/* G. Official Contact Details Ledger */}
            <section
              aria-label={t.sections.contactDetails}
              className={`isonil-enter isonil-delay-11 isonil-glass-shell rounded-2xl border p-4 min-[390px]:p-5 sm:p-6 ${langAnimClass}`}
            >
              {/* Mobile collapsible disclosure */}
              <button
                type="button"
                onClick={() => {
                  triggerSubtleHaptic();
                  setMobileDetailsOpen((prev) => !prev);
                }}
                aria-expanded={mobileDetailsOpen}
                aria-controls="isonil-contact-details-body"
                className="lg:hidden group w-full min-h-[46px] flex items-center justify-between gap-3 text-start focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#79C8E8] rounded-xl cursor-pointer no-print"
              >
                <div className="min-w-0">
                  <span className="block text-sm font-semibold text-[#DFC57B]">
                    {t.sections.contactDetails}
                  </span>
                  <span className="block text-xs text-[#94A8BC] mt-0.5 truncate">
                    {t.sections.contactDetailsHint}
                  </span>
                </div>
                <span
                  aria-hidden="true"
                  className="isonil-glass-well w-9 h-9 rounded-xl border flex items-center justify-center shrink-0"
                >
                  <ChevronDown
                    strokeWidth={1.75}
                    className={`w-4 h-4 text-[#79C8E8] transition-transform duration-200 ${
                      mobileDetailsOpen ? 'rotate-180' : ''
                    }`}
                  />
                </span>
              </button>

              {/* Desktop heading + Copy All */}
              <div className="hidden lg:flex print:flex items-center justify-between gap-2 mb-3">
                <h2
                  id="isonil-contact-details-heading"
                  className={`text-[#DFC57B] font-semibold ${
                    isRtl ? 'text-xs' : 'text-[11px] uppercase tracking-[0.14em]'
                  }`}
                >
                  {t.sections.contactDetails}
                </h2>
                <button
                  type="button"
                  onClick={handleCopyAllDetails}
                  aria-label={t.aria.copyAllDetails}
                  className="isonil-icon-btn no-print min-h-[36px] px-2.5 rounded-lg text-xs font-medium text-[#79C8E8] hover:text-[#9DD8F0] hover:bg-white/[0.05] inline-flex items-center gap-1.5 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#79C8E8] cursor-pointer"
                >
                  {copiedField === 'all' ? (
                    <>
                      <Check strokeWidth={1.9} className="isonil-check-pop w-3.5 h-3.5 text-[#25D366]" />
                      <span className="text-[#25D366]">{t.actions.copied}</span>
                    </>
                  ) : (
                    <>
                      <Copy strokeWidth={1.65} className="w-3.5 h-3.5" />
                      <span>{t.actions.copyAllDetails}</span>
                    </>
                  )}
                </button>
              </div>

              <div
                id="isonil-contact-details-body"
                className={`${
                  mobileDetailsOpen ? 'block mt-3 pt-3 border-t border-[#94B0CC]/14' : 'hidden'
                } lg:block lg:mt-0 lg:pt-0 lg:border-t-0 print:block print:mt-0 print:pt-0 print:border-t-0`}
              >
                <div className="flex lg:hidden justify-end mb-1.5 no-print">
                  <button
                    type="button"
                    onClick={handleCopyAllDetails}
                    aria-label={t.aria.copyAllDetails}
                    className="isonil-icon-btn min-h-[44px] px-2.5 rounded-lg text-xs font-medium text-[#79C8E8] hover:text-[#9DD8F0] hover:bg-white/[0.05] inline-flex items-center gap-1.5 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#79C8E8] cursor-pointer"
                  >
                    {copiedField === 'all' ? (
                      <>
                        <Check strokeWidth={1.9} className="isonil-check-pop w-3.5 h-3.5 text-[#25D366]" />
                        <span className="text-[#25D366]">{t.actions.copied}</span>
                      </>
                    ) : (
                      <>
                        <Copy strokeWidth={1.65} className="w-3.5 h-3.5" />
                        <span>{t.actions.copyAllDetails}</span>
                      </>
                    )}
                  </button>
                </div>

                <dl className="divide-y divide-[#94B0CC]/12">
                  {/* Phone & WhatsApp (+212 710 738 409) */}
                  <div className="py-1.5 -mx-2 px-2 rounded-xl transition-colors hover:bg-white/[0.03] flex items-center justify-between gap-2">
                    <div className="relative min-w-0 flex-1 min-h-[50px] py-1.5 flex items-center gap-3 group">
                      <Phone aria-hidden="true" strokeWidth={1.7} className="w-4 h-4 text-[#38BDF8] shrink-0" />
                      <div className="min-w-0 flex-1">
                        <dt className="text-[11px] font-medium text-[#94A8BC]">{t.fields.phoneAndWhatsapp}</dt>
                        <dd className="mt-0.5">
                          <a
                            href={ISONIL_CONTACT.phoneHref}
                            aria-label={t.aria.callAction}
                            dir="ltr"
                            className="ltr-isolate font-mono tabular-nums text-sm font-semibold text-[#F8FAFC] group-hover:text-[#79C8E8] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#79C8E8] rounded after:content-[''] after:absolute after:inset-0"
                          >
                            {ISONIL_CONTACT.phoneDisplay}
                          </a>
                        </dd>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyValue('phone', ISONIL_CONTACT.phoneDisplay, t.toasts.phoneCopied)
                      }
                      aria-label={t.aria.copyPhone}
                      className={`relative z-10 isonil-icon-btn min-h-[44px] min-w-[44px] px-2 rounded-xl flex items-center justify-center shrink-0 no-print focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#79C8E8] cursor-pointer ${
                        copiedField === 'phone'
                          ? 'bg-[#25D366]/14 text-[#25D366]'
                          : 'text-[#94A8BC] hover:text-white hover:bg-white/[0.06]'
                      }`}
                    >
                      {copiedField === 'phone' ? (
                        <Check strokeWidth={1.9} className="isonil-check-pop w-4 h-4" />
                      ) : (
                        <Copy strokeWidth={1.65} className="w-4 h-4" />
                      )}
                    </button>
                  </div>

                  {/* Official Email */}
                  <div className="py-1.5 -mx-2 px-2 rounded-xl transition-colors hover:bg-white/[0.03] flex items-center justify-between gap-2">
                    <div className="relative min-w-0 flex-1 min-h-[50px] py-1.5 flex items-center gap-3 group">
                      <Mail aria-hidden="true" strokeWidth={1.7} className="w-4 h-4 text-[#F5B942] shrink-0" />
                      <div className="min-w-0 flex-1">
                        <dt className="text-[11px] font-medium text-[#94A8BC]">{t.fields.email}</dt>
                        <dd className="mt-0.5">
                          <a
                            href={emailDirectHref}
                            aria-label={t.aria.emailAction}
                            dir="ltr"
                            className="ltr-isolate text-sm font-medium text-[#F8FAFC] group-hover:text-[#79C8E8] transition-colors break-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#79C8E8] rounded after:content-[''] after:absolute after:inset-0"
                          >
                            {ISONIL_CONTACT.email}
                          </a>
                        </dd>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyValue('email', ISONIL_CONTACT.email, t.toasts.emailCopied)
                      }
                      aria-label={t.aria.copyEmail}
                      className={`relative z-10 isonil-icon-btn min-h-[44px] min-w-[44px] px-2 rounded-xl flex items-center justify-center shrink-0 no-print focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#79C8E8] cursor-pointer ${
                        copiedField === 'email'
                          ? 'bg-[#25D366]/14 text-[#25D366]'
                          : 'text-[#94A8BC] hover:text-white hover:bg-white/[0.06]'
                      }`}
                    >
                      {copiedField === 'email' ? (
                        <Check strokeWidth={1.9} className="isonil-check-pop w-4 h-4" />
                      ) : (
                        <Copy strokeWidth={1.65} className="w-4 h-4" />
                      )}
                    </button>
                  </div>

                  {/* Official Website */}
                  <div className="py-1.5 -mx-2 px-2 rounded-xl transition-colors hover:bg-white/[0.03] flex items-center justify-between gap-2">
                    <div className="relative min-w-0 flex-1 min-h-[50px] py-1.5 flex items-center gap-3 group">
                      <Globe aria-hidden="true" strokeWidth={1.7} className="w-4 h-4 text-[#79C8E8] shrink-0" />
                      <div className="min-w-0 flex-1">
                        <dt className="text-[11px] font-medium text-[#94A8BC]">{t.fields.website}</dt>
                        <dd className="mt-0.5">
                          <a
                            href={ISONIL_CONTACT.websiteUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={t.aria.websiteAction}
                            dir="ltr"
                            className="ltr-isolate font-mono text-[13.5px] font-medium text-[#79C8E8] group-hover:text-[#9DD8F0] transition-colors break-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#79C8E8] rounded after:content-[''] after:absolute after:inset-0"
                          >
                            {ISONIL_CONTACT.websiteDisplay}
                          </a>
                        </dd>
                      </div>
                    </div>
                    <a
                      href={ISONIL_CONTACT.websiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={t.aria.websiteAction}
                      className="relative z-10 isonil-icon-btn min-h-[44px] min-w-[44px] rounded-xl text-[#94A8BC] hover:text-white hover:bg-white/[0.06] flex items-center justify-center shrink-0 no-print focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#79C8E8]"
                    >
                      <ExternalLink strokeWidth={1.65} className="w-4 h-4" />
                    </a>
                  </div>

                  {/* Official Client Portal */}
                  <div className="py-1.5 -mx-2 px-2 rounded-xl transition-colors hover:bg-white/[0.03] flex items-center justify-between gap-2">
                    <div className="relative min-w-0 flex-1 min-h-[50px] py-1.5 flex items-center gap-3 group">
                      <LayoutDashboard aria-hidden="true" strokeWidth={1.7} className="w-4 h-4 text-[#60A5FA] shrink-0" />
                      <div className="min-w-0 flex-1">
                        <dt className="text-[11px] font-medium text-[#94A8BC]">{t.fields.clientPortal}</dt>
                        <dd className="mt-0.5">
                          <a
                            href={ISONIL_CONTACT.clientPortalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={t.aria.clientPortalAction}
                            dir="ltr"
                            className="ltr-isolate font-mono text-[13.5px] font-medium text-[#79C8E8] group-hover:text-[#9DD8F0] transition-colors break-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#79C8E8] rounded after:content-[''] after:absolute after:inset-0"
                          >
                            {ISONIL_CONTACT.clientPortalDisplay}
                          </a>
                        </dd>
                      </div>
                    </div>
                    <a
                      href={ISONIL_CONTACT.clientPortalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={t.aria.clientPortalAction}
                      className="relative z-10 isonil-icon-btn min-h-[44px] min-w-[44px] rounded-xl text-[#94A8BC] hover:text-white hover:bg-white/[0.06] flex items-center justify-center shrink-0 no-print focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#79C8E8]"
                    >
                      <ExternalLink strokeWidth={1.65} className="w-4 h-4" />
                    </a>
                  </div>

                  {/* Official Address */}
                  <div className="pt-3 pb-1 -mx-2 px-2 rounded-xl transition-colors hover:bg-white/[0.03] flex items-start justify-between gap-2 group">
                    <div className="min-w-0 flex-1 flex items-start gap-3">
                      <MapPin aria-hidden="true" strokeWidth={1.7} className="w-4 h-4 mt-1 text-[#FB7185] shrink-0" />
                      <div className="min-w-0 flex-1">
                        <dt className="text-[11px] font-medium text-[#94A8BC]">{t.fields.address}</dt>
                        <dd className="mt-0.5 text-[12.5px] sm:text-[13px] font-medium text-[#E2E8F0] leading-relaxed">
                          <span dir="ltr" className="ltr-isolate text-start break-words max-w-full">
                            {ISONIL_CONTACT.address}
                          </span>
                        </dd>
                        <div className="mt-0.5 no-print">
                          <a
                            href={ISONIL_CONTACT.mapsHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={t.aria.locationAction}
                            className="inline-flex items-center gap-1.5 min-h-[44px] -ms-2 px-2 rounded-lg text-xs font-semibold text-[#79C8E8] hover:text-[#9DD8F0] hover:bg-white/[0.05] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#79C8E8]"
                          >
                            <span>{t.actions.openMap}</span>
                            <ArrowUpRight strokeWidth={1.75} className="w-3.5 h-3.5 rtl:-scale-x-100 shrink-0" />
                          </a>
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyValue('address', ISONIL_CONTACT.address, t.toasts.addressCopied)
                      }
                      aria-label={t.aria.copyAddress}
                      className={`isonil-icon-btn min-h-[44px] min-w-[44px] px-2 rounded-xl flex items-center justify-center shrink-0 no-print focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#79C8E8] cursor-pointer ${
                        copiedField === 'address'
                          ? 'bg-[#25D366]/14 text-[#25D366]'
                          : 'text-[#94A8BC] hover:text-white hover:bg-white/[0.06]'
                      }`}
                    >
                      {copiedField === 'address' ? (
                        <Check strokeWidth={1.9} className="isonil-check-pop w-4 h-4" />
                      ) : (
                        <Copy strokeWidth={1.65} className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </dl>
              </div>
            </section>
          </aside>
        </div>

        {/* Context-aware mobile Home Screen shortcut guide */}
        <HomeScreenPromptBox
          t={t}
          langAnimClass={langAnimClass}
          onTriggerFeedback={triggerSubtleHaptic}
        />

        {/* Quiet Executive Footer */}
        <footer
          className={`isonil-enter isonil-delay-12 mt-6 sm:mt-9 pt-4 sm:pt-5 border-t border-[#94B0CC]/14 flex items-center justify-between gap-3 text-[11.5px] sm:text-xs text-[#94A8BC] px-1 ${langAnimClass}`}
        >
          <a
            href={ISONIL_CONTACT.mapsHref}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t.aria.locationAction}
            className="min-h-[44px] px-2 py-1 inline-flex items-center gap-1.5 text-[#B6C7D8] hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#79C8E8] rounded-lg font-medium"
          >
            <MapPin aria-hidden="true" strokeWidth={1.7} className="w-3.5 h-3.5 text-[#FB7185] shrink-0" />
            <span>{t.cityCountry}</span>
          </a>

          <button
            type="button"
            onClick={() => {
              triggerSubtleHaptic();
              setNfcTapHelpOpen(true);
            }}
            aria-haspopup="dialog"
            aria-label={t.nfcTapHelp.triggerAria}
            className="no-print isonil-icon-btn min-h-[44px] inline-flex items-center gap-1.5 font-medium text-[#B6C7D8] hover:text-white hover:bg-white/[0.04] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#79C8E8] rounded-lg px-2.5 cursor-pointer"
          >
            <Nfc strokeWidth={1.7} className="w-3.5 h-3.5 text-[#79C8E8] shrink-0" />
            <span className="whitespace-nowrap">{t.nfcTapHelp.triggerLabel}</span>
          </button>
        </footer>
      </main>

      {/* Structured B2B Project & Quote Inquiry Modal */}
      {inquiryModalOpen && (
        <Suspense fallback={null}>
          <QuickInquiryModal
            isOpen={inquiryModalOpen}
            t={t}
            messageCopied={copiedField === 'inquiry'}
            onClose={() => setInquiryModalOpen(false)}
            onCopyMessage={(msg) => handleCopyValue('inquiry', msg, t.toasts.inquiryCopied)}
          />
        </Suspense>
      )}

      {/* Visitor NFC Tap Guide Modal */}
      {nfcTapHelpOpen && (
        <Suspense fallback={null}>
          <NfcTapHelpModal
            isOpen={nfcTapHelpOpen}
            t={t}
            onClose={() => setNfcTapHelpOpen(false)}
            onOpenAdminSettings={() => {
              setNfcTapHelpOpen(false);
              setNfcModalOpen(true);
            }}
          />
        </Suspense>
      )}

      {/* Favorites & Browser Bookmarking Modal */}
      {favoritesModalOpen && (
        <Suspense fallback={null}>
          <FavoritesModal
            isOpen={favoritesModalOpen}
            isFavorite={isFavorite}
            t={t}
            urlCopied={copiedField === 'url'}
            onClose={() => setFavoritesModalOpen(false)}
            onToggleFavorite={handleToggleFavorite}
            onCopyUrl={() =>
              handleCopyValue('url', ISONIL_CONTACT.cardCanonicalUrl, t.toasts.linkCopied)
            }
          />
        </Suspense>
      )}

      {/* NFC Setup & Preparation Management Modal */}
      {nfcModalOpen && (
        <Suspense fallback={null}>
          <NfcSettingsModal
            isOpen={nfcModalOpen}
            t={t}
            urlCopied={copiedField === 'url'}
            onClose={() => {
              setNfcModalOpen(false);
              if (window.location.hash === '#nfc-settings') {
                window.history.replaceState(
                  null,
                  '',
                  window.location.pathname + window.location.search
                );
              }
            }}
            onCopyNfcUrl={() =>
              handleCopyValue('url', ISONIL_CONTACT.cardCanonicalUrl, t.nfc.nfcLinkCopiedToast)
            }
            onDownloadVCard={handleSaveContact}
            onNotify={showToast}
          />
        </Suspense>
      )}

      {/* Accessible Non-Intrusive Feedback Toast */}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="pointer-events-none fixed inset-x-4 bottom-[max(1.25rem,env(safe-area-inset-bottom))] lg:bottom-5 z-[60] flex justify-center no-print transition-transform duration-200"
      >
        {toastMessage && (
          <div
            key={toastMessage}
            className="isonil-toast-enter isonil-glass-toast pointer-events-auto max-w-md text-[#F8FAFC] text-xs sm:text-sm font-medium ps-3.5 pe-1.5 py-2 rounded-xl border border-[#79C8E8]/40 inline-flex items-center gap-2.5"
          >
            <Check aria-hidden="true" strokeWidth={2} className="w-4 h-4 text-[#25D366] shrink-0" />
            <span>{toastMessage}</span>
            <button
              type="button"
              onClick={() => setToastMessage(null)}
              aria-label={t.dismissToast}
              className="min-h-[44px] min-w-[44px] rounded-lg text-[#9EB2C6] hover:text-white hover:bg-white/10 flex items-center justify-center shrink-0 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#79C8E8] cursor-pointer"
            >
              <X strokeWidth={1.65} className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
