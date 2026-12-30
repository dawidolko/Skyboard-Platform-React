/*
 * A labelled select on Base UI: a 44 px trigger, a popup in the colours of the theme with the
 * chosen option ticked, typing to jump to an option and full keyboard use. The popup keeps to
 * the width of the trigger and scrolls inside the window.
 */
import { Select } from '@base-ui/react/select';
import { Icon } from '../Icons';

export interface SelectOption {
  value: string;
  label: string;
  note?: string;
}

interface SelectFieldProps {
  id: string;
  label: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  className?: string;
}

export function SelectField({
  id,
  label,
  value,
  options,
  onChange,
  className = 'field',
}: SelectFieldProps) {
  return (
    <div className={className}>
      <Select.Root
        items={options}
        value={value}
        onValueChange={(next) => {
          if (typeof next === 'string') onChange(next);
        }}
      >
        <Select.Label className="field-label">{label}</Select.Label>
        <Select.Trigger id={id} className="select-trigger">
          <Select.Value className="select-value" />
          <Select.Icon className="select-icon">
            <Icon name="chevron-down" size={18} />
          </Select.Icon>
        </Select.Trigger>
        <Select.Portal>
          <Select.Positioner
            className="popup-layer"
            sideOffset={6}
            alignItemWithTrigger={false}
            collisionPadding={12}
          >
            <Select.Popup className="popup select-popup">
              <Select.List className="popup-list">
                {options.map((option) => (
                  <Select.Item key={option.value} value={option.value} className="popup-item">
                    <Select.ItemText className="popup-item-text">{option.label}</Select.ItemText>
                    {option.note ? <span className="popup-item-note">{option.note}</span> : null}
                    <Select.ItemIndicator className="popup-item-check">
                      <Icon name="check" size={18} />
                    </Select.ItemIndicator>
                  </Select.Item>
                ))}
              </Select.List>
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
    </div>
  );
}
