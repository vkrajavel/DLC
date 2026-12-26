import { useState } from 'react';
import { Download, PlusSquare, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { soundEngine } from '../engine/soundEngine';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'panel';
  onInstalled?: () => void;
}

export function PWAInstallButton({
  variant = 'compact',
  onInstalled,
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleInstallClick = async () => {
    soundEngine.playClick();
    if (isInstallable) {
      const accepted = await install();
      if (accepted) {
        onInstalled?.();
      }
      return;
    }
    if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  if (!isInstallable && !isIOS) {
    return null;
  }

  const label = isInstallable ? 'Install App' : 'Install';

  return (
    <>
      <button
        type="button"
        onClick={handleInstallClick}
        className={
          variant === 'panel'
            ? 'flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-md border border-[#d99b26]/65 bg-[#d99b26]/15 text-[#f2c464] hover:bg-[#d99b26]/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer'
            : 'flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-[#0e131b]/92 border border-[#d99b26]/60 text-[#f2c464] hover:bg-[#1a2230] hover:border-[#d99b26] transition-colors whitespace-nowrap shrink-0 cursor-pointer'
        }
      >
        <Download className="w-3.5 h-3.5" />
        <span>{label}</span>
      </button>

      {showIOSGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Install DTL on iPhone or iPad"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#070a0f]/82 p-4"
        >
          <div className="w-full max-w-sm rounded-xl border border-white/14 bg-[#0f141c] p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="dtl-display text-base font-semibold text-[#f2efe9]">
                  Install DTL – Daily to Life
                </h3>
                <p className="mt-1 text-xs text-white/60">
                  Add DTL to your home screen for fullscreen landscape play.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="Close install instructions"
                className="p-1 text-white/60 hover:text-white rounded-md hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <ol className="mt-4 space-y-3 text-xs text-white/80">
              <li className="flex items-center gap-2.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#d99b26]/15 text-[#f2c464]">
                  <Share className="w-3.5 h-3.5" />
                </span>
                <span>
                  Tap the <strong className="text-[#f2efe9]">Share</strong> button
                  in Safari.
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#d99b26]/15 text-[#f2c464]">
                  <PlusSquare className="w-3.5 h-3.5" />
                </span>
                <span>
                  Scroll down and tap{' '}
                  <strong className="text-[#f2efe9]">Add to Home Screen</strong>.
                </span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-5 w-full rounded-md bg-[#d99b26] py-2 text-xs font-semibold text-[#0a0d12] hover:bg-[#e5ab3c] transition-colors cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
