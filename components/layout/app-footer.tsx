export function AppFooter({ className = "" }: { className?: string }) {
  return (
    <footer
      className={`border-t border-slate-200 bg-white/80 px-6 py-4 text-center text-xs font-medium tracking-wide text-slate-600 ${className}`}
    >
      © 2026 Aletra Puri — PureEleads Corporate CRM
    </footer>
  );
}
