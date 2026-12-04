import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string;
  showWordmark?: boolean;
  markClassName?: string;
}

/**
 * The mark is the chat bubble and code glyph used by the app icon. It stays a
 * separate image so the compact headers can show the mark on its own while the
 * default lockup pairs it with the wordmark.
 */
const Logo = ({ className, showWordmark = true, markClassName }: LogoProps) => (
  <span className={cn("inline-flex select-none items-center gap-2.5", className)}>
    <img
      src="/logo.png"
      alt={showWordmark ? "" : "Devomegle"}
      aria-hidden={showWordmark || undefined}
      draggable={false}
      className={cn(
        "h-8 w-8 shrink-0 rounded-[9px] object-contain",
        markClassName
      )}
    />
    {showWordmark && (
      <span className="text-[15px] font-semibold leading-none tracking-[-0.025em] text-foreground">
        devomegle
      </span>
    )}
  </span>
);

export default Logo;
