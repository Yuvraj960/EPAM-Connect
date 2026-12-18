export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  linkedinUrl: string;
  collegeName: string;
  avatarUrl: string;
  role: 'student' | 'admin';
  hasReceivedOfferLetter: boolean;
  offerRole: string;
  emailVerified: boolean;
  isProfileHidden: boolean;
  joiningBatch: string;
  blockedUsers: string[];
  createdAt: string;
}

export interface JoiningDetails {
  id: string;
  userId: string;
  joiningBatch: string;
  joiningDate: string;
  location: string;
  contactVisibility: {
    linkedin: boolean;
    email: boolean;
    phone: boolean;
  };
  isShared: boolean;
  sharedAt: string | null;
  updatedAt: string;
}

export interface LocationSummary {
  slug: string;
  name: string;
  city: string;
  officeCode: string;
  description: string;
  addressHint: string;
  sharedCount: number;
}

export interface PublicStatsResponse {
  stats: {
    registeredStudents: number;
    sharedProfiles: number;
    activeLocations: number;
  };
  locations: LocationSummary[];
}

export interface AnnouncementItem {
  id: string;
  title: string;
  body: string;
  location: string;
  joiningBatch: string;
  isPinned: boolean;
  createdAt: string;
}

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(res.status, data.error || 'Request failed.', data.code);
  }
  return data as T;
}
