"use client";

import { useEffect, useState } from "react";
import QRCode from "react-qr-code";
import { Check, Copy } from "lucide-react";
import createAxiosClient from "@/app/hooks/axiosClient";

/** MTN MoMo Pay to a merchant code: *182*8*1*<code># */
export const merchantUssd = (code: string) => `*182*8*1*${code}#`;

/** Scanning it with a phone camera opens the dialer with the code ready (# must be encoded) */
const dialerLink = (ussd: string) => `tel:${ussd.replace(/#/g, "%23")}`;

/** Food Bundles' merchant code (from the MVend wallet), or null while there is none */
export function useMerchantCode() {
  const [code, setCode] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    createAxiosClient()
      .get("/payments/merchant-code")
      .then((res) => alive && setCode(res.data?.data?.merchantCode ?? null))
      .catch(() => alive && setCode(null));
    return () => {
      alive = false;
    };
  }, []);
  return code;
}

/**
 * Pay Food Bundles with MoMo Pay: the USSD to dial (*182*8*1*<code>#) and a QR
 * code that opens the phone's dialer with it. `tone="dark"` sits on the green card.
 */
export function MerchantPayQr({
  code,
  amount,
  tone = "light",
  size = 112,
  qrOnly = false,
}: {
  code: string;
  /** Amount to pay, said next to the code (the payer types it after dialing) */
  amount?: number;
  tone?: "light" | "dark";
  size?: number;
  /** Just the QR code, where the code and USSD are already written next to it */
  qrOnly?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const ussd = merchantUssd(code);
  const dark = tone === "dark";

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(ussd);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* the code stays visible to copy by hand */
    }
  };

  if (qrOnly) {
    return (
      <div className="w-fit rounded-xl bg-white p-2" aria-label={`QR code to dial ${ussd}`}>
        <QRCode value={dialerLink(ussd)} size={size} />
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-4">
      <div className="rounded-xl bg-white p-2" aria-label={`QR code to dial ${ussd}`}>
        <QRCode value={dialerLink(ussd)} size={size} />
      </div>
      <div className="flex min-w-0 flex-col gap-1.5">
        <span className={`text-[12px] font-bold uppercase tracking-wide ${dark ? "text-[#C9DCD0]" : "text-[#4A6358]"}`}>
          Dial on your phone
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={dialerLink(ussd)}
            className={`font-mono text-[22px] font-bold tracking-wide no-underline ${dark ? "text-white" : "text-[#0B2E1F]"}`}
          >
            {ussd}
          </a>
          <button
            type="button"
            onClick={copy}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-semibold ${
              dark ? "bg-white/10 text-white hover:bg-white/20" : "bg-[#EEF3EF] text-[#0B2E1F] hover:bg-[#DCE6DF]"
            }`}
            aria-label="Copy the USSD code"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />} {copied ? "Copied" : "Copy"}
          </button>
        </div>
        <span className={`text-[13px] ${dark ? "text-[#C9DCD0]" : "text-[#4A6358]"}`}>
          {amount ? `Enter ${Math.round(amount).toLocaleString()} RWF, then your MoMo PIN. ` : "Enter the amount, then your MoMo PIN. "}
          Or scan the QR code with the phone camera.
        </span>
      </div>
    </div>
  );
}
