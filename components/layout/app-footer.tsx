export function AppFooter({ className = "" }: { className?: string }) {
  return (
    <footer
      className={`border-t border-slate-200/70 bg-white/60 px-6 py-4 text-center text-[11px] font-medium tracking-wide text-slate-400 ${className}`}
    >
      © 2026 Aletra Puri — PureEleads Corporate CRM
    </footer>
  );
}
