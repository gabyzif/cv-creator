interface Props {
  currentStep: number;
  totalSteps: number;
  label: string;
}

export function Stepper({ currentStep, totalSteps, label }: Props) {
  const progress = `${(currentStep / totalSteps) * 100}%`;

  return (
    <div className="stepper">
      <div className="stepper__topline">
        <span>{label}</span>
        <span>
          {currentStep}/{totalSteps}
        </span>
      </div>
      <div className="stepper__track">
        <div className="stepper__fill" style={{ width: progress }} />
      </div>
    </div>
  );
}

