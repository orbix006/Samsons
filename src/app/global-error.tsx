"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center bg-[#FAF6EE] px-4 text-[#0C1629] antialiased">
        <div className="w-full max-w-md space-y-5 rounded-2xl border border-[#E2D5BC] bg-[#FFFDF9] p-8 text-center shadow-lg">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#6B4A32]">
            Service Recovery
          </p>
          <h1 className="font-serif text-3xl font-semibold text-[#0C1629]">
            We hit an unexpected pause
          </h1>
          <p className="text-sm leading-relaxed text-[#5A4B3F]">
            Something went wrong while rendering this page. Please refresh or try
            again shortly.
          </p>
          <button
            type="button"
            onClick={reset}
            className="inline-flex cursor-pointer items-center justify-center rounded-full bg-[#14213D] px-6 py-2.5 text-xs font-semibold text-[#FAF6EE] hover:bg-[#0C1629]"
          >
            Try Again
          </button>
        </div>
      </body>
    </html>
  );
}
