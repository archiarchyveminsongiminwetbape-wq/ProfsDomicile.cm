export type Role = 'admin' | 'parent' | 'teacher';

export type TeacherStatus = 'pending' | 'approved' | 'rejected';

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  role: Role;
  phone: string | null;
  city: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface TeacherProfile {
  user_id: string;
  subjects: string[];
  levels: string[];
  city: string | null;
  quartier: string | null;
  tarif_fcfa: number;
  diplomas: string | null;
  experience_years: number;
  bio: string | null;
  photo_url: string | null;
  status: TeacherStatus;
  subscription_active: boolean;
  subscription_expires_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TeacherWithProfile extends TeacherProfile {
  profiles: Pick<Profile, 'id' | 'email' | 'full_name' | 'phone' | 'city' | 'avatar_url'>;
}

export interface AvailabilitySlot {
  id: string;
  teacher_id: string;
  day_of_week: number | null; // 0=dimanche ... 6=samedi
  specific_date: string | null; // ISO date
  start_time: string; // "HH:MM"
  end_time: string; // "HH:MM"
  is_recurring: boolean;
  created_at: string;
}

export type BookingStatus = 'en_attente' | 'confirmee' | 'annulee';

export interface Booking {
  id: string;
  teacher_id: string;
  parent_id: string;
  session_date: string;
  session_time: string;
  duration_hours: number;
  student_name: string | null;
  student_level: string | null;
  message: string | null;
  status: BookingStatus;
  created_at: string;
  teacher?: Pick<Profile, 'id' | 'full_name' | 'email' | 'phone' | 'avatar_url' | 'city'>;
  parent?: Pick<Profile, 'id' | 'full_name' | 'email' | 'phone' | 'avatar_url' | 'city'>;
}

export interface Conversation {
  id: string;
  parent_id: string;
  teacher_id: string;
  created_at: string;
  updated_at: string;
  parent_unread: number;
  teacher_unread: number;
  parent?: Pick<Profile, 'id' | 'full_name' | 'avatar_url' | 'email' | 'phone' | 'city' | 'role'>;
  teacher?: Pick<Profile, 'id' | 'full_name' | 'avatar_url' | 'email' | 'phone' | 'city' | 'role'>;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  created_at: string;
}

export interface SubscriptionPayment {
  id: string;
  teacher_id: string;
  amount_fcfa: number;
  provider: 'campay' | 'stripe' | 'paypal' | 'mobile_money';
  status: 'pending' | 'success' | 'failed';
  created_at: string;
}

export interface Review {
  id: string;
  teacher_id: string;
  parent_id: string;
  rating: number;
  comment: string | null;
  created_at: string;
  parent?: Pick<Profile, 'id' | 'full_name' | 'avatar_url'>;
}

export interface Favorite {
  id: string;
  parent_id: string;
  teacher_id: string;
  created_at: string;
}

export type NotificationType = 'booking_new' | 'booking_confirmed' | 'booking_cancelled' | 'message' | 'review' | 'subscription' | 'teacher_approved' | 'teacher_rejected' | 'info';

export interface AppNotification {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  body: string | null;
  link: string | null;
  is_read: boolean;
  created_at: string;
}
