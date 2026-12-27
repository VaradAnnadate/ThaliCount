export type UserRole = 'employee' | 'kitchen';

export interface Profile {
  id: string;
  full_name: string;
  role: UserRole;
}

export interface Booking {
  user_id: string;
  meal_date: string; // YYYY-MM-DD
  is_coming: boolean;
  updated_at: string;
}

export interface DayActual {
  meal_date: string; // YYYY-MM-DD
  served_count: number;
  updated_at: string;
}

export interface DaySummary {
  coming: number;
  not_coming: number;
  no_reply: number;
}

export type BookingStatus = 'coming' | 'not_coming' | 'no_reply';
