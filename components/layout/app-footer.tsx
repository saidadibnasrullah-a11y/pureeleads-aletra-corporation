export function AppFooter({ className = "" }: { className?: string }) {
  return (
    <footer
      className={`border-t border-border bg-white/70 px-4 py-4 text-center text-xs text-muted-foreground ${className}`}
    >
      © 2026 Said Adib — Aletra Puri
    </footer>
  );
}
