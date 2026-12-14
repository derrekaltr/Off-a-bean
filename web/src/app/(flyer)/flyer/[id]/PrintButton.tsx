"use client";

export function PrintButton() {
  return (
    <button
      onClick={() => window.print()}
      className="no-print fixed top-4 right-4 rounded-full bg-ink px-5 py-2.5 text-sm font-bold text-cream shadow-lg"
    >
      🖨 Print
    </button>
  );
}
