import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cls } from '@/utils/format';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  icon?: ReactNode;
  block?: boolean;
}

export function Button({
  variant = 'secondary',
  icon,
  block,
  className,
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button type={type} className={cls('btn', `btn--${variant}`, block && 'btn--block', className)} {...rest}>
      {icon}
      {children !== undefined && children !== null && <span className="btn__label">{children}</span>}
    </button>
  );
}

interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  /** Accessible name; also shown as a tooltip. */
  label: string;
  icon: ReactNode;
  active?: boolean;
  variant?: 'default' | 'danger' | 'accent';
}

export function IconButton({
  label,
  icon,
  active,
  variant = 'default',
  className,
  type = 'button',
  ...rest
}: IconButtonProps) {
  return (
    <button
      type={type}
      className={cls('icon-btn', `icon-btn--${variant}`, active && 'is-active', className)}
      aria-label={label}
      title={label}
      aria-pressed={active === undefined ? undefined : active}
      {...rest}
    >
      {icon}
    </button>
  );
}
