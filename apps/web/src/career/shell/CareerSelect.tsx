import { Select } from "radix-ui";
import { HudIcon } from "@/career/shell/HudIcon";
import type { FilterSelectProps } from "@/screens/FilterSelectProps";
import "@/career/shell/select.css";

export function CareerSelect({ label, value, options, onChange }: FilterSelectProps) {
  return (
    <Select.Root value={toItemValue(value)} onValueChange={(item) => onChange(item.slice(1))}>
      <Select.Trigger className="career-select" aria-label={label}>
        <Select.Value>{options.find((option) => option.value === value)?.label}</Select.Value>
        <Select.Icon className="career-select__arrow">
          <HudIcon name="next" size={16} />
        </Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Content className="career-select__list" position="popper" sideOffset={6} collisionPadding={8}>
          <Select.Viewport>
            {options.map((option) => (
              <Select.Item key={option.value} className="career-select__option" value={toItemValue(option.value)}>
                <Select.ItemText>{option.label}</Select.ItemText>
                <Select.ItemIndicator>
                  <HudIcon name="check" size={20} />
                </Select.ItemIndicator>
              </Select.Item>
            ))}
          </Select.Viewport>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  );
}

function toItemValue(value: string): string {
  return `:${value}`;
}
