import {
  Activity,
  Baby,
  Bone,
  Brain,
  Droplet,
  Droplets,
  Dumbbell,
  Ear,
  Eye,
  HeartPulse,
  MessageSquareHeart,
  Pill,
  Ribbon,
  ShieldPlus,
  Smile,
  Stethoscope,
  Users,
  Wind,
} from 'lucide-react';
import { Department } from '../types/telehealth';

interface DepartmentIconProps {
  iconKey: Department['iconKey'];
  className?: string;
}

export function DepartmentIcon({ iconKey, className = 'w-5 h-5' }: DepartmentIconProps) {
  switch (iconKey) {
    case 'cardiology':
      return <HeartPulse className={className} />;
    case 'dermatology':
      return <Droplets className={className} />;
    case 'general':
      return <Stethoscope className={className} />;
    case 'neurology':
      return <Brain className={className} />;
    case 'orthopedics':
      return <Bone className={className} />;
    case 'pediatrics':
      return <Baby className={className} />;
    case 'gynecology':
      return <Users className={className} />;
    case 'psychiatry':
      return <MessageSquareHeart className={className} />;
    case 'ent':
      return <Ear className={className} />;
    case 'ophthalmology':
      return <Eye className={className} />;
    case 'gastroenterology':
      return <Pill className={className} />;
    case 'endocrinology':
      return <Activity className={className} />;
    case 'pulmonology':
      return <Wind className={className} />;
    case 'nephrology':
      return <Droplet className={className} />;
    case 'urology':
      return <ShieldPlus className={className} />;
    case 'dental':
      return <Smile className={className} />;
    case 'oncology':
      return <Ribbon className={className} />;
    case 'physiotherapy':
      return <Dumbbell className={className} />;
  }
}
