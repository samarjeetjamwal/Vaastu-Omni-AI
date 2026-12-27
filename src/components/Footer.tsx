export function Footer() {
  return (
    <footer className="no-print mt-20 border-t border-[#E6E0D4] bg-[#FAF8F4]">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-8 text-xs text-[#5C615D] sm:flex-row sm:px-6">
        <div className="flex items-center gap-3">
          <span className="font-serif text-sm font-semibold tracking-[0.12em] text-[#1F2421]">
            VAASTU OMNI
          </span>
          <span aria-hidden="true">·</span>
          <span>Classical Shastra, Architectural Science &amp; Non-Destructive Remedies</span>
        </div>
        <div className="text-[#787D79]">
          Manasara · Mayamatam · Samarangana Sutradhara · Brihat Samhita
        </div>
      </div>
    </footer>
  );
}
