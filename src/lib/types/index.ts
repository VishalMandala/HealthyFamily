// ============================================================
// HealthyFamily — Domain Type Definitions
// ============================================================

// ── Base Types ──────────────────────────────────────────────

export type UUID = string;

export interface Timestamped {
  createdAt: string;
  updatedAt: string;
}

// ── Family & Auth ───────────────────────────────────────────

export type FamilyRole = 'owner' | 'admin' | 'caregiver' | 'patient';

export interface User extends Timestamped {
  id: UUID;
  email: string;
  name: string;
  phone?: string;
  avatarUrl?: string;
}

export interface Family extends Timestamped {
  id: UUID;
  name: string;
  description?: string;
  avatarUrl?: string;
  inviteCode: string;
}

export interface FamilyMember extends Timestamped {
  id: UUID;
  familyId: UUID;
  userId: UUID;
  role: FamilyRole;
  user: User;
  status?: 'pending' | 'active' | 'rejected';
}

export interface FamilyInvite extends Timestamped {
  id: UUID;
  familyId: UUID;
  inviterId: UUID;
  inviterName?: string;
  email?: string;
  role: FamilyRole;
  token: string;
  status: 'pending' | 'accepted' | 'declined' | 'expired';
  expiresAt: string;
}

// ── Patient Profiles ────────────────────────────────────────

export type Gender = 'male' | 'female' | 'other' | 'prefer-not-to-say';

export type BloodGroup =
  | 'A+'
  | 'A-'
  | 'B+'
  | 'B-'
  | 'AB+'
  | 'AB-'
  | 'O+'
  | 'O-'
  | 'unknown';

export interface MedicalCondition {
  id: UUID;
  name: string;
  diagnosedDate?: string;
  status: 'active' | 'managed' | 'resolved';
  notes?: string;
}

export interface Allergy {
  id: UUID;
  name: string;
  severity: 'mild' | 'moderate' | 'severe';
  reaction?: string;
}

export interface Surgery {
  id: UUID;
  name: string;
  date: string;
  hospital?: string;
  notes?: string;
}

export interface PatientProfile extends Timestamped {
  id: UUID;
  familyId: UUID;
  relationship?: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  dateOfBirth: string;
  gender: Gender;
  bloodGroup: BloodGroup;
  avatarUrl?: string;
  phone?: string;
  email?: string;
  parentalConsentVerifiedAt?: string;
  guardianUserId?: string;
  conditions: MedicalCondition[];
  allergies: Allergy[];
  surgeries: Surgery[];
  medicalHistory: string[];
  emergencyContacts: EmergencyContact[];
  abhaNumber?: string;
  abhaLinkedAt?: string;
  isAbhaLinked?: boolean;
  xp: number;
  level: number;
}

// ── Health Vault ────────────────────────────────────────────

export type DocumentCategory =
  | 'prescription'
  | 'lab-report'
  | 'scan'
  | 'discharge-summary'
  | 'insurance'
  | 'other';

export interface HealthDocument extends Timestamped {
  id: UUID;
  profileId: UUID;
  uploadedBy: UUID;
  category: DocumentCategory;
  title: string;
  description?: string;
  fileUrl: string;
  thumbnailUrl?: string;
  fileType: string;
  fileSize: number;
  aiSummary?: string;
  tags: string[];
  date: string;
}

// ── Medications ─────────────────────────────────────────────

export type TimeOfDay = 'morning' | 'afternoon' | 'evening' | 'night';
export type AdherenceStatus = 'taken' | 'missed' | 'skipped' | 'pending';

export interface Medication extends Timestamped {
  id: UUID;
  profileId: UUID;
  name: string;
  dosage: string;
  frequency: string;
  timesOfDay: TimeOfDay[];
  startDate: string;
  endDate?: string;
  active: boolean;
  prescribedBy?: string;
  purpose?: string;
  sideEffects?: string[];
  instructions?: string;
  isCritical?: boolean;
  remindersEnabled?: boolean;
  inventory?: {
    totalPills: number;
    remainingPills: number;
    refillThreshold: number;
    pillsPerDose: number;
  };
}

export interface MedicationLog {
  id: UUID;
  medicationId: UUID;
  profileId: UUID;
  date: string;
  status: 'taken' | 'skipped' | 'pending';
  loggedAt?: string;
  notes?: string;
  timeOfDay?: string;
}

export interface AdherenceLog {
  id: UUID;
  medicationId: UUID;
  profileId: UUID;
  date: string;
  timeOfDay: string;
  status: AdherenceStatus;
  loggedAt?: string;
  notes?: string;
}

// ── Appointments ────────────────────────────────────────────

export type AppointmentType =
  | 'doctor-visit'
  | 'lab-test'
  | 'vaccination'
  | 'pregnancy-checkup'
  | 'follow-up'
  | 'therapy'
  | 'other';

export type AppointmentStatus =
  | 'pending'
  | 'confirmed'
  | 'upcoming'
  | 'completed'
  | 'cancelled'
  | 'missed';

export interface Appointment extends Timestamped {
  id: UUID;
  profileId: UUID;
  title: string;
  doctorName?: string;
  doctorId?: UUID;
  hospital?: string;
  location?: string;
  type: AppointmentType;
  status: AppointmentStatus;
  dateTime: string;
  endTime?: string;
  notes?: string;
  reminders: ReminderConfig[];
  googleCalendarEventId?: string;
}

export interface ReminderConfig {
  id: UUID;
  type: 'minutes' | 'hours' | 'days';
  value: number;
  enabled: boolean;
}

// ── Prescription Intelligence ───────────────────────────────

export interface ExtractedMedicine {
  id: UUID;
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
  purpose?: string;
  sideEffects?: string[];
  instructions?: string;
}

export interface PrescriptionAnalysis extends Timestamped {
  id: UUID;
  profileId: UUID;
  documentId?: UUID;
  imageUrl: string;
  doctorName?: string;
  date: string;
  medicines: ExtractedMedicine[];
  aiNotes?: string;
  disclaimer: string;
}

// ── Pregnancy ───────────────────────────────────────────────

export interface PregnancyProfile extends Timestamped {
  id: UUID;
  profileId: UUID;
  dueDate: string;
  lastPeriodDate: string;
  currentWeek: number;
  trimester: 1 | 2 | 3;
  weightLog: WeightEntry[];
  kickCounts: KickCountSession[];
  supplements: Supplement[];
  milestones: PregnancyMilestone[];
}

export interface WeightEntry {
  id: UUID;
  date: string;
  weight: number;
  unit: 'kg' | 'lbs';
}

export interface KickCountSession {
  id: UUID;
  date: string;
  startTime: string;
  endTime?: string;
  count: number;
}

export interface Supplement {
  id: UUID;
  name: string;
  dosage: string;
  frequency: string;
  active: boolean;
}

export interface PregnancyMilestone {
  week: number;
  title: string;
  description: string;
  babySize: string;
  babySizeComparison: string;
  developments: string[];
  testsRecommended: string[];
}

// ── Vaccinations ──────────────────────────────────────────────

export type VaccinationStatus = 'due' | 'completed' | 'missed' | 'upcoming';

export interface Vaccination extends Timestamped {
  id: UUID;
  profileId: UUID;
  name: string;
  targetAge: string;
  dueDate: string;
  completedDate?: string;
  status: VaccinationStatus;
  hospital?: string;
  batchNumber?: string;
  notes?: string;
}

// ── Health Timeline & Intelligence ──────────────────────────

export type HealthMetricType = 'hba1c' | 'fasting_sugar' | 'bp_systolic' | 'bp_diastolic' | 'weight' | 'bmi' | 'cholesterol' | 'thyroid_tsh' | 'thyroid_t3' | 'thyroid_t4';
export type HealthMetricTrend = 'improving' | 'stable' | 'deteriorating' | 'unknown';

export interface HealthMetric extends Timestamped {
  id: UUID;
  profileId: UUID;
  type: HealthMetricType;
  value: number;
  unit: string;
  date: string;
  trend: HealthMetricTrend;
  interpretation?: string;
  sourceDocumentId?: UUID;
}

export type RadiologySeverity = 'normal' | 'benign' | 'attention_needed' | 'urgent';

export interface RadiologyReport extends Timestamped {
  id: UUID;
  profileId: UUID;
  reportType: string;
  clinicalIndication?: string;
  findings: string;
  impression: string;
  severity: RadiologySeverity;
  date: string;
  sourceDocumentId?: UUID;
}

// ── Discharge Care Plans ────────────────────────────────────

export interface DischargeCareDay {
  day: number;
  tasks: string[];
  warnings?: string[];
}

export interface DischargeMedication {
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
  purpose: string;
}

export interface DischargeCareplan extends Timestamped {
  id: UUID;
  profileId: UUID;
  diagnosis: string;
  procedureDone?: string;
  dischargeDate?: string;
  carePlan: DischargeCareDay[];
  medications: DischargeMedication[];
  emergencySigns: string[];
  followUpDate?: string;
  followUpDoctor?: string;
  dietaryAdvice?: string;
  activityRestrictions?: string;
}

// ── Milestone Tracking ──────────────────────────────────────

export interface MilestoneAchievement extends Timestamped {
  id: UUID;
  profileId: UUID;
  milestoneKey: string;
  achievedDate: string;
  notes?: string;
}

// ── Doctors & Hospitals ─────────────────────────────────────

export type DoctorSpecialization =
  | 'general'
  | 'pediatrics'
  | 'cardiology'
  | 'dermatology'
  | 'orthopedics'
  | 'gynecology'
  | 'neurology'
  | 'ophthalmology'
  | 'ent'
  | 'psychiatry'
  | 'dentistry'
  | 'pulmonology'
  | 'gastroenterology'
  | 'endocrinology'
  | 'nephrology'
  | 'urology'
  | 'oncology'
  | 'radiology'
  | 'pathology'
  | 'other';

export interface WorkingHours {
  [day: string]: { start: string; end: string } | null;
}

export interface ConsultationFees {
  initial?: number;
  followup?: number;
  currency?: string;
}

export interface DoctorAddress {
  line1?: string;
  line2?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
}

export interface DoctorProfile extends Timestamped {
  id: UUID;
  familyId?: UUID;
  authUserId?: UUID;
  name: string;
  specialization: DoctorSpecialization;
  qualification?: string;
  phone?: string;
  email?: string;
  bio?: string;
  avatarUrl?: string;
  address: DoctorAddress;
  latitude?: number;
  longitude?: number;
  workingHours: WorkingHours;
  consultationFees: ConsultationFees;
  rating: number;
}

export interface FamilyDoctor extends Timestamped {
  id: UUID;
  familyId: UUID;
  doctorId: UUID;
  status: 'active' | 'inactive' | 'pending';
}

export type HospitalType = 'hospital' | 'clinic' | 'diagnostic-center' | 'pharmacy';

export interface Hospital extends Timestamped {
  id: UUID;
  familyId: UUID;
  name: string;
  type: HospitalType;
  phone?: string;
  email?: string;
  website?: string;
  address: DoctorAddress;
  latitude?: number;
  longitude?: number;
  facilities: string[];
}

export interface DoctorHospital {
  id: UUID;
  doctorId: UUID;
  hospitalId: UUID;
  department?: string;
  isPrimary: boolean;
  hospital?: Hospital;
}

// ── Patient Visits ──────────────────────────────────────────

export type VisitStatus = 'scheduled' | 'in-progress' | 'completed' | 'cancelled' | 'no-show';

export interface VisitPrescription {
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
}

export interface VisitTest {
  name: string;
  type: string;
  notes?: string;
}

export interface Visit extends Timestamped {
  id: UUID;
  profileId: UUID;
  doctorId?: UUID;
  appointmentId?: UUID;
  visitDate: string;
  reason?: string;
  diagnosis?: string;
  notes?: string;
  aiSummary?: string;
  prescriptionsGiven: VisitPrescription[];
  testsOrdered: VisitTest[];
  followUpDate?: string;
  status: VisitStatus;
  doctor?: DoctorProfile;
  profileName?: string;
}

// ── Emergency Card ──────────────────────────────────────────

export interface EmergencyContact {
  id: UUID;
  name: string;
  relationship: string;
  phone: string;
  isPrimary: boolean;
}

export interface EmergencyCard {
  id: UUID;
  profileId: UUID;
  profile: PatientProfile;
  currentMedications: Medication[];
  qrCodeUrl?: string;
  lastUpdated: string;
}

// ── AI Companion ────────────────────────────────────────────

export type AIMessageRole = 'user' | 'assistant' | 'system';

export interface AIMessage {
  id: UUID;
  role: AIMessageRole;
  content: string;
  timestamp: string;
  attachments?: {
    type: 'document' | 'profile' | 'medication';
    id: UUID;
    name: string;
  }[];
}

export interface AIConversation extends Timestamped {
  id: UUID;
  profileId?: UUID;
  title: string;
  messages: AIMessage[];
}

// ── Activity Timeline ───────────────────────────────────────

export type ActivityType =
  | 'doctor-visit'
  | 'medicine-added'
  | 'report-uploaded'
  | 'document-uploaded'
  | 'appointment-booked'
  | 'medicine-taken'
  | 'medicine-missed'
  | 'medicine-logged'
  | 'profile-updated'
  | 'family-member-joined'
  | 'pregnancy-milestone'
  | 'alert';

export interface ActivityItem extends Timestamped {
  id: UUID;
  familyId: UUID;
  profileId?: UUID;
  profileName?: string;
  type: ActivityType;
  title: string;
  description?: string;
  metadata?: Record<string, unknown>;
}

// ── Notifications ───────────────────────────────────────────

export type NotificationType =
  | 'medicine-reminder'
  | 'appointment-reminder'
  | 'family-update'
  | 'health-alert'
  | 'missed-medicine'
  | 'system';

export interface Notification {
  id: UUID;
  type: NotificationType;
  title: string;
  message: string;
  read: boolean;
  timestamp: string;
  actionUrl?: string;
  profileId?: UUID;
}

// ── Dashboard Aggregates ────────────────────────────────────

export interface DashboardStats {
  totalMembers: number;
  upcomingAppointments: number;
  medicineAdherence: number;
  pendingReports: number;
  activeAlerts: number;
}

export interface MemberHealthSnapshot {
  profileId: UUID;
  profileName: string;
  avatarUrl?: string;
  healthScore: number;
  medicineAdherence: number;
  nextAppointment?: Appointment;
  activeConditions: string[];
  recentActivity?: ActivityItem;
  alerts: string[];
}

// ── Fitness & Wellness ──────────────────────────────────────

export type FitnessProvider =
  | 'apple_health'
  | 'whoop'
  | 'garmin'
  | 'fitbit'
  | 'oura'
  | 'google_fit'
  | 'samsung_health'
  | 'polar';

export type WorkoutType =
  | 'running'
  | 'cycling'
  | 'swimming'
  | 'strength'
  | 'yoga'
  | 'walking'
  | 'hiking'
  | 'other';

export interface DeviceConnection extends Timestamped {
  id: UUID;
  profileId: UUID;
  provider: FitnessProvider;
  providerUserId?: string;
  status: 'active' | 'disconnected' | 'expired';
  lastSyncedAt?: string;
  metadata?: Record<string, unknown>;
}

export interface FitnessDaily extends Timestamped {
  id: UUID;
  profileId: UUID;
  date: string;
  steps: number;
  caloriesBurned: number;
  activeMinutes: number;
  distanceMeters: number;
  floorsClimbed: number;
  avgHeartRate?: number;
  restingHeartRate?: number;
  heartRateMax?: number;
  hrvAvg?: number;
  spo2Avg?: number;
  stressAvg?: number;
  source?: string;
}

export interface SleepSession extends Timestamped {
  id: UUID;
  profileId: UUID;
  date: string;
  startTime?: string;
  endTime?: string;
  durationMinutes: number;
  deepMinutes: number;
  lightMinutes: number;
  remMinutes: number;
  awakeMinutes: number;
  sleepScore?: number;
  source?: string;
}

export interface WorkoutSession extends Timestamped {
  id: UUID;
  profileId: UUID;
  date: string;
  activityType: WorkoutType;
  durationMinutes: number;
  calories: number;
  avgHeartRate?: number;
  maxHeartRate?: number;
  distanceMeters?: number;
  source?: string;
}

export interface BodyMetric extends Timestamped {
  id: UUID;
  profileId: UUID;
  date: string;
  weightKg?: number;
  bodyFatPct?: number;
  bmi?: number;
  muscleMassKg?: number;
  source?: string;
}

export interface FitnessGoals {
  dailySteps: number;
  dailyCalories: number;
  dailyActiveMinutes: number;
  sleepHours: number;
}

// ── Insurance Wallet ────────────────────────────────────────

export type PolicyType = 'individual' | 'family_floater' | 'corporate';
export type PolicyStatus = 'active' | 'expired' | 'cancelled';

export interface InsuranceCoveredMember {
  id: UUID;
  policyId: UUID;
  profileId: UUID;
  memberIdStr?: string;
  createdAt: string;
}

export interface HealthInsurancePolicy extends Timestamped {
  id: UUID;
  familyId: UUID;
  providerName: string;
  planName: string;
  policyNumber: string;
  groupNumber?: string;
  type: PolicyType;
  status: PolicyStatus;
  coverageAmount: number;
  utilizedAmount: number;
  premiumAmount?: number;
  issueDate?: string;
  renewalDate: string;
  primaryMemberId?: UUID;
  documentUrl?: string;
  coveredMembers?: InsuranceCoveredMember[];
}
