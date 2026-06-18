// ============================================================
// Intelligent Vaccination Hub Database
// Based on WHO and IAP (Indian Academy of Pediatrics) Guidelines
// ============================================================

export type VaccineCategory = 'birth' | 'infant' | 'toddler' | 'child' | 'adolescent' | 'adult' | 'pregnancy';

export interface VaccineInfo {
  id: string;
  name: string;
  fullName: string;
  diseasePrevented: string;
  plainEnglishPurpose: string;
  targetAges: {
    minMonths: number;
    maxMonths: number;
    label: string; // e.g., "Birth", "6 Weeks", "Before Pregnancy"
  }[];
  dosesRequired: number;
  commonSideEffects: string[];
  category: VaccineCategory;
  isMandatory: boolean; // Based on National Immunization Schedule
  imageUrl?: string;
}

export const VACCINE_DATABASE: VaccineInfo[] = [
  // ── BIRTH ──
  {
    id: 'bcg',
    name: 'BCG',
    fullName: 'Bacillus Calmette–Guérin',
    diseasePrevented: 'Tuberculosis (TB)',
    plainEnglishPurpose: 'Protects against Tuberculosis, a severe bacterial infection that primarily attacks the lungs and can spread to the brain in infants.',
    targetAges: [{ minMonths: 0, maxMonths: 1, label: 'At Birth' }],
    dosesRequired: 1,
    commonSideEffects: ['A small red blister at the injection site that heals into a tiny scar', 'Mild fever'],
    category: 'birth',
    isMandatory: true,
    imageUrl: '/images/vaccines/bcg.png',
  },
  {
    id: 'opv_0',
    name: 'OPV 0',
    fullName: 'Oral Polio Vaccine',
    diseasePrevented: 'Polio',
    plainEnglishPurpose: 'Protects against Poliovirus, a highly infectious disease that can cause irreversible paralysis. Given as oral drops.',
    targetAges: [{ minMonths: 0, maxMonths: 0.5, label: 'At Birth' }],
    dosesRequired: 1, // Dose 0
    commonSideEffects: ['Extremely rare: mild fever or loose stools'],
    category: 'birth',
    isMandatory: true,
    imageUrl: '/images/vaccines/polio.png',
  },
  {
    id: 'hepb_1',
    name: 'Hep B (Dose 1)',
    fullName: 'Hepatitis B Vaccine',
    diseasePrevented: 'Hepatitis B',
    plainEnglishPurpose: 'Prevents Hepatitis B, a serious viral infection that attacks the liver. Essential at birth to prevent mother-to-child transmission.',
    targetAges: [{ minMonths: 0, maxMonths: 1, label: 'At Birth' }],
    dosesRequired: 3,
    commonSideEffects: ['Soreness where the shot was given', 'Low-grade fever'],
    category: 'birth',
    isMandatory: true,
  },

  // ── 6, 10, 14 WEEKS (Infant) ──
  {
    id: 'pentavalent_1_2_3',
    name: 'Pentavalent / DTwP',
    fullName: 'Diphtheria, Tetanus, Pertussis, Hib, Hep B',
    diseasePrevented: '5 diseases: Diphtheria, Tetanus, Whooping Cough, Hib (Brain Fever), Hepatitis B',
    plainEnglishPurpose: 'A 5-in-1 combo shot. Protects against Whooping Cough (violent coughing), Tetanus (lockjaw), and Hib (which causes deadly brain/spinal cord swelling).',
    targetAges: [
      { minMonths: 1.5, maxMonths: 2, label: '6 Weeks' },
      { minMonths: 2.5, maxMonths: 3, label: '10 Weeks' },
      { minMonths: 3.5, maxMonths: 4, label: '14 Weeks' }
    ],
    dosesRequired: 3,
    commonSideEffects: ['Fever (very common)', 'Irritability and crying', 'Swelling/redness at the injection site'],
    category: 'infant',
    isMandatory: true,
    imageUrl: '/images/vaccines/combo.png',
  },
  {
    id: 'rotavirus',
    name: 'Rotavirus (RV)',
    fullName: 'Rotavirus Vaccine',
    diseasePrevented: 'Severe Diarrhea',
    plainEnglishPurpose: 'Given as sweet oral drops to prevent Rotavirus, the leading cause of severe, dehydrating diarrhea in babies.',
    targetAges: [
      { minMonths: 1.5, maxMonths: 2, label: '6 Weeks' },
      { minMonths: 2.5, maxMonths: 3, label: '10 Weeks' },
      { minMonths: 3.5, maxMonths: 4, label: '14 Weeks' }
    ],
    dosesRequired: 3,
    commonSideEffects: ['Mild fussiness', 'Temporary mild diarrhea or vomiting'],
    category: 'infant',
    isMandatory: true,
  },
  {
    id: 'pcv',
    name: 'PCV',
    fullName: 'Pneumococcal Conjugate Vaccine',
    diseasePrevented: 'Pneumonia and Meningitis',
    plainEnglishPurpose: 'Protects against pneumococcal bacteria, a major cause of severe lung infections (Pneumonia), ear infections, and brain infections.',
    targetAges: [
      { minMonths: 1.5, maxMonths: 2, label: '6 Weeks' },
      { minMonths: 3.5, maxMonths: 4, label: '14 Weeks' },
      { minMonths: 9, maxMonths: 12, label: '9 Months (Booster)' }
    ],
    dosesRequired: 3,
    commonSideEffects: ['Drowsiness', 'Loss of appetite', 'Mild fever', 'Redness at injection site'],
    category: 'infant',
    isMandatory: true,
  },

  // ── 6-9 MONTHS ──
  {
    id: 'typhoid',
    name: 'Typhoid (TCV)',
    fullName: 'Typhoid Conjugate Vaccine',
    diseasePrevented: 'Typhoid Fever',
    plainEnglishPurpose: 'Crucial in developing nations. Prevents Typhoid fever, a dangerous disease spread through contaminated food and water.',
    targetAges: [{ minMonths: 6, maxMonths: 9, label: '6-9 Months' }],
    dosesRequired: 1,
    commonSideEffects: ['Soreness', 'Fever', 'Headache (in older children)'],
    category: 'infant',
    isMandatory: false, // Recommended by IAP, optional in some NIS
  },
  {
    id: 'mmr_1',
    name: 'MMR (Dose 1)',
    fullName: 'Measles, Mumps, Rubella',
    diseasePrevented: 'Measles, Mumps, Rubella (German Measles)',
    plainEnglishPurpose: 'A critical 3-in-1 vaccine. Prevents Measles (severe rash and lung infection), Mumps (painful swollen glands), and Rubella.',
    targetAges: [{ minMonths: 9, maxMonths: 12, label: '9 Months' }],
    dosesRequired: 2,
    commonSideEffects: ['Mild rash 1-2 weeks after the shot', 'Fever', 'Swollen glands in cheeks/neck'],
    category: 'infant',
    isMandatory: true,
    imageUrl: '/images/vaccines/mmr.png',
  },

  // ── 12-18 MONTHS (Toddler) ──
  {
    id: 'hepa',
    name: 'Hepatitis A',
    fullName: 'Hepatitis A Vaccine',
    diseasePrevented: 'Hepatitis A',
    plainEnglishPurpose: 'Prevents Hepatitis A, a liver disease caused by contaminated food and water.',
    targetAges: [{ minMonths: 12, maxMonths: 18, label: '12-18 Months' }],
    dosesRequired: 2,
    commonSideEffects: ['Sore arm', 'Low fever', 'Loss of appetite'],
    category: 'toddler',
    isMandatory: true,
  },
  {
    id: 'chickenpox',
    name: 'Varicella',
    fullName: 'Chickenpox Vaccine',
    diseasePrevented: 'Chickenpox',
    plainEnglishPurpose: 'Prevents Chickenpox, a highly contagious disease causing itchy, blister-like rashes.',
    targetAges: [{ minMonths: 15, maxMonths: 18, label: '15 Months' }],
    dosesRequired: 2,
    commonSideEffects: ['Mild rash (up to a month after)', 'Soreness', 'Fever'],
    category: 'toddler',
    isMandatory: false,
  },

  // ── ADOLESCENT & ADULT (Pre-conception / Pregnancy) ──
  {
    id: 'hpv',
    name: 'HPV',
    fullName: 'Human Papillomavirus Vaccine',
    diseasePrevented: 'Cervical Cancer',
    plainEnglishPurpose: 'Given to girls (and boys) to prevent cervical cancer and other cancers caused by the HPV virus. Best given before becoming sexually active.',
    targetAges: [{ minMonths: 108, maxMonths: 180, label: '9-14 Years' }],
    dosesRequired: 2,
    commonSideEffects: ['Pain at injection site', 'Fainting (rare, usually from anxiety of the shot)'],
    category: 'adolescent',
    isMandatory: false, // Strongly recommended
  },
  {
    id: 'rubella_adult',
    name: 'Rubella (Pre-Pregnancy)',
    fullName: 'Rubella Vaccine',
    diseasePrevented: 'Congenital Rubella Syndrome',
    plainEnglishPurpose: 'Given to adult women BEFORE they get pregnant. If a pregnant woman gets Rubella, it can cause severe birth defects (deafness, heart problems) in the baby.',
    targetAges: [{ minMonths: 216, maxMonths: 480, label: 'Before Pregnancy' }],
    dosesRequired: 1,
    commonSideEffects: ['Mild fever', 'Slight rash', 'Temporary joint ache'],
    category: 'adult',
    isMandatory: false, // Strongly recommended pre-conception
    imageUrl: '/images/vaccines/adult.png',
  },
  {
    id: 'tdap_pregnancy',
    name: 'Tdap (During Pregnancy)',
    fullName: 'Tetanus, Diphtheria, Pertussis',
    diseasePrevented: 'Whooping Cough in Newborns',
    plainEnglishPurpose: 'Given during the third trimester of pregnancy (27-36 weeks). It helps the mother pass antibodies to the baby, protecting the newborn from Whooping Cough before they are old enough to get their own shots.',
    targetAges: [{ minMonths: 216, maxMonths: 600, label: 'During Pregnancy (3rd Trimester)' }],
    dosesRequired: 1,
    commonSideEffects: ['Sore arm', 'Body aches', 'Fatigue'],
    category: 'pregnancy',
    isMandatory: true,
    imageUrl: '/images/vaccines/adult.png',
  }
];
