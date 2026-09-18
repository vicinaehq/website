"use client";

import { siteConfig, installCommand } from "@/data/landing";
import { motion } from "framer-motion";
import Image from "next/image";
import { useState, useEffect } from "react";

type Platform = "linux" | "macos" | "windows";

const releaseDownloadBase =
  "https://github.com/vicinaehq/vicinae/releases/latest/download";
const dmgDownloadUrl = `${releaseDownloadBase}/Vicinae.dmg`;
const windowsInstallerUrl = `${releaseDownloadBase}/vicinae-x64-setup.exe`;
const windowsPortableUrl = `${releaseDownloadBase}/vicinae-x64-portable.zip`;

const heroImages: Record<
  Platform,
  { src: string; alt: string; width: number; height: number }
> = {
  linux: {
    src: "/images/hero-screenshot.png",
    alt: "Vicinae launcher on Linux",
    width: 1249,
    height: 784,
  },
  macos: {
    src: "/images/main-macos.png",
    alt: "Vicinae launcher on macOS",
    width: 1604,
    height: 1044,
  },
  windows: {
    src: "/images/main-windows.png",
    alt: "Vicinae launcher on Windows",
    width: 1284,
    height: 837,
  },
};

function TuxIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12.504 0c-.155 0-.315.008-.48.021-4.226.333-3.105 4.807-3.17 6.298-.076 1.092-.3 1.953-1.05 3.02-.885 1.051-2.127 2.75-2.716 4.521-.278.832-.41 1.684-.287 2.489a.424.424 0 00-.11.135c-.26.268-.45.6-.663.839-.199.199-.485.267-.797.4-.313.136-.658.269-.864.68-.09.189-.136.394-.132.602 0 .199.027.4.055.536.058.399.116.728.04.97-.249.68-.28 1.145-.106 1.484.174.334.535.47.94.601.81.2 1.91.135 2.774.6.926.466 1.866.67 2.616.47.526-.116.97-.464 1.208-.946.587-.003 1.23-.269 2.26-.334.699-.058 1.574.267 2.577.2.025.134.063.198.114.333l.003.003c.391.778 1.113 1.132 1.884 1.071.771-.06 1.592-.536 2.257-1.306.631-.765 1.683-1.084 2.378-1.503.348-.199.629-.469.649-.853.023-.4-.2-.811-.714-1.376v-.097l-.003-.003c-.17-.2-.25-.535-.338-.926-.085-.401-.182-.786-.492-1.046h-.003c-.059-.054-.123-.067-.188-.135a.357.357 0 00-.19-.064c.431-1.278.264-2.55-.173-3.694-.533-1.41-1.465-2.638-2.175-3.483-.796-1.005-1.576-1.957-1.56-3.368.026-2.152.236-6.133-3.544-6.139zm.529 3.405h.013c.213 0 .396.062.584.198.19.135.33.332.438.533.105.259.158.459.166.724 0-.02.006-.04.006-.06v.105a.086.086 0 01-.004-.021l-.004-.024a1.807 1.807 0 01-.15.706.953.953 0 01-.213.335.71.71 0 00-.088-.042c-.104-.045-.198-.064-.284-.133a1.312 1.312 0 00-.22-.066c.05-.06.146-.133.183-.198.053-.128.082-.264.088-.402v-.02a1.21 1.21 0 00-.061-.4c-.045-.134-.101-.2-.183-.333-.084-.066-.167-.132-.267-.132h-.016c-.093 0-.176.03-.262.132a.8.8 0 00-.205.334 1.18 1.18 0 00-.09.4v.019c.002.089.008.179.02.267-.193-.067-.438-.135-.607-.202a1.635 1.635 0 01-.018-.2v-.02a1.772 1.772 0 01.15-.768c.082-.22.232-.406.43-.533a.985.985 0 01.594-.2zm-2.962.059h.036c.142 0 .27.048.399.135.146.129.264.288.344.465.09.199.14.4.153.667v.004c.007.134.006.2-.002.266v.08c-.03.007-.056.018-.083.024-.152.055-.274.135-.393.2.012-.09.013-.18.003-.267v-.015c-.012-.133-.04-.2-.082-.333a.613.613 0 00-.166-.267.248.248 0 00-.183-.064h-.021c-.071.006-.13.04-.186.132a.552.552 0 00-.12.27.944.944 0 00-.023.33v.015c.012.135.037.2.08.334.046.134.098.2.166.268.01.009.02.018.034.024-.07.057-.117.07-.176.136a.304.304 0 01-.131.068 2.62 2.62 0 01-.275-.402 1.772 1.772 0 01-.155-.667 1.759 1.759 0 01.08-.668 1.43 1.43 0 01.283-.535c.128-.133.26-.2.418-.2zm1.37 1.706c.332 0 .733.065 1.216.399.293.2.523.269 1.052.468h.003c.255.136.405.266.478.399v-.131a.571.571 0 01.016.47c-.123.31-.516.643-1.063.842v.002c-.268.135-.501.333-.775.465-.276.135-.588.292-1.012.267a1.139 1.139 0 01-.448-.067 3.566 3.566 0 01-.322-.198c-.195-.135-.363-.332-.612-.465v-.005h-.005c-.4-.246-.616-.512-.686-.71-.07-.268-.005-.47.193-.6.224-.135.38-.271.483-.336.104-.074.143-.102.176-.131h.002v-.003c.169-.202.436-.47.839-.601.139-.036.294-.065.466-.065zm2.8 2.142c.358 1.417 1.196 3.475 1.735 4.473.286.534.855 1.659 1.102 3.024.156-.005.33.018.513.064.646-1.671-.546-3.467-1.089-3.966-.22-.2-.232-.335-.123-.335.59.534 1.365 1.572 1.646 2.757.13.535.16 1.104.021 1.67.067.028.135.06.205.067 1.032.534 1.413.938 1.23 1.537v-.043c-.06-.003-.12 0-.18 0h-.016c.151-.467-.182-.825-1.065-1.224-.915-.4-1.646-.336-1.77.465-.008.043-.013.066-.018.135-.068.023-.139.053-.209.064-.43.268-.662.669-.793 1.187-.13.533-.17 1.156-.205 1.869v.003c-.02.334-.17.838-.319 1.35-1.5 1.072-3.58 1.538-5.348.334a2.645 2.645 0 00-.402-.533 1.45 1.45 0 00-.275-.333c.182 0 .338-.03.465-.067a.615.615 0 00.314-.334c.108-.267 0-.697-.345-1.163-.345-.467-.931-.995-1.788-1.521-.63-.4-.986-.87-1.15-1.396-.165-.534-.143-1.085-.015-1.645.245-1.07.873-2.11 1.274-2.763.107-.065.037.135-.408.974-.396.751-1.14 2.497-.122 3.854a8.123 8.123 0 01.647-2.876c.564-1.278 1.743-3.504 1.836-5.268.048.036.217.135.289.202.218.133.38.333.59.465.21.201.477.335.876.335.039.003.075.006.11.006.412 0 .73-.134.997-.268.29-.134.52-.334.74-.4h.005c.467-.135.835-.402 1.044-.7zm2.185 8.958c.037.6.343 1.245.882 1.377.588.134 1.434-.333 1.791-.765l.211-.01c.315-.007.577.01.847.268l.003.003c.208.199.305.53.391.876.085.4.154.78.409 1.066.486.527.645.906.636 1.14l.003-.007v.018l-.003-.012c-.015.262-.185.396-.498.595-.63.401-1.746.712-2.457 1.57-.618.737-1.37 1.14-2.036 1.191-.664.053-1.237-.2-1.574-.898l-.005-.003c-.21-.4-.12-1.025.056-1.69.176-.668.428-1.344.463-1.897.037-.714.076-1.335.195-1.814.12-.465.308-.797.641-.984l.045-.022zm-10.814.049h.01c.053 0 .105.005.157.014.376.055.706.333 1.023.752l.91 1.664.003.003c.243.533.754 1.064 1.189 1.637.434.598.77 1.131.729 1.57v.006c-.057.744-.48 1.148-1.125 1.294-.645.135-1.52.002-2.395-.464-.968-.536-2.118-.469-2.857-.602-.369-.066-.61-.2-.723-.4-.11-.2-.113-.602.123-1.23v-.004l.002-.003c.117-.334.03-.752-.027-1.118-.055-.401-.083-.71.043-.94.16-.334.396-.4.69-.533.294-.135.64-.202.915-.47h.002v-.002c.256-.268.445-.601.668-.838.19-.201.38-.336.663-.336zm7.159-9.074c-.435.201-.945.535-1.488.535-.542 0-.97-.267-1.28-.466-.154-.134-.28-.268-.373-.335-.164-.134-.144-.333-.074-.333.109.016.129.134.199.2.096.066.215.2.36.333.292.2.68.467 1.167.467.485 0 1.053-.267 1.398-.466.195-.135.445-.334.648-.467.156-.136.149-.267.279-.267.128.016.034.134-.147.332a8.097 8.097 0 01-.69.468zm-1.082-1.583V5.64c-.006-.02.013-.042.029-.05.074-.043.18-.027.26.004.063 0 .16.067.15.135-.006.049-.085.066-.135.066-.055 0-.092-.043-.141-.068-.052-.018-.146-.008-.163-.065zm-.551 0c-.02.058-.113.049-.166.066-.047.025-.086.068-.14.068-.05 0-.13-.02-.136-.068-.01-.066.088-.133.15-.133.08-.031.184-.047.259-.005.019.009.036.03.03.05v.02h.003z" />
    </svg>
  );
}

function WindowsIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
      <path d="M0 0h11.408v11.408H0zm12.594 0H24v11.408H12.594zM0 12.594h11.408V24H0zm12.594 0H24V24H12.594z" />
    </svg>
  );
}

function AppleIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
      <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z" />
    </svg>
  );
}

function PlatformInstall({
  platform,
  setPlatform,
}: {
  platform: Platform;
  setPlatform: (platform: Platform) => void;
}) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    await navigator.clipboard.writeText(installCommand);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="w-full max-w-lg mx-auto">
      <div className="flex items-center justify-center gap-1 mb-3">
        {([
          { id: "linux" as Platform, label: "Linux", icon: <TuxIcon /> },
          { id: "macos" as Platform, label: "macOS", icon: <AppleIcon /> },
          { id: "windows" as Platform, label: "Windows", icon: <WindowsIcon /> },
        ]).map((p) => (
          <button
            key={p.id}
            onClick={() => setPlatform(p.id)}
            className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs transition-all cursor-pointer ${
              platform === p.id
                ? "bg-sand-500 text-ink-900 font-medium"
                : "text-stone-500 hover:text-stone-300 hover:bg-ink-700/50"
            }`}
          >
            {p.icon}
            {p.label}
          </button>
        ))}
      </div>

      {platform === "linux" ? (
        <div className="space-y-3">
          <button
            onClick={copy}
            className="group w-full inline-flex items-center justify-center gap-3 rounded-lg border border-sand-700/10 bg-ink-800/50 px-4 py-3 font-mono text-sm transition-all hover:border-sand-600/20 hover:bg-ink-700/50 cursor-copy"
          >
            <span className="text-sand-500 select-none">$</span>
            <code className="text-stone-400">{installCommand}</code>
            <span className="text-stone-600 group-hover:text-sand-500 transition-colors ml-auto">
              {copied ? (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              ) : (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
                  <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
                </svg>
              )}
            </span>
          </button>
          <p className="text-xs text-stone-600 text-center">
            <a
              href="https://docs.vicinae.com/install/linux#package-repositories"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-stone-400 transition-colors"
            >
              Other installation methods
            </a>
          </p>
        </div>
      ) : platform === "macos" ? (
        <div className="space-y-3">
          <a
            href={dmgDownloadUrl}
            className="group w-full inline-flex items-center justify-center gap-2.5 rounded-lg border border-sand-700/10 bg-ink-800/50 px-4 py-3 text-sm transition-all hover:border-sand-600/20 hover:bg-ink-700/50"
          >
            <span className="text-sand-500">
              <AppleIcon />
            </span>
            <span className="text-stone-300">Download for macOS</span>
            <span className="text-stone-600 text-xs">.dmg</span>
            <span className="text-stone-600 group-hover:text-sand-500 transition-colors ml-auto">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" x2="12" y1="15" y2="3" />
              </svg>
            </span>
          </a>
          <p className="text-xs text-stone-600 text-center">
            <a
              href="https://github.com/vicinaehq/vicinae/releases/latest"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-stone-400 transition-colors"
            >
              All releases
            </a>
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <a
            href={windowsInstallerUrl}
            className="group w-full inline-flex items-center justify-center gap-2.5 rounded-lg border border-sand-700/10 bg-ink-800/50 px-4 py-3 text-sm transition-all hover:border-sand-600/20 hover:bg-ink-700/50"
          >
            <span className="text-sand-500">
              <WindowsIcon />
            </span>
            <span className="text-stone-300">Download for Windows</span>
            <span className="text-stone-600 text-xs">.exe</span>
            <span className="text-stone-600 group-hover:text-sand-500 transition-colors ml-auto">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" x2="12" y1="15" y2="3" />
              </svg>
            </span>
          </a>
          <p className="text-xs text-stone-600 text-center">
            <a
              href={windowsPortableUrl}
              className="hover:text-stone-400 transition-colors"
            >
              Portable .zip
            </a>
            <span className="mx-2">·</span>
            <a
              href="https://github.com/vicinaehq/vicinae/releases/latest"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-stone-400 transition-colors"
            >
              All releases
            </a>
          </p>
        </div>
      )}
    </div>
  );
}

export function Hero() {
  const [platform, setPlatform] = useState<Platform>("linux");

  useEffect(() => {
    // navigator is unavailable during SSR, so platform detection has to run
    // after hydration rather than in the initial state.
    const ua = navigator.userAgent;
    if (/Mac/i.test(ua)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPlatform("macos");
    } else if (/Win/i.test(ua)) {
      setPlatform("windows");
    }
  }, []);

  const heroImage = heroImages[platform];

  return (
    <section className="relative pt-24 pb-12 sm:pt-32 sm:pb-16 overflow-hidden">
      <div className="absolute inset-0 -z-10">
        <div
          className="absolute top-[15%] left-1/2 -translate-x-1/2 w-[800px] h-[500px] rounded-full blur-[120px] opacity-60"
          style={{
            background:
              "radial-gradient(ellipse, rgba(184,160,124,0.08) 0%, rgba(184,160,124,0.03) 50%, transparent 70%)",
          }}
        />
      </div>

      <div className="mx-auto max-w-3xl px-4 sm:px-6 text-center">
        <motion.h1
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          className="text-5xl sm:text-6xl lg:text-7xl tracking-tight text-stone-100"
        >
          {siteConfig.name}
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.08 }}
          className="mt-3 text-lg sm:text-xl text-sand-400"
        >
          {siteConfig.tagline}
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.16 }}
          className="mt-7"
        >
          <PlatformInstall platform={platform} setPlatform={setPlatform} />
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.4 }}
        className="mt-10 sm:mt-14 mx-auto max-w-3xl px-4 sm:px-6"
      >
        <div
          className="relative transition-[aspect-ratio] duration-300"
          style={{ aspectRatio: `${heroImage.width} / ${heroImage.height}` }}
        >
          <div className="absolute inset-0 -z-10 scale-110">
            <div className="absolute inset-[10%] bg-sand-400/[0.04] rounded-full blur-[80px]" />
          </div>
          {(Object.keys(heroImages) as Platform[]).map((id) => {
            const image = heroImages[id];
            const active = id === platform;
            return (
              <Image
                key={id}
                src={image.src}
                alt={image.alt}
                fill
                className={`object-contain rounded-xl transition-opacity duration-300 ${
                  active ? "opacity-100" : "opacity-0"
                }`}
                aria-hidden={!active}
                priority={id === "linux"}
                quality={95}
              />
            );
          })}
        </div>
      </motion.div>
    </section>
  );
}
