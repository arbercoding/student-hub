import {
  LayoutDashboard,
  GraduationCap,
  SlidersHorizontal,
  Award,
  CalendarDays,
  CheckSquare,
  Clock,
  type LucideIcon,
} from 'lucide-react';
import type { ViewId } from '../../types';

export interface NavItem {
  id: ViewId;
  label: string;
  shortLabel: string;
  description: string;
  icon: LucideIcon;
  section: 'Academic' | 'Planning';
}

export const NAV_ITEMS: NavItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    shortLabel: 'Home',
    description: 'Academic progress, GPA charts and upcoming schedule',
    icon: LayoutDashboard,
    section: 'Academic',
  },
  {
    id: 'grades',
    label: 'Subjects & Grades',
    shortLabel: 'Grades',
    description: 'Track subjects, ECTS credits and 10-point weighted GPA',
    icon: GraduationCap,
    section: 'Academic',
  },
  {
    id: 'simulator',
    label: 'GPA Simulator',
    shortLabel: 'Simulate',
    description: 'Model future grades and calculate target GPA requirements',
    icon: SlidersHorizontal,
    section: 'Academic',
  },
  {
    id: 'scholarships',
    label: 'Scholarships',
    shortLabel: 'Awards',
    description: 'Configurable eligibility rules and GPA gap checker',
    icon: Award,
    section: 'Academic',
  },
  {
    id: 'calendar',
    label: 'Exam Calendar',
    shortLabel: 'Exams',
    description: 'Upcoming exams, rooms and live countdowns',
    icon: CalendarDays,
    section: 'Planning',
  },
  {
    id: 'assignments',
    label: 'Assignments',
    shortLabel: 'Tasks',
    description: 'Deadlines, priorities and completion tracking',
    icon: CheckSquare,
    section: 'Planning',
  },
  {
    id: 'timetable',
    label: 'Timetable',
    shortLabel: 'Schedule',
    description: 'Weekly class schedule across lectures, labs and seminars',
    icon: Clock,
    section: 'Planning',
  },
];
