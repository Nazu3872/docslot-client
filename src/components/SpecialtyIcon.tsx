import {
  Activity,
  Baby,
  Bone,
  Brain,
  Flower2,
  HeartPulse,
  Smile,
  Sparkles,
  Stethoscope,
  type LucideProps,
} from "lucide-react";
import type { ComponentType } from "react";

const ICONS: Record<string, ComponentType<LucideProps>> = {
  Cardiologist: HeartPulse,
  Dermatologist: Sparkles,
  Pediatrician: Baby,
  Neurologist: Brain,
  Gynecologist: Flower2,
  "Orthopedic Surgeon": Bone,
  Psychiatrist: Smile,
  "General Physician": Stethoscope,
  "ENT Specialist": Activity,
};

export function specialtyIcon(name: string): ComponentType<LucideProps> {
  return ICONS[name] || Stethoscope;
}
