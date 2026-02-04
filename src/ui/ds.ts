export const ds = {
  pageBg: "bg-loginGlow dark:bg-loginGlowDark",
  panel:
    "rounded-3xl border border-borderSubtle/10 bg-surface/70 shadow-glass backdrop-blur-2xl " +
    "dark:border-borderSubtleDark/10 dark:bg-surfaceDark/45 dark:shadow-glassDark",
  divider: "border-borderSubtle/10 dark:border-borderSubtleDark/10",
  secondary: "text-textMuted dark:text-textMutedDark",
  tile:
    "rounded-3xl border border-borderSubtle/10 bg-surface/55 shadow-tile transition " +
    "hover:-translate-y-0.5 hover:border-borderSubtle/15 hover:bg-surface/65 " +
    "dark:border-borderSubtleDark/10 dark:bg-surfaceDark/35 dark:hover:bg-surfaceDark/45",
  control:
    "h-11 w-full rounded-2xl border border-borderSubtle/15 bg-surface/75 px-4 text-[15px] text-textPrimary " +
    "shadow-tile outline-none transition placeholder:text-textMuted " +
    "focus:border-accent/55 focus:ring-4 focus:ring-accent/20 " +
    "dark:border-borderSubtleDark/10 dark:bg-surfaceDark/30 dark:text-textPrimaryDark dark:placeholder:text-textMutedDark",
  btn:
    "inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-borderSubtle/15 " +
    "bg-surface/65 px-4 text-[15px] font-semibold text-textPrimary shadow-tile transition active:scale-[0.99] " +
    "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/20 " +
    "dark:border-borderSubtleDark/10 dark:bg-surfaceDark/30 dark:text-textPrimaryDark",
  btnPrimary:
    "inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-transparent " +
    "bg-accent px-4 text-[15px] font-semibold text-white shadow-tile transition active:scale-[0.99] " +
    "hover:bg-accent/90 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/25"
} as const;

