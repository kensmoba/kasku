import React from 'react';
import {
  Briefcase,
  Car,
  Coffee,
  CreditCard,
  Film,
  Gamepad2,
  Gift,
  GraduationCap,
  HeartPulse,
  Home,
  Landmark,
  Laptop,
  PiggyBank,
  Plane,
  ShoppingBag,
  Smartphone,
  Tag,
  TrendingUp,
  Utensils,
  Wallet,
  Zap,
} from 'lucide-react';

export const ICON_MAP: Record<string, React.ComponentType<{ className?: string; style?: React.CSSProperties }>> = {
  Wallet,
  Landmark,
  Smartphone,
  CreditCard,
  PiggyBank,
  TrendingUp,
  Utensils,
  Car,
  Home,
  ShoppingBag,
  HeartPulse,
  Gamepad2,
  Briefcase,
  Laptop,
  Gift,
  GraduationCap,
  Plane,
  Coffee,
  Zap,
  Film,
  Tag,
};

export const AVAILABLE_ICONS = Object.keys(ICON_MAP);

export const AVAILABLE_COLORS = [
  '#10b981',
  '#3b82f6',
  '#8b5cf6',
  '#f97316',
  '#ef4444',
  '#ec4899',
  '#06b6d4',
  '#f59e0b',
  '#6366f1',
  '#14b8a6',
  '#84cc16',
  '#64748b',
];

export function DynamicIcon({
  name,
  className = 'h-5 w-5',
  style,
}: {
  name: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  const IconComp = ICON_MAP[name] ?? Tag;
  return <IconComp className={className} style={style} />;
}

export function IconColorPicker({
  icon,
  color,
  onIconChange,
  onColorChange,
}: {
  icon: string;
  color: string;
  onIconChange: (icon: string) => void;
  onColorChange: (color: string) => void;
}) {
  return (
    <div className="space-y-4">
      <div>
        <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
          Pilih Warna
        </label>
        <div className="flex flex-wrap gap-2">
          {AVAILABLE_COLORS.map((c) => {
            const active = c.toLowerCase() === color.toLowerCase();
            return (
              <button
                key={c}
                type="button"
                onClick={() => onColorChange(c)}
                className={`h-7 w-7 rounded-full transition-transform ${
                  active ? 'scale-110 ring-2 ring-slate-900 ring-offset-2 dark:ring-white dark:ring-offset-zinc-900' : 'hover:scale-105'
                }`}
                style={{ backgroundColor: c }}
                aria-label={`Pilih warna ${c}`}
              />
            );
          })}
        </div>
      </div>

      <div>
        <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
          Pilih Ikon
        </label>
        <div className="grid grid-cols-7 gap-2">
          {AVAILABLE_ICONS.map((iconName) => {
            const active = icon === iconName;
            return (
              <button
                key={iconName}
                type="button"
                onClick={() => onIconChange(iconName)}
                className={`flex h-10 items-center justify-center rounded-xl border transition-all ${
                  active
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:border-zinc-700'
                }`}
                title={iconName}
              >
                <DynamicIcon name={iconName} className="h-4 w-4" />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
