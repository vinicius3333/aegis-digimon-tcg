import { Icons } from "@/design/icons";
import type { TranslationKey } from "@/i18n/translationTypes";
import { useTranslation } from "@/i18n/useTranslation";

type Props = { dark: boolean; onToggleDark?: (dark: boolean) => void; onOpenTheme?: () => void };

export function ThemeToggle({ dark, onToggleDark, onOpenTheme }: Props) {
  const { t } = useTranslation();
  const label = t(getThemeToggleLabel({ palette: Boolean(onOpenTheme), dark }));
  return (
    <button
      className="aegis-icon-button aegis-theme-toggle"
      onClick={() => (onOpenTheme ? onOpenTheme() : onToggleDark?.(!dark))}
      aria-haspopup={onOpenTheme ? "dialog" : undefined}
      aria-label={label}
      title={label}
    >
      {dark ? <Icons.Sun size={18} /> : <Icons.Moon size={18} />}
    </button>
  );
}

type ThemeToggleLabelParams = { palette: boolean; dark: boolean };

function getThemeToggleLabel({ palette, dark }: ThemeToggleLabelParams): TranslationKey {
  if (palette) {
    return "redesign.shell.theme.title";
  }
  if (dark) {
    return "redesign.shell.theme.useLight";
  }
  return "redesign.shell.theme.useDark";
}
