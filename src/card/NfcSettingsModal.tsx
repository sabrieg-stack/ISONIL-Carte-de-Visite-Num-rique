import { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  Download,
  Info,
  Nfc,
  RefreshCw,
  UserPlus,
  X,
} from 'lucide-react';
import { ISONIL_CONTACT } from './constants';
import { evaluateNfcReadiness } from './nfc';
import { buildPermanentQrMatrix, downloadPermanentQrPng } from './qrUtils';
import type { CardTranslation } from './translations';
import { useModalSheet } from './useModalSheet';

interface NfcSettingsModalProps {
  isOpen: boolean;
  t: CardTranslation;
  urlCopied: boolean;
  onClose: () => void;
  onCopyNfcUrl: () => void;
  onDownloadVCard: () => void;
  onNotify: (message: string) => void;
}

export function NfcSettingsModal({
  isOpen,
  t,
  urlCopied,
  onClose,
  onCopyNfcUrl,
  onDownloadVCard,
  onNotify,
}: NfcSettingsModalProps) {
  const [isDownloadingQr, setIsDownloadingQr] = useState(false);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  const readiness = useMemo(() => evaluateNfcReadiness(), []);
  const qrMatrix = useMemo(() => buildPermanentQrMatrix(), []);

  const { sheetTouchHandlers } = useModalSheet({
    isOpen,
    onClose,
    dialogRef,
    initialFocusRef: closeButtonRef,
  });

  if (!isOpen) return null;

  const handleDownloadQrPng = async () => {
    if (isDownloadingQr) return;
    setIsDownloadingQr(true);
    try {
      await downloadPermanentQrPng('ISONIL-NFC-Card-QR.png');
      onNotify(t.toasts.qrDownloaded);
    } catch {
      onNotify(t.toasts.qrDownloadError);
    } finally {
      setIsDownloadingQr(false);
    }
  };

  const checklistItems = [
    { key: 'url', ok: readiness.checks.permanentHttpsUrl, label: t.nfc.checkPermanentUrl },
    { key: 'ntag', ok: readiness.checks.ntagMemoryCompatible, label: t.nfc.checkNtagFit },
    { key: 'qr', ok: readiness.checks.qrLinkSynced, label: t.nfc.checkQrSync },
    { key: 'vcf', ok: readiness.checks.vcardComplete, label: t.nfc.checkVcardReady },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="isonil-nfc-modal-title"
      className="isonil-backdrop-enter fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#040B14]/78 backdrop-blur-md p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        {...sheetTouchHandlers}
        className="isonil-sheet-enter isonil-glass-sheet overscroll-contain w-full sm:max-w-xl text-[#F8FAFC] rounded-t-3xl sm:rounded-2xl border p-5 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] max-h-[92dvh] overflow-y-auto"
        onClick={(event) => event.stopPropagation()}
      >
        <div
          className="sm:hidden w-10 h-1.5 bg-[#CBD5E1]/35 rounded-full mx-auto mb-4"
          aria-hidden="true"
        />

        {/* Modal Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div
              aria-hidden="true"
              className="isonil-icon-box w-10 h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5"
            >
              <Nfc className="w-5 h-5" strokeWidth={1.75} />
            </div>
            <div className="min-w-0">
              <h3 id="isonil-nfc-modal-title" className="text-lg font-semibold text-[#F8FAFC] leading-snug">
                {t.nfc.modalTitle}
              </h3>
              <p className="mt-1 text-xs sm:text-sm text-[#94A8BC] leading-relaxed">
                {t.nfc.modalSubtitle}
              </p>
              <p className="mt-1 text-xs text-[#94A8BC]">{t.nfc.managementScopeNote}</p>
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

        {/* Readiness Status Summary (Icon + Text Label — never color-only) */}
        <section className="mt-5 pt-4 border-t border-[#23354F]">
          <div className="isonil-glass-well flex flex-wrap items-center justify-between gap-3 py-3 px-4 rounded-xl border">
            <div>
              <p className="text-xs text-[#94A8BC]">{t.nfc.statusLabel}</p>
              <p className="mt-0.5 text-sm sm:text-base font-semibold text-[#F8FAFC] flex items-center gap-2">
                {readiness.isReady ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-[#E2E8F0] shrink-0" strokeWidth={1.75} />
                    <span>{t.nfc.statusReady}</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-4 h-4 text-[#E2E8F0] shrink-0" strokeWidth={1.75} />
                    <span>{t.nfc.statusIncomplete}</span>
                  </>
                )}
              </p>
            </div>

            <div className="text-xs font-mono tabular-nums text-[#E2E8F0]">
              {readiness.metrics.totalTlvBytes} {t.nfc.bytesUnit}
            </div>
          </div>

          {/* 4-point technical verification checklist */}
          <ul className="mt-3 space-y-2" aria-label={t.nfc.checklistTitle}>
            {checklistItems.map((item) => (
              <li key={item.key} className="flex items-start gap-2.5 text-xs sm:text-sm text-[#E2E8F0]">
                {item.ok ? (
                  <CheckCircle2 className="w-4 h-4 text-[#E2E8F0] mt-0.5 shrink-0" strokeWidth={1.75} />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-[#94A8BC] mt-0.5 shrink-0" strokeWidth={1.75} />
                )}
                <span>{item.label}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* Fixed Permanent NFC URL + Copy Button */}
        <section className="mt-5 pt-5 border-t border-[#23354F]">
          <h4 className="text-xs font-semibold text-[#CBD5E1]">{t.nfc.permanentUrlTitle}</h4>
          <p className="mt-1 text-xs sm:text-sm text-[#94A8BC] leading-relaxed">
            {t.nfc.permanentUrlHint}
          </p>

          <div className="isonil-glass-well mt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl border">
            <span
              dir="ltr"
              className="ltr-isolate font-mono text-xs sm:text-sm font-semibold text-[#E2E8F0] break-all"
            >
              {ISONIL_CONTACT.cardCanonicalUrl}
            </span>
            <button
              type="button"
              onClick={onCopyNfcUrl}
              className="isonil-btn isonil-glass-tile min-h-[44px] px-4 py-2 rounded-xl border text-[#F8FAFC] hover:text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#94A8BC] cursor-pointer"
            >
              {urlCopied ? (
                <>
                  <Check className="isonil-check-pop w-4 h-4 text-[#FFFFFF] shrink-0" strokeWidth={1.75} />
                  <span className="text-[#FFFFFF]">{t.actions.copied}</span>
                </>
              ) : (
                <>
                  <Copy className="isonil-btn-icon w-4 h-4 text-[#E2E8F0] shrink-0" strokeWidth={1.75} />
                  <span>{t.nfc.copyNfcLink}</span>
                </>
              )}
            </button>
          </div>
        </section>

        {/* NTAG213 / NTAG215 Technical Compatibility */}
        <section className="mt-5 pt-5 border-t border-[#23354F]">
          <div className="flex items-center gap-2">
            <Cpu className="w-4 h-4 text-[#E2E8F0] shrink-0" strokeWidth={1.75} />
            <h4 className="text-xs font-semibold text-[#CBD5E1]">{t.nfc.chipCompatibilityTitle}</h4>
          </div>

          <dl className="mt-3 divide-y divide-[#23354F] text-xs sm:text-sm">
            <div className="py-2.5 flex items-center justify-between gap-3">
              <dt className="text-[#94A8BC]">{t.nfc.recordTypeLabel}</dt>
              <dd className="font-medium text-[#F8FAFC] text-end">{t.nfc.recordTypeValue}</dd>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-3">
              <dt className="text-[#94A8BC]">{t.nfc.payloadSizeLabel}</dt>
              <dd className="font-mono tabular-nums text-[#E2E8F0] font-medium">
                {readiness.metrics.totalTlvBytes} {t.nfc.bytesUnit}
              </dd>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-3">
              <dt className="text-[#94A8BC]">{t.nfc.ntag213Label}</dt>
              <dd className="font-medium text-[#F8FAFC] inline-flex items-center gap-1.5">
                {readiness.metrics.fitsNtag213 ? (
                  <>
                    <Check strokeWidth={1.75} className="w-3.5 h-3.5 text-[#E2E8F0]" />
                    <span>{t.nfc.compatibleLabel}</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle strokeWidth={1.75} className="w-3.5 h-3.5 text-[#94A8BC]" />
                    <span>{t.nfc.exceedsLabel}</span>
                  </>
                )}
              </dd>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-3">
              <dt className="text-[#94A8BC]">{t.nfc.ntag215Label}</dt>
              <dd className="font-medium text-[#F8FAFC] inline-flex items-center gap-1.5">
                {readiness.metrics.fitsNtag215 ? (
                  <>
                    <Check strokeWidth={1.75} className="w-3.5 h-3.5 text-[#E2E8F0]" />
                    <span>{t.nfc.compatibleLabel}</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle strokeWidth={1.75} className="w-3.5 h-3.5 text-[#94A8BC]" />
                    <span>{t.nfc.exceedsLabel}</span>
                  </>
                )}
              </dd>
            </div>
          </dl>
        </section>

        {/* Synced QR Code & vCard Contact Export */}
        <section className="mt-5 pt-5 border-t border-[#23354F]">
          <h4 className="text-xs font-semibold text-[#CBD5E1]">{t.nfc.qrAndVcardTitle}</h4>
          <p className="mt-1 text-xs sm:text-sm text-[#94A8BC] leading-relaxed">
            {t.nfc.qrAndVcardSubtitle}
          </p>

          <div className="mt-4 flex flex-col sm:flex-row items-center gap-4">
            <div className="w-28 h-28 bg-[#0B192C] rounded-xl border border-[#23354F] p-2 shrink-0">
              <div className="qr-svg-container w-full h-full">
                <svg
                  role="img"
                  aria-label={t.aria.qrCodeImage}
                  viewBox={`0 0 ${qrMatrix.viewBoxSize} ${qrMatrix.viewBoxSize}`}
                  xmlns="http://www.w3.org/2000/svg"
                  shapeRendering="crispEdges"
                >
                  <path d={qrMatrix.pathData} fill="#E2E8F0" />
                </svg>
              </div>
            </div>

            <div className="w-full flex-1 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onDownloadVCard}
                className="isonil-btn isonil-glass-tile group w-full min-h-[46px] px-4 py-2.5 rounded-xl border text-[#F1F5F9] hover:text-white text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#94A8BC] cursor-pointer"
              >
                <UserPlus className="isonil-btn-icon w-4 h-4 text-[#E2E8F0] group-hover:text-white shrink-0" strokeWidth={1.75} />
                <span>{t.nfc.downloadVcard}</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadQrPng}
                disabled={isDownloadingQr}
                className="isonil-btn isonil-glass-tile group w-full min-h-[46px] px-4 py-2.5 rounded-xl border text-[#F1F5F9] hover:text-white text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#94A8BC] cursor-pointer"
              >
                <Download className="isonil-btn-icon w-4 h-4 text-[#E2E8F0] group-hover:text-white shrink-0" strokeWidth={1.75} />
                <span>{t.actions.downloadQr}</span>
              </button>
            </div>
          </div>
        </section>

        {/* Dynamic Updates + No External Service + Honest Hardware Writer Disclosure */}
        <section className="mt-5 pt-5 border-t border-[#23354F] space-y-4">
          <div className="flex items-start gap-2.5">
            <RefreshCw className="w-4 h-4 text-[#E2E8F0] mt-0.5 shrink-0" strokeWidth={1.75} />
            <div>
              <h4 className="text-sm font-semibold text-[#F8FAFC]">{t.nfc.dynamicUpdateTitle}</h4>
              <p className="mt-1 text-xs sm:text-sm text-[#94A8BC] leading-relaxed">
                {t.nfc.dynamicUpdateText}
              </p>
              <p className="mt-1.5 text-xs text-[#CBD5E1] leading-relaxed">
                {t.nfc.noDependencyNote}
              </p>
            </div>
          </div>

          <div className="isonil-glass-well p-3.5 rounded-xl border flex items-start gap-2.5">
            <Info className="w-4 h-4 text-[#E2E8F0] mt-0.5 shrink-0" strokeWidth={1.75} />
            <div>
              <h4 className="text-xs sm:text-sm font-semibold text-[#F8FAFC]">
                {t.nfc.hardwareNoticeTitle}
              </h4>
              <p className="mt-1 text-xs text-[#94A8BC] leading-relaxed">
                {t.nfc.hardwareNoticeText}
              </p>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-semibold text-[#CBD5E1]">{t.nfc.stepsTitle}</h4>
            <ol className="mt-2 space-y-1.5 text-xs sm:text-sm text-[#E2E8F0] list-decimal list-inside">
              <li>{t.nfc.step1}</li>
              <li>{t.nfc.step2}</li>
              <li>{t.nfc.step3}</li>
            </ol>
          </div>
        </section>
      </div>
    </div>
  );
}
