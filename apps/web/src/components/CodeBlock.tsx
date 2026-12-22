import { useState } from "react";
import { Check, Copy } from "lucide-react";

interface CodeBlockProps {
  code: string;
  label?: string;
}

export function CodeBlock({ code, label }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="overflow-hidden rounded-xl border border-[#e7e4dc] bg-[#171614]">
      <div className="flex items-center justify-between border-b border-[#e7e4dc] bg-[#faf9f6] px-4 py-2">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#5d5b55]">
          {label || "snippet"}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#d6d2c7] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#171614] transition hover:border-[#171614]"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-[#15803d]" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" />
              Copy
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-[#f6f4ef]">
        <code>{code}</code>
      </pre>
    </div>
  );
}
