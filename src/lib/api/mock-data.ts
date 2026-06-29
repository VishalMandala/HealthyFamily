// ============================================================
// HealthyFamily — Mock Data (Realistic Indian Family Healthcare)
// ============================================================

import type {
  User, Family, FamilyMember, PatientProfile, HealthDocument,
  Medication, AdherenceLog, Appointment, PrescriptionAnalysis,
  PregnancyProfile, ActivityItem, Notification, EmergencyContact,
  Vaccination, HealthMetric
} from '@/lib/types';

// ── Helper ──────────────────────────────────────────────────

const now = new Date().toISOString();
const today = new Date().toISOString().split('T')[0];

function daysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString();
}

function daysFromNow(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString();
}

// ── Current User ────────────────────────────────────────────

export const mockCurrentUser: User = {
  id: 'user-1',
  email: 'rahul.sharma@gmail.com',
  name: 'Rahul Sharma',
  phone: '+91 98765 43210',
  avatarUrl: '',
  createdAt: daysAgo(90),
  updatedAt: now,
};

// ── Family ──────────────────────────────────────────────────

export const mockFamily: Family = {
  id: 'family-1',
  name: 'Sharma Family',
  description: 'Managing health for our entire family',
  avatarUrl: '',
  inviteCode: 'SHRM2024',
  createdAt: daysAgo(90),
  updatedAt: now,
};

// ── Family Members ──────────────────────────────────────────

export const mockFamilyMembers: FamilyMember[] = [
  {
    id: 'fm-1',
    familyId: 'family-1',
    userId: 'user-1',
    role: 'owner',
    user: mockCurrentUser,
    createdAt: daysAgo(90),
    updatedAt: now,
  },
  {
    id: 'fm-2',
    familyId: 'family-1',
    userId: 'user-2',
    role: 'admin',
    user: {
      id: 'user-2',
      email: 'priya.sharma@gmail.com',
      name: 'Priya Sharma',
      phone: '+91 98765 43211',
      avatarUrl: '',
      createdAt: daysAgo(85),
      updatedAt: now,
    },
    createdAt: daysAgo(85),
    updatedAt: now,
  },
  {
    id: 'fm-3',
    familyId: 'family-1',
    userId: 'user-3',
    role: 'caregiver',
    user: {
      id: 'user-3',
      email: 'neha.sharma@gmail.com',
      name: 'Neha Sharma',
      phone: '+1 555 0123',
      avatarUrl: '',
      createdAt: daysAgo(60),
      updatedAt: now,
    },
    createdAt: daysAgo(60),
    updatedAt: now,
  },
];

// ── Patient Profiles ────────────────────────────────────────

export const mockProfiles: PatientProfile[] = [
  {
    id: 'profile-1',
    familyId: 'family-1',
    firstName: 'Ramesh',
    lastName: 'Sharma',
    dateOfBirth: '1955-03-15',
    gender: 'male',
    bloodGroup: 'B+',
    avatarUrl: '',
    xp: 0,
    level: 1,
    phone: '+91 98765 00001',
    conditions: [
      { id: 'c-1', name: 'Type 2 Diabetes', diagnosedDate: '2015-06-01', status: 'active', notes: 'HbA1c monitored quarterly' },
      { id: 'c-2', name: 'Hypertension', diagnosedDate: '2018-01-15', status: 'managed', notes: 'BP controlled with medication' },
      { id: 'c-3', name: 'Osteoarthritis', diagnosedDate: '2020-11-01', status: 'active', notes: 'Both knees affected' },
    ],
    allergies: [
      { id: 'a-1', name: 'Penicillin', severity: 'severe', reaction: 'Anaphylaxis' },
      { id: 'a-2', name: 'Dust', severity: 'mild', reaction: 'Sneezing, watery eyes' },
    ],
    surgeries: [
      { id: 's-1', name: 'Appendectomy', date: '1985-08-20', hospital: 'Apollo Hospital', notes: 'No complications' },
      { id: 's-2', name: 'Cataract Surgery (Left Eye)', date: '2022-03-10', hospital: 'L.V. Prasad Eye Institute' },
    ],
    medicalHistory: ['Family history of diabetes', 'Non-smoker', 'Occasional alcohol'],
    emergencyContacts: [
      { id: 'ec-1', name: 'Rahul Sharma', relationship: 'Son', phone: '+91 98765 43210', isPrimary: true },
      { id: 'ec-2', name: 'Priya Sharma', relationship: 'Daughter-in-law', phone: '+91 98765 43211', isPrimary: false },
    ],
    createdAt: daysAgo(90),
    updatedAt: now,
  },
  {
    id: 'profile-2',
    familyId: 'family-1',
    firstName: 'Sunita',
    lastName: 'Sharma',
    dateOfBirth: '1958-07-22',
    gender: 'female',
    bloodGroup: 'O+',
    avatarUrl: '',
    xp: 0,
    level: 1,
    phone: '+91 98765 00002',
    conditions: [
      { id: 'c-4', name: 'Hypothyroidism', diagnosedDate: '2012-04-15', status: 'managed', notes: 'TSH checked every 6 months' },
      { id: 'c-5', name: 'Vitamin D Deficiency', diagnosedDate: '2021-09-01', status: 'active', notes: 'Supplementing' },
    ],
    allergies: [
      { id: 'a-3', name: 'Sulfa drugs', severity: 'moderate', reaction: 'Skin rash' },
    ],
    surgeries: [],
    medicalHistory: ['Menopause at 52', 'Regular exercise', 'Vegetarian'],
    emergencyContacts: [
      { id: 'ec-3', name: 'Rahul Sharma', relationship: 'Son', phone: '+91 98765 43210', isPrimary: true },
      { id: 'ec-4', name: 'Neha Sharma', relationship: 'Daughter', phone: '+1 555 0123', isPrimary: false },
    ],
    createdAt: daysAgo(90),
    updatedAt: now,
  },
  {
    id: 'profile-3',
    familyId: 'family-1',
    firstName: 'Priya',
    lastName: 'Sharma',
    dateOfBirth: '1992-11-08',
    gender: 'female',
    bloodGroup: 'A+',
    avatarUrl: '',
    xp: 0,
    level: 1,
    phone: '+91 98765 43211',
    conditions: [],
    allergies: [
      { id: 'a-4', name: 'Peanuts', severity: 'moderate', reaction: 'Hives' },
    ],
    surgeries: [],
    medicalHistory: ['First pregnancy', 'No chronic conditions'],
    emergencyContacts: [
      { id: 'ec-5', name: 'Rahul Sharma', relationship: 'Husband', phone: '+91 98765 43210', isPrimary: true },
    ],
    createdAt: daysAgo(85),
    updatedAt: now,
  },
  {
    id: 'profile-4',
    familyId: 'family-1',
    firstName: 'Arjun',
    lastName: 'Sharma',
    dateOfBirth: '2020-03-25',
    gender: 'male',
    bloodGroup: 'A+',
    avatarUrl: '',
    xp: 0,
    level: 1,
    conditions: [],
    allergies: [],
    surgeries: [],
    medicalHistory: ['Born full-term', 'Normal development', 'All vaccinations up to date'],
    emergencyContacts: [
      { id: 'ec-6', name: 'Rahul Sharma', relationship: 'Father', phone: '+91 98765 43210', isPrimary: true },
      { id: 'ec-7', name: 'Priya Sharma', relationship: 'Mother', phone: '+91 98765 43211', isPrimary: false },
    ],
    createdAt: daysAgo(60),
    updatedAt: now,
  },
];

// ── Medications ─────────────────────────────────────────────

export const mockMedications: Medication[] = [
  // Ramesh's medications
  {
    id: 'med-1', profileId: 'profile-1', name: 'Metformin', dosage: '500mg',
    frequency: 'Twice daily', timesOfDay: ['morning', 'evening'],
    startDate: '2015-06-15', active: true, prescribedBy: 'Dr. Anil Gupta',
    purpose: 'Controls blood sugar levels in Type 2 Diabetes',
    sideEffects: ['Nausea', 'Diarrhea', 'Stomach upset'],
    instructions: 'Take with meals',
    createdAt: daysAgo(90), updatedAt: now,
  },
  {
    id: 'med-2', profileId: 'profile-1', name: 'Amlodipine', dosage: '5mg',
    frequency: 'Once daily', timesOfDay: ['morning'],
    startDate: '2018-02-01', active: true, prescribedBy: 'Dr. Anil Gupta',
    purpose: 'Controls high blood pressure',
    sideEffects: ['Swelling in ankles', 'Dizziness', 'Flushing'],
    instructions: 'Take in the morning',
    createdAt: daysAgo(90), updatedAt: now,
  },
  {
    id: 'med-3', profileId: 'profile-1', name: 'Glimepiride', dosage: '2mg',
    frequency: 'Once daily', timesOfDay: ['morning'],
    startDate: '2020-03-01', active: true, prescribedBy: 'Dr. Anil Gupta',
    purpose: 'Helps pancreas produce more insulin',
    sideEffects: ['Low blood sugar', 'Weight gain', 'Dizziness'],
    instructions: 'Take before breakfast',
    createdAt: daysAgo(90), updatedAt: now,
  },
  {
    id: 'med-4', profileId: 'profile-1', name: 'Rosuvastatin', dosage: '10mg',
    frequency: 'Once daily', timesOfDay: ['night'],
    startDate: '2019-07-15', active: true, prescribedBy: 'Dr. Anil Gupta',
    purpose: 'Lowers cholesterol levels',
    sideEffects: ['Muscle pain', 'Headache', 'Nausea'],
    instructions: 'Take at bedtime',
    createdAt: daysAgo(90), updatedAt: now,
  },
  {
    id: 'med-5', profileId: 'profile-1', name: 'Glucosamine', dosage: '1500mg',
    frequency: 'Once daily', timesOfDay: ['afternoon'],
    startDate: '2021-01-01', active: true, prescribedBy: 'Dr. Meera Patel',
    purpose: 'Joint health supplement for osteoarthritis',
    sideEffects: ['Mild stomach upset'],
    instructions: 'Take with lunch',
    createdAt: daysAgo(60), updatedAt: now,
  },
  // Sunita's medications
  {
    id: 'med-6', profileId: 'profile-2', name: 'Levothyroxine', dosage: '50mcg',
    frequency: 'Once daily', timesOfDay: ['morning'],
    startDate: '2012-05-01', active: true, prescribedBy: 'Dr. Shalini Rao',
    purpose: 'Thyroid hormone replacement for hypothyroidism',
    sideEffects: ['Insomnia', 'Increased appetite', 'Tremors'],
    instructions: 'Take on empty stomach, 30 min before food',
    createdAt: daysAgo(90), updatedAt: now,
  },
  {
    id: 'med-7', profileId: 'profile-2', name: 'Vitamin D3', dosage: '60000 IU',
    frequency: 'Once weekly', timesOfDay: ['morning'],
    startDate: '2021-10-01', active: true, prescribedBy: 'Dr. Shalini Rao',
    purpose: 'Corrects Vitamin D deficiency',
    sideEffects: ['Nausea', 'Constipation'],
    instructions: 'Take with fatty meal once a week (Sunday)',
    createdAt: daysAgo(90), updatedAt: now,
  },
  {
    id: 'med-8', profileId: 'profile-2', name: 'Calcium + D3', dosage: '500mg',
    frequency: 'Twice daily', timesOfDay: ['morning', 'night'],
    startDate: '2021-10-01', active: true, prescribedBy: 'Dr. Shalini Rao',
    purpose: 'Bone health supplement',
    sideEffects: ['Constipation', 'Gas'],
    instructions: 'Take with meals',
    createdAt: daysAgo(90), updatedAt: now,
  },
  // Priya's pregnancy supplements
  {
    id: 'med-9', profileId: 'profile-3', name: 'Folic Acid', dosage: '5mg',
    frequency: 'Once daily', timesOfDay: ['morning'],
    startDate: daysAgo(120).split('T')[0], active: true, prescribedBy: 'Dr. Kavitha Reddy',
    purpose: 'Prevents neural tube defects in pregnancy',
    sideEffects: ['Mild nausea'],
    instructions: 'Take in the morning with water',
    createdAt: daysAgo(85), updatedAt: now,
  },
  {
    id: 'med-10', profileId: 'profile-3', name: 'Iron + Folic Acid', dosage: '100mg + 500mcg',
    frequency: 'Once daily', timesOfDay: ['afternoon'],
    startDate: daysAgo(60).split('T')[0], active: true, prescribedBy: 'Dr. Kavitha Reddy',
    purpose: 'Prevents anemia during pregnancy',
    sideEffects: ['Dark stools', 'Constipation', 'Nausea'],
    instructions: 'Take after lunch with vitamin C-rich juice',
    createdAt: daysAgo(60), updatedAt: now,
  },
];

// ── Adherence Logs (last 7 days for Ramesh) ────────────────

function generateAdherenceLogs(): AdherenceLog[] {
  const logs: AdherenceLog[] = [];
  const rameshMeds = mockMedications.filter(m => m.profileId === 'profile-1');

  for (let day = 0; day < 7; day++) {
    const date = new Date();
    date.setDate(date.getDate() - day);
    const dateStr = date.toISOString().split('T')[0];

    rameshMeds.forEach(med => {
      med.timesOfDay.forEach(tod => {
        const isMissed = (day === 1 && med.id === 'med-2') || (day === 2 && med.id === 'med-2');
        logs.push({
          id: `log-${med.id}-${dateStr}-${tod}`,
          medicationId: med.id,
          profileId: med.profileId,
          date: dateStr,
          timeOfDay: tod,
          status: day === 0 && tod !== 'morning' ? 'pending' : isMissed ? 'missed' : 'taken',
          loggedAt: date.toISOString(),
        });
      });
    });
  }

  return logs;
}

export const mockAdherenceLogs: AdherenceLog[] = generateAdherenceLogs();

// ── Appointments ────────────────────────────────────────────

export const mockAppointments: Appointment[] = [
  {
    id: 'apt-1', profileId: 'profile-1', title: 'Diabetes Check-up',
    doctorName: 'Dr. Anil Gupta', hospital: 'Apollo Hospital',
    location: 'Jubilee Hills, Hyderabad', type: 'doctor-visit', status: 'upcoming',
    dateTime: daysFromNow(2), notes: 'Carry latest HbA1c report',
    reminders: [{ id: 'r-1', type: 'days', value: 1, enabled: true }],
    createdAt: daysAgo(10), updatedAt: now,
  },
  {
    id: 'apt-2', profileId: 'profile-1', title: 'Blood Sugar Test (Fasting)',
    doctorName: '', hospital: 'Vijaya Diagnostics',
    location: 'Banjara Hills', type: 'lab-test', status: 'upcoming',
    dateTime: daysFromNow(1), notes: '12-hour fasting required',
    reminders: [{ id: 'r-2', type: 'hours', value: 2, enabled: true }],
    createdAt: daysAgo(5), updatedAt: now,
  },
  {
    id: 'apt-3', profileId: 'profile-2', title: 'Thyroid Function Test',
    doctorName: '', hospital: 'SRL Diagnostics',
    location: 'Madhapur', type: 'lab-test', status: 'upcoming',
    dateTime: daysFromNow(5), notes: 'No fasting required',
    reminders: [{ id: 'r-3', type: 'days', value: 1, enabled: true }],
    createdAt: daysAgo(3), updatedAt: now,
  },
  {
    id: 'apt-4', profileId: 'profile-3', title: '20-Week Anomaly Scan',
    doctorName: 'Dr. Kavitha Reddy', hospital: 'Rainbow Hospital',
    location: 'Banjara Hills', type: 'pregnancy-checkup', status: 'upcoming',
    dateTime: daysFromNow(7), notes: 'Detailed ultrasound scan',
    reminders: [{ id: 'r-4', type: 'days', value: 2, enabled: true }],
    createdAt: daysAgo(7), updatedAt: now,
  },
  {
    id: 'apt-5', profileId: 'profile-4', title: 'Booster Vaccination',
    doctorName: 'Dr. Priyanka Desai', hospital: 'Care Hospital',
    location: 'Hi-Tech City', type: 'vaccination', status: 'upcoming',
    dateTime: daysFromNow(14),
    reminders: [{ id: 'r-5', type: 'days', value: 3, enabled: true }],
    createdAt: daysAgo(2), updatedAt: now,
  },
  {
    id: 'apt-6', profileId: 'profile-1', title: 'Knee X-Ray',
    doctorName: 'Dr. Meera Patel', hospital: 'KIMS Hospital',
    location: 'Secunderabad', type: 'doctor-visit', status: 'completed',
    dateTime: daysAgo(10), notes: 'Both knees, standing AP and lateral views',
    reminders: [],
    createdAt: daysAgo(20), updatedAt: daysAgo(10),
  },
];

// ── Health Documents ────────────────────────────────────────

export const mockDocuments: HealthDocument[] = [
  {
    id: 'doc-1', profileId: 'profile-1', uploadedBy: 'user-1',
    category: 'lab-report', title: 'HbA1c Test Report',
    description: 'Quarterly diabetes monitoring', fileUrl: '/mock/report1.pdf',
    fileType: 'application/pdf', fileSize: 245000,
    aiSummary: 'HbA1c level is 8.2%, which is above the recommended target of 7% for most adults with diabetes. This indicates that blood sugar control over the past 2-3 months has been suboptimal. Fasting glucose is 156 mg/dL (recommended: below 130 mg/dL). Consider discussing medication adjustment with your doctor.',
    tags: ['diabetes', 'blood-test', 'quarterly'],
    date: daysAgo(3).split('T')[0],
    createdAt: daysAgo(3), updatedAt: now,
  },
  {
    id: 'doc-2', profileId: 'profile-1', uploadedBy: 'user-1',
    category: 'prescription', title: 'Dr. Gupta - Diabetes Prescription',
    description: 'Updated prescription after quarterly review',
    fileUrl: '/mock/prescription1.pdf', fileType: 'application/pdf', fileSize: 180000,
    tags: ['diabetes', 'prescription'],
    date: daysAgo(5).split('T')[0],
    createdAt: daysAgo(5), updatedAt: now,
  },
  {
    id: 'doc-3', profileId: 'profile-2', uploadedBy: 'user-1',
    category: 'lab-report', title: 'Thyroid Function Test',
    description: 'TSH, T3, T4 levels', fileUrl: '/mock/report2.pdf',
    fileType: 'application/pdf', fileSize: 198000,
    aiSummary: 'TSH level is 4.8 mIU/L, which is slightly above the normal range (0.4-4.0 mIU/L). T3 and T4 levels are within normal limits. This suggests the current dose of Levothyroxine may need a slight adjustment. Recommend discussing with your endocrinologist.',
    tags: ['thyroid', 'blood-test'],
    date: daysAgo(15).split('T')[0],
    createdAt: daysAgo(15), updatedAt: now,
  },
  {
    id: 'doc-4', profileId: 'profile-3', uploadedBy: 'user-2',
    category: 'scan', title: 'NT Scan Report (12 weeks)',
    description: 'First trimester nuchal translucency scan',
    fileUrl: '/mock/scan1.pdf', fileType: 'application/pdf', fileSize: 520000,
    aiSummary: 'Nuchal translucency measurement is 1.3mm, which is within normal range (below 3.5mm). Crown-rump length corresponds to 12 weeks 3 days gestational age. Single live intrauterine pregnancy with normal cardiac activity noted.',
    tags: ['pregnancy', 'scan', 'ultrasound'],
    date: daysAgo(30).split('T')[0],
    createdAt: daysAgo(30), updatedAt: now,
  },
  {
    id: 'doc-5', profileId: 'profile-4', uploadedBy: 'user-1',
    category: 'other', title: 'Vaccination Record',
    description: 'Complete vaccination history', fileUrl: '/mock/vaccination.pdf',
    fileType: 'application/pdf', fileSize: 150000,
    tags: ['vaccination', 'pediatric'],
    date: daysAgo(60).split('T')[0],
    createdAt: daysAgo(60), updatedAt: now,
  },
];

// ── Prescription Analyses ───────────────────────────────────

export const mockPrescriptionAnalyses: PrescriptionAnalysis[] = [
  {
    id: 'rx-1', profileId: 'profile-1', documentId: 'doc-2',
    imageUrl: '/mock/prescription1.pdf', doctorName: 'Dr. Anil Gupta',
    date: daysAgo(5).split('T')[0],
    medicines: [
      {
        id: 'em-1', name: 'Metformin SR', dosage: '500mg', frequency: 'Twice daily',
        duration: 'Ongoing', purpose: 'Controls blood sugar levels by improving insulin sensitivity',
        sideEffects: ['Nausea', 'Diarrhea', 'Metallic taste', 'Stomach cramps'],
        instructions: 'Take with meals. Do not crush or chew.',
      },
      {
        id: 'em-2', name: 'Glimepiride', dosage: '2mg', frequency: 'Once daily (before breakfast)',
        duration: 'Ongoing', purpose: 'Stimulates pancreas to produce more insulin',
        sideEffects: ['Low blood sugar', 'Weight gain', 'Dizziness'],
        instructions: 'Take 15-30 minutes before breakfast. Carry sugar/candy for hypoglycemia.',
      },
      {
        id: 'em-3', name: 'Amlodipine', dosage: '5mg', frequency: 'Once daily',
        duration: 'Ongoing', purpose: 'Calcium channel blocker that relaxes blood vessels to lower BP',
        sideEffects: ['Ankle swelling', 'Dizziness', 'Flushing', 'Fatigue'],
        instructions: 'Take at the same time each day.',
      },
    ],
    aiNotes: 'This prescription is a standard combination for managing Type 2 Diabetes with Hypertension. Metformin and Glimepiride work together to control blood sugar through different mechanisms. Amlodipine helps maintain blood pressure within safe ranges.',
    disclaimer: 'This information is AI-generated for educational purposes only. It does not constitute medical advice, diagnosis, or treatment. Always consult your healthcare provider before making any medical decisions.',
    createdAt: daysAgo(5), updatedAt: now,
  },
];

// ── Pregnancy Profile ───────────────────────────────────────

export const mockPregnancyProfile: PregnancyProfile = {
  id: 'preg-1',
  profileId: 'profile-3',
  dueDate: daysFromNow(140).split('T')[0],
  lastPeriodDate: daysAgo(140).split('T')[0],
  currentWeek: 20,
  trimester: 2,
  weightLog: [
    { id: 'w-1', date: daysAgo(120).split('T')[0], weight: 55, unit: 'kg' },
    { id: 'w-2', date: daysAgo(90).split('T')[0], weight: 56.5, unit: 'kg' },
    { id: 'w-3', date: daysAgo(60).split('T')[0], weight: 58, unit: 'kg' },
    { id: 'w-4', date: daysAgo(30).split('T')[0], weight: 60, unit: 'kg' },
    { id: 'w-5', date: daysAgo(7).split('T')[0], weight: 61.5, unit: 'kg' },
  ],
  kickCounts: [
    { id: 'k-1', date: daysAgo(2).split('T')[0], startTime: '10:00', endTime: '10:30', count: 8 },
    { id: 'k-2', date: daysAgo(1).split('T')[0], startTime: '11:00', endTime: '11:25', count: 12 },
  ],
  supplements: [
    { id: 'sup-1', name: 'Folic Acid', dosage: '5mg', frequency: 'Daily', active: true },
    { id: 'sup-2', name: 'Iron', dosage: '100mg', frequency: 'Daily', active: true },
    { id: 'sup-3', name: 'Calcium', dosage: '500mg', frequency: 'Twice daily', active: true },
    { id: 'sup-4', name: 'DHA Omega-3', dosage: '200mg', frequency: 'Daily', active: true },
  ],
  milestones: [],
  createdAt: daysAgo(120),
  updatedAt: now,
};

// ── Activity Timeline ───────────────────────────────────────

export const mockActivities: ActivityItem[] = [
  {
    id: 'act-1', familyId: 'family-1', profileId: 'profile-1', profileName: 'Ramesh Sharma',
    type: 'report-uploaded', title: 'HbA1c report uploaded',
    description: 'Quarterly diabetes monitoring report', createdAt: daysAgo(3), updatedAt: daysAgo(3),
  },
  {
    id: 'act-2', familyId: 'family-1', profileId: 'profile-1', profileName: 'Ramesh Sharma',
    type: 'medicine-missed', title: 'Missed Amlodipine (Morning)',
    description: 'BP medicine missed for 2 consecutive days', createdAt: daysAgo(1), updatedAt: daysAgo(1),
  },
  {
    id: 'act-3', familyId: 'family-1', profileId: 'profile-3', profileName: 'Priya Sharma',
    type: 'pregnancy-milestone', title: 'Week 20 — Halfway there! 🎉',
    description: 'Baby is the size of a banana', createdAt: daysAgo(1), updatedAt: daysAgo(1),
  },
  {
    id: 'act-4', familyId: 'family-1', profileId: 'profile-1', profileName: 'Ramesh Sharma',
    type: 'appointment-booked', title: 'Diabetes check-up scheduled',
    description: 'Dr. Anil Gupta at Apollo Hospital', createdAt: daysAgo(5), updatedAt: daysAgo(5),
  },
  {
    id: 'act-5', familyId: 'family-1', profileId: 'profile-2', profileName: 'Sunita Sharma',
    type: 'medicine-taken', title: 'All medicines taken today ✅',
    description: 'Levothyroxine, Calcium, Vitamin D3', createdAt: daysAgo(0), updatedAt: daysAgo(0),
  },
  {
    id: 'act-6', familyId: 'family-1', profileId: 'profile-4', profileName: 'Arjun Sharma',
    type: 'appointment-booked', title: 'Booster vaccination scheduled',
    description: 'Care Hospital, Hi-Tech City', createdAt: daysAgo(2), updatedAt: daysAgo(2),
  },
];

// ── Notifications ───────────────────────────────────────────

export const mockNotifications: Notification[] = [
  {
    id: 'notif-1', type: 'missed-medicine',
    title: '⚠️ Dad missed BP medicine',
    message: 'Ramesh Sharma has missed Amlodipine for 2 consecutive days.',
    read: false, timestamp: daysAgo(0), actionUrl: '/medications', profileId: 'profile-1',
  },
  {
    id: 'notif-2', type: 'appointment-reminder',
    title: '🔬 Lab test tomorrow',
    message: 'Fasting blood sugar test at Vijaya Diagnostics. 12-hour fasting required.',
    read: false, timestamp: daysAgo(0), actionUrl: '/appointments', profileId: 'profile-1',
  },
  {
    id: 'notif-3', type: 'health-alert',
    title: '📊 HbA1c above target',
    message: 'Ramesh\'s latest HbA1c is 8.2% (target: below 7%). Discuss with doctor.',
    read: false, timestamp: daysAgo(3), actionUrl: '/vault', profileId: 'profile-1',
  },
  {
    id: 'notif-4', type: 'family-update',
    title: '🤰 Priya reached Week 20!',
    message: 'Halfway through pregnancy! Anomaly scan due next week.',
    read: true, timestamp: daysAgo(1), actionUrl: '/pregnancy', profileId: 'profile-3',
  },
  {
    id: 'notif-5', type: 'medicine-reminder',
    title: '💊 Evening medicines due',
    message: 'Ramesh: Metformin 500mg, Rosuvastatin 10mg',
    read: true, timestamp: daysAgo(0), actionUrl: '/medications', profileId: 'profile-1',
  },
];

// ── AI Chat History ─────────────────────────────────────────

export const mockAIConversations = [
  {
    id: 'conv-1',
    profileId: 'profile-1',
    title: 'Understanding HbA1c Report',
    messages: [
      {
        id: 'msg-1', role: 'user' as const,
        content: 'My father\'s HbA1c came back at 8.2%. What does this mean?',
        timestamp: daysAgo(3),
      },
      {
        id: 'msg-2', role: 'assistant' as const,
        content: `**HbA1c of 8.2% — What it means:**

HbA1c (Glycated Hemoglobin) measures your average blood sugar level over the past 2-3 months. Here's how to understand the reading:

📊 **Your father's result: 8.2%**

| Range | Category |
|-------|----------|
| Below 5.7% | Normal |
| 5.7% - 6.4% | Pre-diabetes |
| 6.5% and above | Diabetes |
| **Target for diabetics** | **Below 7%** |

**What 8.2% indicates:**
- Blood sugar has been higher than the recommended target
- Average blood glucose over 3 months ≈ 189 mg/dL
- This is above the typical target of below 7% (154 mg/dL average)

**What you can discuss with the doctor:**
1. Whether medication dosage needs adjustment
2. Dietary changes that might help
3. How often to recheck
4. Whether any additional tests are needed

⚠️ *This information is AI-generated for educational purposes only. Please consult your father's doctor for personalized medical advice and treatment decisions.*`,
        timestamp: daysAgo(3),
      },
    ],
    createdAt: daysAgo(3),
    updatedAt: daysAgo(3),
  },
];

// ── Mock Vaccinations ───────────────────────────────────────

export const mockVaccinations: Vaccination[] = [
  {
    id: 'vac-1',
    profileId: 'profile-4', // Arjun (child)
    name: 'BCG (Tuberculosis)',
    targetAge: 'Birth',
    dueDate: daysAgo(60), // Born 2 months ago
    completedDate: daysAgo(59),
    status: 'completed',
    hospital: 'Apollo Cradle',
    batchNumber: 'BCG-8291X',
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 'vac-2',
    profileId: 'profile-4',
    name: 'OPV 0 (Oral Polio)',
    targetAge: 'Birth',
    dueDate: daysAgo(60),
    completedDate: daysAgo(59),
    status: 'completed',
    hospital: 'Apollo Cradle',
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 'vac-3',
    profileId: 'profile-4',
    name: 'Hepatitis B 1',
    targetAge: 'Birth',
    dueDate: daysAgo(60),
    completedDate: daysAgo(59),
    status: 'completed',
    hospital: 'Apollo Cradle',
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 'vac-4',
    profileId: 'profile-4',
    name: 'DTP 1 (Diphtheria, Tetanus, Pertussis)',
    targetAge: '6 Weeks',
    dueDate: daysAgo(18),
    completedDate: daysAgo(17),
    status: 'completed',
    hospital: 'Care Hospital',
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 'vac-5',
    profileId: 'profile-4',
    name: 'IPV 1 (Inactivated Polio)',
    targetAge: '6 Weeks',
    dueDate: daysAgo(18),
    completedDate: daysAgo(17),
    status: 'completed',
    hospital: 'Care Hospital',
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 'vac-6',
    profileId: 'profile-4',
    name: 'Rotavirus 1',
    targetAge: '6 Weeks',
    dueDate: daysAgo(18),
    completedDate: daysAgo(17),
    status: 'completed',
    hospital: 'Care Hospital',
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 'vac-7',
    profileId: 'profile-4',
    name: 'DTP 2',
    targetAge: '10 Weeks',
    dueDate: daysFromNow(10),
    status: 'upcoming',
    hospital: 'Care Hospital',
    createdAt: now,
    updatedAt: now,
  },
];

// ── Mock Health Metrics ─────────────────────────────────────

export const mockHealthMetrics: HealthMetric[] = [
  // Father's HbA1c Trend (Deteriorating)
  {
    id: 'hm-1',
    profileId: 'profile-1',
    type: 'hba1c',
    value: 6.5,
    unit: '%',
    date: daysAgo(730),
    trend: 'stable',
    interpretation: 'Good control',
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 'hm-2',
    profileId: 'profile-1',
    type: 'hba1c',
    value: 7.1,
    unit: '%',
    date: daysAgo(365),
    trend: 'deteriorating',
    interpretation: 'Borderline control',
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 'hm-3',
    profileId: 'profile-1',
    type: 'hba1c',
    value: 8.2,
    unit: '%',
    date: daysAgo(3),
    trend: 'deteriorating',
    interpretation: 'Poor control. Consult doctor.',
    sourceDocumentId: 'doc-1',
    createdAt: now,
    updatedAt: now,
  },
  // Mother's Systolic BP Trend
  {
    id: 'hm-4',
    profileId: 'profile-2',
    type: 'bp_systolic',
    value: 135,
    unit: 'mmHg',
    date: daysAgo(180),
    trend: 'deteriorating',
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 'hm-5',
    profileId: 'profile-2',
    type: 'bp_systolic',
    value: 125,
    unit: 'mmHg',
    date: daysAgo(30),
    trend: 'improving',
    interpretation: 'Medication effective',
    createdAt: now,
    updatedAt: now,
  },
  // Pregnancy Weight (Priya)
  {
    id: 'hm-6',
    profileId: 'profile-3',
    type: 'weight',
    value: 55,
    unit: 'kg',
    date: daysAgo(120),
    trend: 'stable',
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 'hm-7',
    profileId: 'profile-3',
    type: 'weight',
    value: 58,
    unit: 'kg',
    date: daysAgo(60),
    trend: 'stable',
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 'hm-8',
    profileId: 'profile-3',
    type: 'weight',
    value: 61.5,
    unit: 'kg',
    date: daysAgo(7),
    trend: 'stable',
    createdAt: now,
    updatedAt: now,
  },
];
