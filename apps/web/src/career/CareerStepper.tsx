import { useTranslation } from "@/i18n/useTranslation";

type Props = {
  disabled?: boolean;
  label: string;
  minimum?: number;
  value: number;
  maximum: number;
  onChange: (value: number) => void;
};

export function CareerStepper({ label, minimum = 1, value, maximum, onChange, disabled }: Props) {
  const { t } = useTranslation();
  return (
    <div className="career-stepper" role="group" aria-label={label}>
      <button
        type="button"
        aria-label={t("career.shop.fewer")}
        disabled={disabled || value <= minimum}
        onClick={() => onChange(value - 1)}
      >
        −
      </button>
      <output>{value}</output>
      <button
        type="button"
        aria-label={t("career.shop.more")}
        disabled={disabled || value >= maximum}
        onClick={() => onChange(value + 1)}
      >
        +
      </button>
    </div>
  );
}
