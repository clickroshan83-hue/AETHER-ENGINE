import { useEffect, useState, type KeyboardEvent } from 'react';
import { clamp } from '@aether/shared';

interface NumberFieldProps {
  value: number;
  onChange: (value: number) => void;
  ariaLabel: string;
  /** Short prefix shown inside the field, e.g. an axis letter. */
  prefix?: string;
  prefixClass?: string;
  step?: number;
  min?: number;
  max?: number;
  suffix?: string;
}

function format(value: number): string {
  return String(Math.round(value * 1000) / 1000);
}

/**
 * Numeric text input that applies valid values immediately while typing.
 * (A plain text input is used on purpose: many Android keyboards lack a minus
 * sign in numeric mode.) Arrow keys step the value.
 */
export function NumberField({
  value,
  onChange,
  ariaLabel,
  prefix,
  prefixClass,
  step = 0.1,
  min = -1e6,
  max = 1e6,
  suffix,
}: NumberFieldProps) {
  const [text, setText] = useState(format(value));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) setText(format(value));
  }, [value, focused]);

  const commit = (raw: string) => {
    setText(raw);
    const parsed = Number(raw.trim().replace(',', '.'));
    if (raw.trim() !== '' && Number.isFinite(parsed)) onChange(clamp(parsed, min, max));
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      const next = clamp(value + (e.key === 'ArrowUp' ? step : -step), min, max);
      onChange(Math.round(next * 1000) / 1000);
      setText(format(next));
    } else if (e.key === 'Enter') {
      e.currentTarget.blur();
    }
  };

  return (
    <label className="num-field">
      {prefix && <span className={`num-field__prefix ${prefixClass ?? ''}`}>{prefix}</span>}
      <input
        className="num-field__input"
        type="text"
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        aria-label={ariaLabel}
        value={text}
        onChange={(e) => commit(e.target.value)}
        onFocus={(e) => {
          setFocused(true);
          e.currentTarget.select();
        }}
        onBlur={() => {
          setFocused(false);
          setText(format(value));
        }}
        onKeyDown={onKeyDown}
      />
      {suffix && <span className="num-field__suffix">{suffix}</span>}
    </label>
  );
}

interface Vec3FieldProps {
  label: string;
  value: [number, number, number];
  onChange: (value: [number, number, number]) => void;
  step?: number;
  min?: number;
  max?: number;
  suffix?: string;
}

const AXES = [
  { letter: 'X', cls: 'axis-x' },
  { letter: 'Y', cls: 'axis-y' },
  { letter: 'Z', cls: 'axis-z' },
] as const;

export function Vec3Field({ label, value, onChange, step, min, max, suffix }: Vec3FieldProps) {
  return (
    <div className="vec3" role="group" aria-label={label}>
      <span className="vec3__label">{label}</span>
      <div className="vec3__fields">
        {AXES.map((axis, i) => (
          <NumberField
            key={axis.letter}
            prefix={axis.letter}
            prefixClass={axis.cls}
            ariaLabel={`${label} ${axis.letter}`}
            value={value[i]}
            step={step}
            min={min}
            max={max}
            suffix={suffix}
            onChange={(v) => {
              const next: [number, number, number] = [value[0], value[1], value[2]];
              next[i] = v;
              onChange(next);
            }}
          />
        ))}
      </div>
    </div>
  );
}
