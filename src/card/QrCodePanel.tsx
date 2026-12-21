import { useCallback, useMemo, useRef, useState } from 'react';
import { Check, Copy, Download, Maximize2, X } from 'lucide-react';
import { ISONIL_CONTACT } from './constants';
import { buildPermanentQrMatrix, downloadPermanentQrPng } from './qrUtils';
import type { CardTranslation } from './translations';
import { useModalSheet } from './useModalSheet';

interface QrCodePanelProps {
  t: CardTranslation;
  langAnimClass?: string;
  onNotify: (message: string) => void;
  onCopyUrl: () => void;
  urlCopied: boolean;
}

export function QrCodePanel({
  t,
  langAnimClass = '',
  onNotify,
  onCopyUrl,
  urlCopied,
}: QrCodePanelProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  // Permanent QR code matrix — never mutates when language changes
  const qrMatrix = useMemo(() => buildPermanentQrMatrix(), []);
  const isRtl = t.dir === 'rtl';

  const handleCloseExpanded = useCallback(() => {
    setIsExpanded(false);
  }, []);

  const { sheetTouchHandlers } = useModalSheet({
    isOpen: isExpanded,
    onClose: handleCloseExpanded,
    dialogRef,
    initialFocusRef: closeButtonRef,
  });

  const handleDownloadPng = async () => {
    if (isDownloading) return;
    setIsDownloading(true);
    try {
      await downloadPermanentQrPng('ISONIL-Card-QR.png');
      onNotify(t.toasts.qrDownloaded);
    } catch {
      onNotify(t.toasts.qrDownloadError);
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <>
      <section
        aria-labelledby="isonil-qr-heading"
        className="isonil-glass-shell relative overflow-hidden flex flex-col rounded-2xl border p-5 sm:p-6 min-w-0"
      >
        <div className="relative z-10 flex flex-col items-center text-center">
          {/* Clean Gold Section Header */}
          <div className={`w-full flex items-center gap-3 mb-2.5 ${langAnimClass}`}>
            <span aria-hidden="true" className="isonil-gold-rule-start h-px flex-1" />
            <p
              className={`text-[#DFC57B] font-semibold shrink-0 ${
                isRtl ? 'text-xs' : 'text-[10.5px] uppercase tracking-[0.16em]'
              }`}
            >
              {t.sections.groupDigitalCard}
            </p>
            <span aria-hidden="true" className="isonil-gold-rule-end h-px flex-1" />
          </div>

          <h2
            id="isonil-qr-heading"
            className={`text-base font-semibold text-[#F8FAFC] tracking-tight ${langAnimClass}`}
          >
            {t.sections.qrTitle}
          </h2>
          <p className={`mt-1 text-xs text-[#9EB2C6] leading-relaxed max-w-[250px] ${langAnimClass}`}>
            {t.sections.qrSubtitle}
          </p>

          {/* Scannable Permanent QR Code in matching cyan #79C8E8 on deep #081322 */}
          <button
            type="button"
            onClick={() => setIsExpanded(true)}
            aria-haspopup="dialog"
            aria-label={`${t.actions.enlargeQr} — ${t.aria.qrCodeImage}`}
            className="isonil-qr-frame group relative mt-5 w-full max-w-[210px] sm:max-w-[220px] rounded-2xl bg-[#081322] border border-[#79C8E8]/45 hover:border-[#79C8E8]/85 p-3 shadow-[0_14px_30px_-18px_rgba(121,200,232,0.35)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#79C8E8] cursor-pointer"
          >
            <div className="w-full aspect-square">
              <div className="qr-svg-container w-full h-full">
                <svg
                  aria-hidden="true"
                  viewBox={`0 0 ${qrMatrix.viewBoxSize} ${qrMatrix.viewBoxSize}`}
                  xmlns="http://www.w3.org/2000/svg"
                  shapeRendering="crispEdges"
                >
                  <path
                    d={qrMatrix.pathData}
                    className="fill-[#79C8E8] group-hover:fill-[#9DD8F0] transition-colors duration-200"
                  />
                </svg>
              </div>
            </div>
            <span className="sr-only">{t.actions.enlargeQr}</span>
          </button>

          <p
            className={`mt-3 text-[#9EB2C6] select-none ${
              isRtl
                ? 'text-xs font-medium'
                : 'text-[10.5px] font-medium uppercase tracking-[0.2em]'
            } ${langAnimClass}`.trim()}
          >
            {t.sections.qrScanCaption}
          </p>

          {/* Subtle clean separator */}
          <div
            aria-hidden="true"
            className="my-4 w-full h-px bg-gradient-to-r from-transparent via-[#94B0CC]/20 to-transparent"
          />

          {/* Direct Permanent Link */}
          <div className={`w-full ${langAnimClass}`}>
            <p className="text-[11px] font-medium text-[#94A8BC] text-center mb-2">
              {t.sections.permanentLinkLabel}
            </p>
            <div className="isonil-glass-well w-full rounded-xl border px-3.5 py-2.5 text-center">
              <a
                href={ISONIL_CONTACT.cardCanonicalUrl}
                target="_blank"
                rel="noopener noreferrer"
                dir="ltr"
                className="ltr-isolate font-mono text-xs sm:text-[12.5px] font-medium text-[#79C8E8] hover:text-[#9DD8F0] transition-colors break-all"
              >
                {ISONIL_CONTACT.cardCanonicalUrl}
              </a>
            </div>
          </div>

          {/* Copy Link + Download QR PNG */}
          <div className={`mt-3 w-full grid grid-cols-2 gap-2.5 no-print ${langAnimClass}`}>
            <button
              type="button"
              onClick={onCopyUrl}
              aria-label={t.aria.copyCardUrl}
              className="isonil-btn isonil-glass-tile group min-w-0 min-h-[46px] px-2.5 sm:px-3 py-2 rounded-xl border text-[#F1F5F9] hover:text-white text-[11.5px] sm:text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#79C8E8] cursor-pointer"
            >
              {urlCopied ? (
                <>
                  <Check strokeWidth={1.9} className="isonil-check-pop w-4 h-4 text-[#25D366] shrink-0" />
                  <span className="text-[#25D366] truncate">{t.actions.copied}</span>
                </>
              ) : (
                <>
                  <Copy strokeWidth={1.7} className="isonil-btn-icon w-4 h-4 text-[#38BDF8] group-hover:text-[#79C8E8] shrink-0" />
                  <span className="truncate">{t.actions.copyLink}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownloadPng}
              disabled={isDownloading}
              aria-label={t.actions.downloadQr}
              className="isonil-btn isonil-glass-tile group min-w-0 min-h-[46px] px-2.5 sm:px-3 py-2 rounded-xl border text-[#F1F5F9] hover:text-white text-[11.5px] sm:text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#79C8E8] cursor-pointer"
            >
              <Download strokeWidth={1.7} className="isonil-btn-icon w-4 h-4 text-[#2DD4BF] group-hover:text-[#5EEAD4] shrink-0" />
              <span className="truncate">{t.actions.downloadQr}</span>
            </button>
          </div>

          {/* Quiet Enlarge Action */}
          <button
            type="button"
            onClick={() => setIsExpanded(true)}
            aria-haspopup="dialog"
            aria-label={t.actions.enlargeQr}
            className="mt-1.5 no-print min-h-[44px] px-3 rounded-lg text-xs font-medium text-[#94A8BC] hover:text-[#79C8E8] hover:bg-white/[0.04] inline-flex items-center justify-center gap-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#79C8E8] cursor-pointer"
          >
            <Maximize2 strokeWidth={1.65} className="w-3.5 h-3.5 text-[#79C8E8] shrink-0" />
            <span>{t.actions.enlargeQr}</span>
          </button>
        </div>
      </section>

      {/* Fullscreen High-Contrast Scan Modal */}
      {isExpanded && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="isonil-qr-modal-title"
          className="isonil-backdrop-enter fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#040B14]/80 backdrop-blur-md p-0 sm:p-4"
          onClick={handleCloseExpanded}
        >
          <div
            ref={dialogRef}
            {...sheetTouchHandlers}
            className="isonil-sheet-enter isonil-glass-sheet overscroll-contain w-full sm:max-w-sm max-h-[92dvh] overflow-y-auto rounded-t-3xl sm:rounded-2xl border p-5 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-center text-[#F8FAFC]"
            onClick={(event) => event.stopPropagation()}
          >
            <div
              className="sm:hidden w-10 h-1.5 bg-[#CBD5E1]/35 rounded-full mx-auto mb-4"
              aria-hidden="true"
            />

            <div className="flex items-center justify-between gap-3">
              <h3
                id="isonil-qr-modal-title"
                className="text-base font-semibold text-[#DFC57B] text-start"
              >
                {t.qrModal.title}
              </h3>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={handleCloseExpanded}
                aria-label={t.actions.close}
                className="isonil-icon-btn min-h-[44px] min-w-[44px] -me-2 rounded-xl text-[#CBD5E1] hover:bg-white/[0.08] hover:text-white flex items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#79C8E8] cursor-pointer"
              >
                <X strokeWidth={1.75} className="w-5 h-5" />
              </button>
            </div>

            <p className="mt-1 text-sm text-[#B6C7D8] text-start">{t.qrModal.subtitle}</p>

            <div className="mt-4 sm:mt-5 mx-auto w-full max-w-[268px] sm:max-w-[292px] rounded-2xl bg-[#081322] border border-[#79C8E8]/55 p-3.5 shadow-[0_14px_34px_-16px_rgba(121,200,232,0.35)]">
              <div className="w-full aspect-square">
                <div className="qr-svg-container w-full h-full">
                  <svg
                    role="img"
                    aria-label={t.aria.qrCodeImage}
                    viewBox={`0 0 ${qrMatrix.viewBoxSize} ${qrMatrix.viewBoxSize}`}
                    xmlns="http://www.w3.org/2000/svg"
                    shapeRendering="crispEdges"
                  >
                    <path d={qrMatrix.pathData} fill="#79C8E8" />
                  </svg>
                </div>
              </div>
            </div>

            <p
              className={`mt-3 text-[#9EB2C6] select-none ${
                isRtl
                  ? 'text-xs font-medium'
                  : 'text-[10.5px] font-medium uppercase tracking-[0.2em]'
              }`}
            >
              {t.sections.qrScanCaption}
            </p>

            <div className="mt-3">
              <p dir="ltr" className="ltr-isolate font-mono text-xs font-medium text-[#79C8E8] break-all">
                {ISONIL_CONTACT.cardCanonicalUrl}
              </p>
              <p className="mt-1.5 text-xs text-[#94A8BC]">{t.qrModal.scanHint}</p>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleDownloadPng}
                disabled={isDownloading}
                className="isonil-btn-primary min-h-[46px] px-3 py-2 rounded-xl border border-[#79C8E8]/55 hover:border-[#9DD8F0] bg-[#79C8E8]/18 hover:bg-[#79C8E8]/26 text-[#F8FAFC] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#79C8E8] cursor-pointer"
              >
                <Download strokeWidth={1.75} className="isonil-btn-icon w-4 h-4 text-[#79C8E8] shrink-0" />
                <span>{t.actions.downloadQr}</span>
              </button>
              <button
                type="button"
                onClick={handleCloseExpanded}
                className="isonil-btn isonil-glass-tile min-h-[46px] px-3 py-2 rounded-xl border text-[#F1F5F9] hover:text-white text-xs sm:text-sm font-medium whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#79C8E8] cursor-pointer"
              >
                {t.actions.close}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
