"use client";

import { useEffect, useState } from "react";
import { Download, Share, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function PwaInstallPrompt({ appName }: { appName: string }) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showIosHint, setShowIosHint] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;

    if (isStandalone) return;

    const dismissedAt = sessionStorage.getItem("gulzar_pwa_dismissed");
    if (dismissedAt) {
      setDismissed(true);
      return;
    }

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);

    const ua = window.navigator.userAgent.toLowerCase();
    const isIos = /iphone|ipad|ipod/.test(ua);
    const isSafari = /safari/.test(ua) && !/crios|fxios|edgios/.test(ua);
    if (isIos && isSafari) {
      const timer = window.setTimeout(() => setShowIosHint(true), 2500);
      return () => {
        window.clearTimeout(timer);
        window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      };
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
    };
  }, []);

  if (dismissed || (!deferredPrompt && !showIosHint)) {
    return null;
  }

  const handleDismiss = () => {
    sessionStorage.setItem("gulzar_pwa_dismissed", "1");
    setDismissed(true);
    setDeferredPrompt(null);
    setShowIosHint(false);
  };

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === "accepted") {
      setDeferredPrompt(null);
    }
  };

  return (
    <div className="fixed inset-x-3 bottom-20 z-50 mx-auto max-w-md md:bottom-5 md:left-auto md:right-5">
      <div className="flex items-center gap-3 rounded-2xl border border-[#0A66A6]/20 bg-white/95 p-3.5 shadow-[0_18px_45px_rgba(15,23,42,0.16)] backdrop-blur-xl">
        <img
          src="/gulzar-mark.png"
          alt={appName}
          className="h-11 w-11 shrink-0 rounded-xl border border-slate-200/80 bg-white object-contain p-1"
        />
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-bold text-[#141414]">Install {appName}</p>
          {deferredPrompt ? (
            <p className="text-[11px] leading-snug text-slate-600">
              Add to your home screen for full-screen app mode.
            </p>
          ) : (
            <p className="flex items-center gap-1 text-[11px] leading-snug text-slate-600">
              Tap <Share className="inline h-3.5 w-3.5 text-[#0A66A6]" /> then{" "}
              <span className="font-semibold text-[#141414]">Add to Home Screen</span>
            </p>
          )}
        </div>
        {deferredPrompt && (
          <button
            type="button"
            onClick={handleInstall}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-b from-[#1789D2] to-[#0A66A6] px-3 py-2 text-xs font-semibold text-white shadow-sm active:scale-95"
          >
            <Download className="h-3.5 w-3.5" />
            Install
          </button>
        )}
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss install prompt"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
