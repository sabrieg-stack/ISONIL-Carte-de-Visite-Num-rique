import { useRef, useState } from 'react';
import { Briefcase, Check, Copy, Mail, X } from 'lucide-react';
import { ISONIL_CONTACT } from './constants';
import { WhatsAppIcon } from './SocialIcons';
import type { CardTranslation } from './translations';
import { useModalSheet } from './useModalSheet';

export type InquiryTopicKey = 'quote' | 'study' | 'partnership' | 'general';

interface QuickInquiryModalProps {
  isOpen: boolean;
  t: CardTranslation;
  onClose: () => void;
  onCopyMessage: (message: string) => void;
  messageCopied: boolean;
}

const TOPIC_KEYS: InquiryTopicKey[] = ['quote', 'study', 'partnership', 'general'];

export function QuickInquiryModal({
  isOpen,
  t,
  onClose,
  onCopyMessage,
  messageCopied,
}: QuickInquiryModalProps) {
  const [topic, setTopic] = useState<InquiryTopicKey>('quote');
  const [senderName, setSenderName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [details, setDetails] = useState('');

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  const { sheetTouchHandlers } = useModalSheet({
    isOpen,
    onClose,
    dialogRef,
    initialFocusRef: closeButtonRef,
  });

  if (!isOpen) return null;

  const topicLabel = t.inquiry.topics[topic];

  const composeFormattedMessage = (): string => {
    const lines: string[] = [t.inquiry.greeting, `${t.inquiry.subjectPrefix}: ${topicLabel}`];
    if (senderName.trim()) {
      lines.push(`${t.inquiry.nameLabel}: ${senderName.trim()}`);
    }
    if (companyName.trim()) {
      lines.push(`${t.inquiry.companyLabel}: ${companyName.trim()}`);
    }
    if (details.trim()) {
      lines.push('', details.trim());
    }
    return lines.join('\n');
  };

  const formattedMessage = composeFormattedMessage();
  const whatsappUrl = `${ISONIL_CONTACT.whatsappHref}?text=${encodeURIComponent(formattedMessage)}`;
  const emailSubject = `${t.inquiry.emailSubjectBase} — ${topicLabel}`;
  const emailUrl = `${ISONIL_CONTACT.emailHref}?subject=${encodeURIComponent(
    emailSubject
  )}&body=${encodeURIComponent(formattedMessage)}`;

  const isRtl = t.dir === 'rtl';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="isonil-inquiry-title"
      className="isonil-backdrop-enter fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#040B14]/78 backdrop-blur-md p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        {...sheetTouchHandlers}
        className="isonil-sheet-enter isonil-glass-sheet overscroll-contain w-full sm:max-w-lg text-[#F8FAFC] rounded-t-3xl sm:rounded-2xl border p-5 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] max-h-[92dvh] overflow-y-auto"
        onClick={(event) => event.stopPropagation()}
      >
        <div
          className="sm:hidden w-10 h-1.5 bg-[#CBD5E1]/35 rounded-full mx-auto mb-4"
          aria-hidden="true"
        />

        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div
              aria-hidden="true"
              className="isonil-icon-box w-10 h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5"
            >
              <Briefcase className="w-5 h-5 text-[#F59E0B]" strokeWidth={1.75} />
            </div>
            <div className="min-w-0">
              <h3 id="isonil-inquiry-title" className="text-lg font-semibold text-[#F8FAFC] leading-snug">
                {t.inquiry.modalTitle}
              </h3>
              <p className="mt-1 text-xs sm:text-sm text-[#94A8BC] leading-relaxed">
                {t.inquiry.modalSubtitle}
              </p>
            </div>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label={t.actions.close}
            className="isonil-icon-btn min-h-[44px] min-w-[44px] -me-2 -mt-1 rounded-xl text-[#CBD5E1] hover:bg-[#1B2D47] hover:text-white flex items-center justify-center shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#94A8BC] cursor-pointer"
          >
            <X className="w-5 h-5" strokeWidth={1.75} />
          </button>
        </div>

        {/* Topic Selector */}
        <div className="mt-5 pt-4 border-t border-[#23354F]">
          <p className="text-xs font-medium text-[#CBD5E1] mb-2.5">{t.inquiry.topicLabel}</p>
          <div className="grid grid-cols-2 gap-2" role="group" aria-label={t.inquiry.topicLabel}>
            {TOPIC_KEYS.map((key) => {
              const selected = topic === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTopic(key)}
                  aria-pressed={selected}
                  className={`isonil-tab-btn min-h-[44px] px-3 py-2 rounded-xl text-xs font-medium text-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#94A8BC] cursor-pointer ${
                    selected
                      ? 'bg-[#1B2D47] border border-[#354F73] text-[#FFFFFF]'
                      : 'isonil-glass-well border text-[#94A8BC] hover:text-white hover:border-[#354F73]'
                  }`}
                >
                  {t.inquiry.topics[key]}
                </button>
              );
            })}
          </div>
        </div>

        {/* Structured B2B Fields */}
        <div className="mt-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="isonil-inq-name"
                className="block text-xs font-medium text-[#CBD5E1] mb-1.5"
              >
                {t.inquiry.nameLabel}
              </label>
              <input
                id="isonil-inq-name"
                type="text"
                autoComplete="name"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                placeholder={t.inquiry.namePlaceholder}
                className="isonil-glass-well w-full min-h-[44px] px-3.5 py-2 rounded-xl border focus:border-[#3D5A82] focus:outline-none text-base sm:text-sm text-[#F8FAFC] placeholder:text-[#6B8299] transition-colors"
              />
            </div>

            <div>
              <label
                htmlFor="isonil-inq-company"
                className="block text-xs font-medium text-[#CBD5E1] mb-1.5"
              >
                {t.inquiry.companyLabel}
              </label>
              <input
                id="isonil-inq-company"
                type="text"
                autoComplete="organization"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder={t.inquiry.companyPlaceholder}
                className="isonil-glass-well w-full min-h-[44px] px-3.5 py-2 rounded-xl border focus:border-[#3D5A82] focus:outline-none text-base sm:text-sm text-[#F8FAFC] placeholder:text-[#6B8299] transition-colors"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="isonil-inq-details"
              className="block text-xs font-medium text-[#CBD5E1] mb-1.5"
            >
              {t.inquiry.detailsLabel}
            </label>
            <textarea
              id="isonil-inq-details"
              rows={3}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder={t.inquiry.detailsPlaceholder}
              className="isonil-glass-well w-full px-3.5 py-2.5 rounded-xl border focus:border-[#3D5A82] focus:outline-none text-base sm:text-sm text-[#F8FAFC] placeholder:text-[#6B8299] leading-relaxed resize-none transition-colors"
            />
          </div>
        </div>

        {/* Direct Dispatch Actions */}
        <div className="mt-5 pt-4 border-t border-[#23354F] space-y-2.5">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`isonil-btn isonil-glass-tile w-full min-h-[48px] px-4 py-2.5 rounded-xl border text-[#FFFFFF] text-sm font-semibold ${
              isRtl ? '' : 'tracking-[0.01em]'
            } flex items-center justify-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#94A8BC]`}
          >
            <WhatsAppIcon className="isonil-btn-icon w-[18px] h-[18px] text-[#25D366] shrink-0" />
            <span>{t.inquiry.sendWhatsapp}</span>
          </a>

          <div className="grid grid-cols-2 gap-2.5">
            <a
              href={emailUrl}
              className="isonil-btn isonil-glass-tile group min-h-[46px] px-3 py-2 rounded-xl border text-[#F1F5F9] hover:text-white text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#94A8BC]"
            >
              <Mail className="isonil-btn-icon w-4 h-4 text-[#3B82F6] shrink-0" strokeWidth={1.75} />
              <span className="truncate">{t.inquiry.sendEmail}</span>
            </a>

            <button
              type="button"
              onClick={() => onCopyMessage(formattedMessage)}
              className="isonil-btn isonil-glass-tile group min-h-[46px] px-3 py-2 rounded-xl border text-[#F1F5F9] hover:text-white text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#94A8BC] cursor-pointer"
            >
              {messageCopied ? (
                <>
                  <Check className="isonil-check-pop w-4 h-4 text-[#FFFFFF] shrink-0" strokeWidth={1.75} />
                  <span className="text-[#FFFFFF] truncate">{t.actions.copied}</span>
                </>
              ) : (
                <>
                  <Copy className="isonil-btn-icon w-4 h-4 text-[#E2E8F0] group-hover:text-white shrink-0" strokeWidth={1.75} />
                  <span className="truncate">{t.inquiry.copyMessage}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
