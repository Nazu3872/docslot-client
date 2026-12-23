export type UserRole = "patient" | "doctor" | "admin";

export type User = {
  _id: string;
  name: string;
  email: string;
  role: UserRole;
  phone?: string;
  isBlocked?: boolean;
  googleId?: string;
  specialization?: string;
  clinic?: string;
  fee?: number;
  experienceYears?: number;
  bio?: string;
  createdAt?: string;
  updatedAt?: string;
};

export type Doctor = User & {
  specialization: string;
  clinic: string;
  fee: number;
  experienceYears: number;
  bio: string;
};

export type AppointmentStatus = "PENDING" | "PAID" | "CONFIRMED" | "COMPLETED" | "CANCELLED" | "DECLINED";
export type AppointmentPaymentStatus = "UNPAID" | "PAID" | "FAILED";

export type StatusHistoryEntry = {
  status: string;
  note?: string;
  by?: string;
  byRole?: string;
  at: string;
};

export type Appointment = {
  _id: string;
  patient: string | { _id: string; name: string; email: string; phone?: string };
  doctor: string | Doctor;
  date: string;
  timeSlot: string;
  reason?: string;
  fee: number;
  status: AppointmentStatus;
  paymentStatus: AppointmentPaymentStatus;
  activeSlot?: boolean;
  expiresAt?: string | null;
  doctorNotes?: string;
  paidAt?: string | null;
  completedAt?: string | null;
  cancelledBy?: string;
  cancelReason?: string;
  paymentIntentId?: string;
  transactionId?: string;
  statusHistory?: StatusHistoryEntry[];
  createdAt?: string;
  updatedAt?: string;
};

export type PaymentRecordStatus = "PENDING" | "PAID" | "FAILED" | "CANCELLED";

export type Payment = {
  _id: string;
  appointment: string | { _id: string; date: string; timeSlot: string; status: AppointmentStatus; fee: number };
  patient: string | { _id: string; name: string; email: string };
  doctor: string | { _id: string; name: string; specialization: string };
  amount: number;
  currency: string;
  status: PaymentRecordStatus;
  stripeSessionId?: string;
  paymentIntentId?: string;
  transactionId?: string;
  paidAt?: string | null;
  failureReason?: string;
  createdAt?: string;
  updatedAt?: string;
};

export type Pagination = {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

export type DoctorDetail = {
  doctor: Doctor;
  date: string;
  today: string;
  maxDate: string;
  timeSlots: string[];
  bookedSlots: string[];
};

export type SpecializationStat = { name: string; doctors: number; minFee: number };

export type PublicStats = {
  doctors: number;
  patients: number;
  completedAppointments: number;
  totalAppointments: number;
  specializations: number;
};

export type DoctorStats = { total: number; active: number; completed: number; revenue: number };
export type AdminDoctor = Doctor & { stats: DoctorStats };

export type PatientDashboardData = {
  cards: {
    totalAppointments: number;
    awaitingConfirmation: number;
    upcomingConfirmed: number;
    completed: number;
    todayAppointments: number;
    totalEarnings: number;
    paidAppointments: number;
  };
  monthlyEarnings: { month: string; amount: number; count: number }[];
  statusDistribution: { status: string; count: number }[];
  recentAppointments: Appointment[];
};

export type AdminDashboardData = {
  cards: {
    totalPatients: number;
    totalDoctors: number;
    totalAppointments: number;
    pendingPayment: number;
    awaitingConfirmation: number;
    confirmedUpcoming: number;
    completed: number;
    blockedUsers: number;
    totalRevenue: number;
    paidPayments: number;
  };
  monthlyRevenue: { month: string; amount: number; count: number }[];
  monthlyAppointments: { month: string; count: number }[];
  statusDistribution: { status: string; count: number }[];
  specializationDistribution: { name: string; count: number }[];
  topDoctors: { doctorId: string; name: string; specialization: string; appointments: number; revenue: number }[];
  recentAppointments: Appointment[];
};

export type AppointmentDetail = Omit<Appointment, "doctor" | "patient"> & {
  doctor: Doctor;
  patient: { _id: string; name: string; email: string; phone?: string };
};
