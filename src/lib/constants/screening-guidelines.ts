// ============================================================
// Preventive Screening Guidelines
// Based on WHO, CDC, and Indian NHM recommendations
// ============================================================

export interface ScreeningGuideline {
  id: string;
  name: string;
  description: string;
  gender: 'male' | 'female' | 'all';
  minAge: number;
  maxAge: number;
  frequencyMonths: number;
  category: 'cancer' | 'cardiovascular' | 'metabolic' | 'vision' | 'dental' | 'bone' | 'general';
  icon: string;
  riskFactors: string[];
}

export const SCREENING_GUIDELINES: ScreeningGuideline[] = [
  // Cancer Screenings
  {
    id: 'mammogram',
    name: 'Mammogram (Breast Cancer)',
    description: 'X-ray of the breast to detect tumors early. Recommended every 1-2 years for women 40+.',
    gender: 'female',
    minAge: 40,
    maxAge: 75,
    frequencyMonths: 24,
    category: 'cancer',
    icon: '🎀',
    riskFactors: ['Family history of breast cancer', 'BRCA gene mutation', 'Previous breast biopsy'],
  },
  {
    id: 'pap_smear',
    name: 'Pap Smear / HPV Test (Cervical Cancer)',
    description: 'Screens for cervical cancer and HPV. Recommended every 3 years for women 21+, or every 5 years with HPV co-testing after 30.',
    gender: 'female',
    minAge: 21,
    maxAge: 65,
    frequencyMonths: 36,
    category: 'cancer',
    icon: '🔬',
    riskFactors: ['HPV infection', 'Smoking', 'Multiple sexual partners', 'Weakened immune system'],
  },
  {
    id: 'colonoscopy',
    name: 'Colonoscopy (Colon Cancer)',
    description: 'Visual exam of the colon to find and remove polyps before they become cancerous. Start at 45.',
    gender: 'all',
    minAge: 45,
    maxAge: 85,
    frequencyMonths: 120,
    category: 'cancer',
    icon: '🏥',
    riskFactors: ['Family history of colon cancer', 'Inflammatory bowel disease', 'History of polyps'],
  },
  {
    id: 'psa_test',
    name: 'PSA Test (Prostate Cancer)',
    description: 'Blood test that measures prostate-specific antigen. Discuss with doctor starting at 50 (or 45 with risk factors).',
    gender: 'male',
    minAge: 50,
    maxAge: 70,
    frequencyMonths: 24,
    category: 'cancer',
    icon: '🩺',
    riskFactors: ['Family history of prostate cancer', 'African American descent'],
  },
  {
    id: 'skin_check',
    name: 'Skin Cancer Check',
    description: 'Full-body skin exam by a dermatologist. Recommended annually for adults 35+, especially with risk factors.',
    gender: 'all',
    minAge: 35,
    maxAge: 100,
    frequencyMonths: 12,
    category: 'cancer',
    icon: '☀️',
    riskFactors: ['Fair skin', 'History of sunburns', 'Family history of melanoma', 'Many moles'],
  },

  // Cardiovascular
  {
    id: 'blood_pressure',
    name: 'Blood Pressure Check',
    description: 'Simple check for high blood pressure (hypertension). Should be done at every doctor visit, minimum yearly.',
    gender: 'all',
    minAge: 18,
    maxAge: 100,
    frequencyMonths: 12,
    category: 'cardiovascular',
    icon: '❤️',
    riskFactors: ['Overweight', 'High salt diet', 'Family history', 'Stress', 'Smoking'],
  },
  {
    id: 'lipid_panel',
    name: 'Lipid Panel (Cholesterol)',
    description: 'Blood test measuring total cholesterol, LDL, HDL, and triglycerides. Start at 20, repeat every 5 years.',
    gender: 'all',
    minAge: 20,
    maxAge: 100,
    frequencyMonths: 60,
    category: 'cardiovascular',
    icon: '🩸',
    riskFactors: ['Obesity', 'Diabetes', 'Family history of heart disease', 'Sedentary lifestyle'],
  },

  // Metabolic
  {
    id: 'diabetes_screening',
    name: 'Diabetes Screening (HbA1c / Fasting Sugar)',
    description: 'Blood test to check for pre-diabetes or diabetes. Start at 35, or earlier with risk factors.',
    gender: 'all',
    minAge: 35,
    maxAge: 100,
    frequencyMonths: 36,
    category: 'metabolic',
    icon: '🍬',
    riskFactors: ['Overweight/obese', 'Family history of diabetes', 'Gestational diabetes', 'PCOS', 'South Asian descent'],
  },
  {
    id: 'thyroid_check',
    name: 'Thyroid Function Test (TSH)',
    description: 'Blood test to check if thyroid is over/underactive. Recommended every 5 years for women 35+.',
    gender: 'all',
    minAge: 35,
    maxAge: 100,
    frequencyMonths: 60,
    category: 'metabolic',
    icon: '🦋',
    riskFactors: ['Family history of thyroid disease', 'Women (5x more common)', 'Autoimmune conditions'],
  },

  // Vision
  {
    id: 'eye_exam',
    name: 'Comprehensive Eye Exam',
    description: 'Full eye exam including glaucoma check. Every 2 years for adults 40+, yearly for diabetics.',
    gender: 'all',
    minAge: 40,
    maxAge: 100,
    frequencyMonths: 24,
    category: 'vision',
    icon: '👁️',
    riskFactors: ['Diabetes', 'Family history of glaucoma', 'High myopia', 'Over 60'],
  },

  // Dental
  {
    id: 'dental_checkup',
    name: 'Dental Checkup & Cleaning',
    description: 'Regular dental exam and cleaning to prevent cavities, gum disease, and oral cancer.',
    gender: 'all',
    minAge: 3,
    maxAge: 100,
    frequencyMonths: 6,
    category: 'dental',
    icon: '🦷',
    riskFactors: ['Smoking', 'Diabetes', 'Dry mouth', 'Poor oral hygiene'],
  },

  // Bone Health
  {
    id: 'bone_density',
    name: 'Bone Density Scan (DEXA)',
    description: 'Measures bone mineral density to screen for osteoporosis. Recommended for women 65+ and men 70+.',
    gender: 'female',
    minAge: 65,
    maxAge: 100,
    frequencyMonths: 24,
    category: 'bone',
    icon: '🦴',
    riskFactors: ['Post-menopausal', 'Low body weight', 'Family history', 'Long-term steroid use'],
  },

  // General
  {
    id: 'vitamin_d',
    name: 'Vitamin D Level Check',
    description: 'Blood test for Vitamin D deficiency — extremely common in India. Check every 1-2 years.',
    gender: 'all',
    minAge: 18,
    maxAge: 100,
    frequencyMonths: 24,
    category: 'general',
    icon: '☀️',
    riskFactors: ['Limited sun exposure', 'Dark skin', 'Vegetarian diet', 'Obesity'],
  },
  {
    id: 'hepatitis_b',
    name: 'Hepatitis B & C Screening',
    description: 'Blood test for Hepatitis B & C infection. One-time screening recommended for all adults.',
    gender: 'all',
    minAge: 18,
    maxAge: 79,
    frequencyMonths: 0, // one-time
    category: 'general',
    icon: '🛡️',
    riskFactors: ['Healthcare workers', 'Blood transfusion history', 'Tattoos', 'IV drug use'],
  },

  // Pediatric
  {
    id: 'child_hearing',
    name: 'Hearing Screening',
    description: 'Tests hearing ability. Critical at birth and at ages 4, 5, 6, 8, and 10.',
    gender: 'all',
    minAge: 0,
    maxAge: 12,
    frequencyMonths: 24,
    category: 'general',
    icon: '👂',
    riskFactors: ['Premature birth', 'Family history of hearing loss', 'Frequent ear infections'],
  },
  {
    id: 'child_vision',
    name: 'Vision Screening',
    description: 'Tests visual acuity. Recommended at ages 3-5 and then yearly during school years.',
    gender: 'all',
    minAge: 3,
    maxAge: 18,
    frequencyMonths: 12,
    category: 'vision',
    icon: '👓',
    riskFactors: ['Family history of eye problems', 'Premature birth', 'Screen time > 4 hours/day'],
  },
];

export const SCREENING_CATEGORIES = [
  { value: 'cancer', label: 'Cancer Screenings', color: '#EC4899', icon: '🎗️' },
  { value: 'cardiovascular', label: 'Heart & Blood', color: '#EF4444', icon: '❤️' },
  { value: 'metabolic', label: 'Metabolic', color: '#F59E0B', icon: '🧪' },
  { value: 'vision', label: 'Vision', color: '#3B82F6', icon: '👁️' },
  { value: 'dental', label: 'Dental', color: '#14B8A6', icon: '🦷' },
  { value: 'bone', label: 'Bone Health', color: '#8B5CF6', icon: '🦴' },
  { value: 'general', label: 'General', color: '#64748B', icon: '🏥' },
] as const;
