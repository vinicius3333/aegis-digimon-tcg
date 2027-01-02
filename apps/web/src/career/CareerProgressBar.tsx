type Props = { value: number; maximum: number; label: string };

export function CareerProgressBar({ value, maximum, label }: Props) {
  const share = maximum > 0 ? value / maximum : 0;
  return (
    <span
      className="career-progress"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={maximum}
      aria-valuenow={value}
    >
      <span style={{ transform: `translateX(${(share - 1) * 100}%)` }} />
    </span>
  );
}
