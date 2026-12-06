import type { FlowVariant } from './types';

export const DOT_COLORS = [
  { hex: '#ef4444', light: '#fca5a5', dark: '#7f1d1d', glow: 'rgba(239,68,68,0.6)' },
  { hex: '#3b82f6', light: '#93c5fd', dark: '#1e3a8a', glow: 'rgba(59,130,246,0.6)' },
  { hex: '#22c55e', light: '#86efac', dark: '#14532d', glow: 'rgba(34,197,94,0.6)' },
  { hex: '#eab308', light: '#fef08a', dark: '#713f12', glow: 'rgba(234,179,8,0.6)' },
  { hex: '#a855f7', light: '#d8b4fe', dark: '#581c87', glow: 'rgba(168,85,247,0.6)' },
  { hex: '#06b6d4', light: '#67e8f9', dark: '#155e75', glow: 'rgba(6,182,212,0.6)' },
  { hex: '#f97316', light: '#fdba74', dark: '#7c2d12', glow: 'rgba(249,115,22,0.6)' },
  { hex: '#ec4899', light: '#f9a8d4', dark: '#831843', glow: 'rgba(236,72,153,0.6)' },
];

export const VARIANT_LABEL: Record<FlowVariant, string> = {
  square: 'Lưới vuông',
  bridge: 'Cầu (Bridges)',
  cube: 'Khối lập phương',
};
