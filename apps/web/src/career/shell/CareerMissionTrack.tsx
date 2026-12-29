type Props = { done: number; total: number };

export function CareerMissionTrack({ done, total }: Props) {
  return (
    <span className="career-mission-track" aria-hidden="true">
      {Array.from({ length: total }, (_, index) => (
        <i key={index} data-done={index < done || undefined}>
          {index + 1}
        </i>
      ))}
    </span>
  );
}
