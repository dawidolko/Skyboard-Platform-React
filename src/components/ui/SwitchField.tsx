/*
 * A labelled on and off switch on Base UI, 44 px high so a finger hits it.
 */
import { Switch } from '@base-ui/react/switch';

interface SwitchFieldProps {
  id: string;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export function SwitchField({ id, label, checked, onChange }: SwitchFieldProps) {
  return (
    <label className="switch-field" htmlFor={id}>
      <Switch.Root id={id} className="switch" checked={checked} onCheckedChange={onChange}>
        <Switch.Thumb className="switch-thumb" />
      </Switch.Root>
      <span>{label}</span>
    </label>
  );
}
