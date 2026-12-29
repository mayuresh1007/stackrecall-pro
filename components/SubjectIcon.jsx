'use client';

import React from 'react';
import {
  Folder,
  Code2,
  Terminal,
  Brain,
  Cpu,
  Atom,
  Compass,
  FlaskConical,
  Lightbulb,
  Layers,
  Zap,
  Trophy,
  Trash2,
  Crown,
  Edit3,
  Clock,
  Sparkles,
  FileText,
  Database,
  BookOpen,
} from 'lucide-react';

/**
 * Cross-platform icon mapping.
 * Maps Lucide icons on Web -> 1:1 SF Symbols on iOS & Material Symbols on Android.
 * Also cleanly renders legacy emoji subject icons as crisp vector icons without mutating DB records.
 */
const ICON_BY_KEY = {
  // Legacy emoji keys mapped to vector icons
  '🟨': Code2,
  '🐍': Terminal,
  '🧠': Brain,
  '🦀': Cpu,
  '⚛️': Atom,
  '📐': Compass,
  '🔬': FlaskConical,
  '💡': Lightbulb,
  '📁': Folder,
  // Portable semantic icon keys (ready for native iOS/Android sync)
  code: Code2,
  terminal: Terminal,
  brain: Brain,
  cpu: Cpu,
  atom: Atom,
  compass: Compass,
  flask: FlaskConical,
  lightbulb: Lightbulb,
  folder: Folder,
  database: Database,
  book: BookOpen,
  layers: Layers,
};

export const SUBJECT_ICON_OPTIONS = [
  { key: 'code', label: 'Code', value: '🟨', Icon: Code2 },
  { key: 'terminal', label: 'Systems', value: '🐍', Icon: Terminal },
  { key: 'brain', label: 'Neuro', value: '🧠', Icon: Brain },
  { key: 'cpu', label: 'Hardware', value: '🦀', Icon: Cpu },
  { key: 'atom', label: 'Physics', value: '⚛️', Icon: Atom },
  { key: 'compass', label: 'Math', value: '📐', Icon: Compass },
  { key: 'flask', label: 'Science', value: '🔬', Icon: FlaskConical },
  { key: 'lightbulb', label: 'Ideas', value: '💡', Icon: Lightbulb },
];

export function SubjectIcon({ icon, className = 'w-4 h-4', strokeWidth = 1.9 }) {
  const IconComp = ICON_BY_KEY[icon] || Folder;
  return <IconComp className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
}

const LOG_META_BY_TYPE = {
  SPRINT_START: { Icon: Zap, tone: 'bg-brand-dim text-brand-text' },
  SPRINT_FINISH: { Icon: Trophy, tone: 'bg-success-dim text-success-text' },
  BLURT_STACK: { Icon: Layers, tone: 'bg-neural-dim text-neural-text' },
  RECALL_GRADE: { Icon: Sparkles, tone: 'bg-warning-dim text-warning-text' },
  GAP_PAUSE: { Icon: Brain, tone: 'bg-neural-dim text-neural-text' },
  SUBJECT_CREATE: { Icon: Folder, tone: 'bg-brand-dim text-brand-text' },
  SUBJECT_EDIT: { Icon: Edit3, tone: 'bg-surface text-text-sub' },
  CARD_DELETE: { Icon: Trash2, tone: 'bg-destructive-dim text-destructive-text' },
  PRO_ACTIVATED: { Icon: Crown, tone: 'bg-warning-dim text-warning-text' },
  DEV_SIMULATION: { Icon: Clock, tone: 'bg-surface text-text-sub' },
};

export function LogEventIcon({ type, className = 'w-4 h-4' }) {
  const entry = LOG_META_BY_TYPE[type] || { Icon: FileText, tone: 'bg-surface text-text-sub' };
  const IconComp = entry.Icon;
  return (
    <span className={`w-9 h-9 rounded-md flex items-center justify-center flex-shrink-0 border border-subtle ${entry.tone}`}>
      <IconComp className={className} strokeWidth={1.9} aria-hidden="true" />
    </span>
  );
}
