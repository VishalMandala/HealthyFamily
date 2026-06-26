// ============================================================
// HealthyFamily — Constants
// ============================================================

export const APP_NAME = 'HealthyFamily';
export const APP_DESCRIPTION = 'Family Healthcare Operating System';
export const APP_TAGLINE = 'One family. One health. One place.';

// ── Blood Group Options ─────────────────────────────────────
export const BLOOD_GROUPS = [
  'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'unknown',
] as const;

// ── Gender Options ──────────────────────────────────────────
export const GENDERS = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'other', label: 'Other' },
  { value: 'prefer-not-to-say', label: 'Prefer not to say' },
] as const;

// ── Family Roles ────────────────────────────────────────────
export const FAMILY_ROLES = [
  { value: 'owner', label: 'Owner', description: 'Full access and control' },
  { value: 'admin', label: 'Admin', description: 'Can manage members and settings' },
  { value: 'caregiver', label: 'Caregiver', description: 'Can view and update health data' },
  { value: 'patient', label: 'Patient', description: 'View own health data' },
] as const;

// ── Document Categories ─────────────────────────────────────
export const DOCUMENT_CATEGORIES = [
  { value: 'prescription', label: 'Prescription', icon: '💊', color: '#2563EB' },
  { value: 'lab-report', label: 'Lab Report', icon: '🔬', color: '#14B8A6' },
  { value: 'scan', label: 'Scan / Imaging', icon: '📷', color: '#8B5CF6' },
  { value: 'discharge-summary', label: 'Discharge Summary', icon: '🏥', color: '#F59E0B' },
  { value: 'insurance', label: 'Insurance', icon: '🛡️', color: '#22C55E' },
  { value: 'other', label: 'Other', icon: '📄', color: '#64748B' },
] as const;

// ── Appointment Types ───────────────────────────────────────
export const APPOINTMENT_TYPES = [
  { value: 'doctor-visit', label: 'Doctor Visit', icon: '👨‍⚕️', color: '#2563EB' },
  { value: 'lab-test', label: 'Lab Test', icon: '🔬', color: '#14B8A6' },
  { value: 'vaccination', label: 'Vaccination', icon: '💉', color: '#22C55E' },
  { value: 'pregnancy-checkup', label: 'Pregnancy Checkup', icon: '🤰', color: '#EC4899' },
  { value: 'follow-up', label: 'Follow-up', icon: '🔄', color: '#F59E0B' },
  { value: 'therapy', label: 'Therapy', icon: '🧠', color: '#8B5CF6' },
  { value: 'other', label: 'Other', icon: '📋', color: '#64748B' },
] as const;

// ── Time of Day Labels ──────────────────────────────────────
export const TIME_OF_DAY = [
  { value: 'morning', label: 'Morning', icon: '🌅', time: '8:00 AM' },
  { value: 'afternoon', label: 'Afternoon', icon: '☀️', time: '1:00 PM' },
  { value: 'evening', label: 'Evening', icon: '🌇', time: '6:00 PM' },
  { value: 'night', label: 'Night', icon: '🌙', time: '10:00 PM' },
] as const;

// ── AI Disclaimer ───────────────────────────────────────────
export const AI_DISCLAIMER =
  'This information is AI-generated for educational purposes only. It does not constitute medical advice, diagnosis, or treatment. Always consult your healthcare provider before making any medical decisions.';

// ── Pregnancy Week Data ─────────────────────────────────────
export const PREGNANCY_MILESTONES = [
  { week: 4, babySize: 'Poppy seed', size: '0.04 in', developments: ['Heart begins to form', 'Neural tube developing'] },
  { week: 8, babySize: 'Raspberry', size: '0.6 in', developments: ['Fingers and toes forming', 'Baby is moving'] },
  { week: 12, babySize: 'Lime', size: '2.1 in', developments: ['Reflexes developing', 'Vocal cords forming'] },
  { week: 16, babySize: 'Avocado', size: '4.6 in', developments: ['Can make facial expressions', 'Bones hardening'] },
  { week: 20, babySize: 'Banana', size: '6.5 in', developments: ['Can hear sounds', 'Gender may be visible on ultrasound'] },
  { week: 24, babySize: 'Corn', size: '11.8 in', developments: ['Lungs developing', 'Response to sounds'] },
  { week: 28, babySize: 'Eggplant', size: '14.8 in', developments: ['Eyes can open', 'Brain developing rapidly'] },
  { week: 32, babySize: 'Squash', size: '16.7 in', developments: ['Practicing breathing', 'Gaining weight'] },
  { week: 36, babySize: 'Papaya', size: '18.7 in', developments: ['Lungs nearly mature', 'Dropping into pelvis'] },
  { week: 40, babySize: 'Watermelon', size: '20 in', developments: ['Full term', 'Ready for birth'] },
] as const;

// ── Pregnancy Clinical Tests (Indian Healthcare Standards) ───
export const PREGNANCY_CLINICAL_TESTS = [
  {
    weekRange: [6, 8],
    name: 'First Ultrasound (Dating Scan)',
    description: 'Confirms pregnancy viability, gestational age, and heartbeat.',
    icon: '📷',
    urgency: 'routine' as const,
  },
  {
    weekRange: [9, 10],
    name: 'Blood Group, Rh Factor & CBC',
    description: 'Identifies blood type, anemia risk, and Rh incompatibility.',
    icon: '🩸',
    urgency: 'routine' as const,
  },
  {
    weekRange: [11, 13],
    name: 'NT Scan + Double Marker Test',
    description: 'Screens for Down syndrome and chromosomal abnormalities. Measures nuchal translucency.',
    icon: '🔬',
    urgency: 'critical' as const,
  },
  {
    weekRange: [15, 18],
    name: 'Quadruple Marker Test (Optional)',
    description: 'Additional screening for neural tube defects if Double Marker was borderline.',
    icon: '🧬',
    urgency: 'optional' as const,
  },
  {
    weekRange: [18, 22],
    name: 'Anomaly Scan (TIFFA / Level 2)',
    description: 'Detailed anatomy scan checking all major organs, spine, limbs, and placenta position.',
    icon: '📷',
    urgency: 'critical' as const,
  },
  {
    weekRange: [24, 28],
    name: 'Glucose Tolerance Test (GTT)',
    description: 'Screens for Gestational Diabetes Mellitus (GDM). Very common in Indian pregnancies.',
    icon: '🍬',
    urgency: 'critical' as const,
  },
  {
    weekRange: [26, 28],
    name: 'Anti-D Injection (if Rh Negative)',
    description: 'Prevents Rh incompatibility complications. Required only for Rh-negative mothers.',
    icon: '💉',
    urgency: 'critical' as const,
  },
  {
    weekRange: [28, 32],
    name: 'Growth Scan',
    description: 'Monitors baby\'s growth, amniotic fluid levels, and placental health.',
    icon: '📷',
    urgency: 'routine' as const,
  },
  {
    weekRange: [28, 36],
    name: 'Tdap Vaccine (Whooping Cough)',
    description: 'Protects newborn from pertussis in the first few months after birth.',
    icon: '💉',
    urgency: 'routine' as const,
  },
  {
    weekRange: [34, 36],
    name: 'Pre-delivery Scan',
    description: 'Checks baby\'s position (head down), weight estimation, and placenta grade.',
    icon: '📷',
    urgency: 'routine' as const,
  },
  {
    weekRange: [36, 37],
    name: 'Group B Strep (GBS) Test',
    description: 'Tests for GBS bacteria; if positive, antibiotics are given during labor.',
    icon: '🔬',
    urgency: 'routine' as const,
  },
  {
    weekRange: [36, 40],
    name: 'Non-Stress Test (NST)',
    description: 'Monitors baby\'s heart rate and movement. Done weekly or bi-weekly in high-risk cases.',
    icon: '💓',
    urgency: 'routine' as const,
  },
] as const;

// ── Pregnancy Weekly Education ──────────────────────────────
export const PREGNANCY_WEEKLY_EDUCATION: Record<number, {
  symptomTip: string;
  nutritionFocus: string;
  warningSign: string;
}> = {
  4: { symptomTip: 'Mild cramping and spotting can be normal as the embryo implants.', nutritionFocus: 'Start Folic Acid (5mg) immediately. It prevents neural tube defects.', warningSign: 'Heavy bleeding with severe cramps — contact your doctor.' },
  8: { symptomTip: 'Nausea (morning sickness) peaks around now. Eat small, frequent meals.', nutritionFocus: 'Stay hydrated. Ginger tea and nimbu pani (lemon water) help with nausea.', warningSign: 'Unable to keep any food/water down for 24+ hours — risk of dehydration.' },
  12: { symptomTip: 'Fatigue should start improving. You may feel more energetic soon.', nutritionFocus: 'Increase protein intake: dal, paneer, eggs, and curd are excellent sources.', warningSign: 'Sudden sharp pain on one side — could indicate ectopic pregnancy if not ruled out.' },
  16: { symptomTip: 'You may feel "quickening" — first butterfly-like baby movements!', nutritionFocus: 'Iron-rich foods: spinach (palak), beetroot, pomegranate juice, jaggery (gud).', warningSign: 'Severe headaches with vision changes — check blood pressure immediately.' },
  20: { symptomTip: 'Backaches are common as your belly grows. Practice good posture.', nutritionFocus: 'Calcium boost: milk, ragi (finger millet), sesame seeds (til), almonds.', warningSign: 'Leaking fluid from vagina — could indicate premature rupture of membranes.' },
  24: { symptomTip: 'Leg cramps at night? Stretch before bed and stay hydrated.', nutritionFocus: 'Limit sugar and refined carbs. GTT screening for gestational diabetes is coming up.', warningSign: 'Sudden swelling of face/hands with headache — preeclampsia risk. See doctor today.' },
  28: { symptomTip: 'Braxton Hicks (practice contractions) may start. They are irregular and painless.', nutritionFocus: 'DHA/Omega-3: walnuts, flaxseeds, and fish (if non-vegetarian) support baby\'s brain.', warningSign: 'Regular contractions before 37 weeks — preterm labor risk. Call hospital.' },
  32: { symptomTip: 'Shortness of breath is normal as baby pushes on your diaphragm.', nutritionFocus: 'Eat small frequent meals. Fiber-rich foods (oats, fruits, sabzi) prevent constipation.', warningSign: 'Reduced baby movements (less than 10 kicks in 2 hours). Do a kick count.' },
  36: { symptomTip: 'Baby may "drop" lower into the pelvis. Breathing gets easier, but bathroom trips increase.', nutritionFocus: 'Dates (khajur) consumption from week 36 may help with cervical dilation during labor.', warningSign: 'Sudden gush of fluid, bleeding, or severe abdominal pain — go to hospital immediately.' },
  40: { symptomTip: 'Due date! But only ~5% of babies arrive exactly on time. Stay patient.', nutritionFocus: 'Stay hydrated and eat light, easily digestible meals. Keep energy up for labor.', warningSign: 'No fetal movement, heavy bleeding, or contractions 5 min apart — proceed to hospital.' },
};

// ── Pregnancy Nutrition Guide (Indian Foods) ────────────────
export const PREGNANCY_NUTRITION = [
  { nutrient: 'Folic Acid', foods: 'Spinach (palak), methi, green moong dal, oranges', importance: 'Prevents neural tube defects', trimester: [1, 2, 3] },
  { nutrient: 'Iron', foods: 'Palak, beetroot, pomegranate, ragi, jaggery (gud), dates', importance: 'Prevents anemia — very common in Indian pregnancies', trimester: [1, 2, 3] },
  { nutrient: 'Calcium', foods: 'Milk, curd, paneer, ragi, til (sesame), nachni', importance: 'Baby\'s bone and teeth development', trimester: [2, 3] },
  { nutrient: 'Protein', foods: 'Dal, chana, rajma, eggs, paneer, sprouts, chicken', importance: 'Baby\'s tissue and muscle growth', trimester: [1, 2, 3] },
  { nutrient: 'Omega-3 / DHA', foods: 'Walnuts (akhrot), flaxseeds (alsi), fish', importance: 'Baby\'s brain and eye development', trimester: [2, 3] },
  { nutrient: 'Fiber', foods: 'Oats, whole wheat roti, fruits, sabzi, isabgol', importance: 'Prevents constipation (very common in pregnancy)', trimester: [1, 2, 3] },
  { nutrient: 'Vitamin C', foods: 'Amla, guava, orange, lemon, capsicum', importance: 'Boosts iron absorption and immunity', trimester: [1, 2, 3] },
] as const;

// ── Trimester Specific Meal Plans ────────────────
export const PREGNANCY_MEAL_PLANS = {
  1: {
    focus: 'Managing Nausea & Building Foundations',
    meals: [
      { time: 'Early Morning', meal: 'Dry toast, plain crackers, or a handful of roasted makhana (helps with morning sickness)' },
      { time: 'Breakfast', meal: 'Oats upma with veggies OR Poha with peanuts OR Idli with mild sambar' },
      { time: 'Mid-Morning', meal: 'Coconut water OR Fresh fruit bowl (apple, pomegranate) with a pinch of black salt' },
      { time: 'Lunch', meal: '1-2 Roti, Dal, Palak paneer, and a small bowl of curd' },
      { time: 'Evening Snack', meal: 'Roasted chana, mixed nuts (almonds, walnuts), or a cup of warm milk' },
      { time: 'Dinner', meal: 'Light khichdi with ghee OR Veg pulao with cucumber raita' },
    ]
  },
  2: {
    focus: 'Bone Development & Energy Boost (The Golden Trimester)',
    meals: [
      { time: 'Early Morning', meal: 'Overnight soaked almonds (5-6) and walnuts (2) with warm milk' },
      { time: 'Breakfast', meal: 'Ragi dosa with coconut chutney OR Veg stuffed paratha with curd' },
      { time: 'Mid-Morning', meal: 'Amla juice OR Chaas (buttermilk) with roasted jeera' },
      { time: 'Lunch', meal: '2 Roti, Rajma/Chhole, mixed veg sabzi, and a fresh salad (cucumber, beetroot)' },
      { time: 'Evening Snack', meal: 'Sprouted moong chaat OR Paneer tikka / Boiled egg' },
      { time: 'Dinner', meal: 'Multigrain roti with Dal tadka and a green leafy vegetable (Methi/Spinach)' },
    ]
  },
  3: {
    focus: 'Brain Growth & Final Weight Gain (Frequent, smaller meals)',
    meals: [
      { time: 'Early Morning', meal: 'Dates (2-3) and a handful of mixed seeds (pumpkin, flax)' },
      { time: 'Breakfast', meal: 'Dalia (broken wheat) upma with lots of veggies OR Besan chilla' },
      { time: 'Mid-Morning', meal: 'Fresh seasonal fruit (orange, sweet lime) OR Tender coconut water' },
      { time: 'Lunch', meal: 'Brown rice/Roti, thick Dal, Bhindi sabzi, and a cup of curd' },
      { time: 'Evening Snack', meal: 'Roasted makhana with ghee and a dash of pepper OR Vegetable soup' },
      { time: 'Dinner', meal: 'Light and early: Oats khichdi OR Veg stew with a small portion of rice' },
    ]
  }
} as const;

// ── Pregnancy Baby Stages (with images and mother's experience) ──
export const PREGNANCY_BABY_STAGES = [
  {
    week: 4,
    trimester: 1,
    image: '/images/size_poppy_seed.png',
    babySize: 'Poppy Seed',
    babyWeight: '< 1 gram',
    babyLength: '0.04 inches',
    emoji: '🌱',
    babyDescription: 'Your baby is a tiny cluster of cells, smaller than a poppy seed. The embryo has implanted in your uterus and the very first building blocks of the brain, heart, and spinal cord are forming. The placenta is beginning to develop to nourish your baby.',
    motherExperience: {
      physical: 'You may feel mild cramping as the embryo implants. Tender or swollen breasts are common. You might notice light spotting (implantation bleeding) — this is normal and different from a period.',
      emotional: 'This is often the week you discover you are pregnant! Feelings of joy, surprise, anxiety, and overwhelm are all completely normal. Hormones (especially hCG) are rising rapidly.',
      commonSymptoms: ['Missed period', 'Breast tenderness', 'Mild cramping', 'Fatigue', 'Bloating', 'Mood swings'],
      selfCare: 'Start folic acid immediately (5mg daily). Avoid alcohol, smoking, and raw papaya. Schedule your first doctor visit.',
    },
  },
  {
    week: 8,
    trimester: 1,
    image: '/images/size_raspberry.png',
    babySize: 'Raspberry',
    babyWeight: '1 gram',
    babyLength: '0.6 inches',
    emoji: '🫐',
    babyDescription: 'Your baby is now the size of a raspberry! Tiny fingers and toes are forming. The heart is beating at about 150-170 beats per minute — almost twice as fast as yours. The neural tube has closed, forming the brain and spinal cord.',
    motherExperience: {
      physical: 'Morning sickness (nausea) often peaks between weeks 8-10. Despite the name, it can happen any time of day. You may feel exhausted even after a full night of sleep. Frequent urination starts as your uterus presses on your bladder.',
      emotional: 'The constant nausea can feel overwhelming and isolating. Many women feel guilty if they cannot eat healthy meals. Remember: survival eating is perfectly fine right now. This phase WILL pass.',
      commonSymptoms: ['Severe nausea / vomiting', 'Extreme fatigue', 'Food aversions', 'Heightened sense of smell', 'Frequent urination', 'Constipation'],
      selfCare: 'Eat small, frequent meals. Ginger tea, nimbu pani, and dry crackers help with nausea. Rest as much as possible. Stay hydrated even if you cannot eat.',
    },
  },
  {
    week: 12,
    trimester: 1,
    image: '/images/size_lime.png',
    babySize: 'Lime',
    babyWeight: '14 grams',
    babyLength: '2.1 inches',
    emoji: '🍋',
    babyDescription: 'Your baby is the size of a lime and looks like a tiny human! Reflexes are developing — baby can now curl fingers and toes. Vocal cords are forming. Kidneys are starting to produce urine. The risk of miscarriage drops significantly after this week.',
    motherExperience: {
      physical: 'You may start to "show" with a small bump. Morning sickness usually starts to ease. Energy levels often improve — welcome to the "honeymoon phase" of pregnancy! You might notice a dark line (linea nigra) on your belly.',
      emotional: 'Relief as you cross the first trimester safely. Many couples choose to share the news with family after this milestone. You may feel a renewed sense of excitement and connection to the baby.',
      commonSymptoms: ['Reducing nausea', 'Increasing energy', 'Slight baby bump', 'Headaches', 'Dizziness', 'Skin changes (glow or acne)'],
      selfCare: 'This is the NT Scan and Double Marker week — do not miss this critical screening. Increase protein intake (dal, paneer, eggs). Start light exercise like walking.',
    },
  },
  {
    week: 16,
    trimester: 2,
    image: '/images/size_avocado.png',
    babySize: 'Avocado',
    babyWeight: '100 grams',
    babyLength: '4.6 inches',
    emoji: '🥑',
    babyDescription: 'Your baby is the size of an avocado! The limbs are fully formed, and joints are moving. Baby is starting to make facial expressions like squinting and frowning. The ears have moved to their final position, and baby can hear your voice clearly now.',
    motherExperience: {
      physical: 'Welcome to the "glow" phase! Your hair and skin might look better due to increased blood volume and hormones. You may feel mild aches in your sides (round ligament pain) as your uterus stretches.',
      emotional: 'You might start feeling more bonded to the baby. For many, this is when the pregnancy starts to feel truly real as the belly pops out and the first fluttery kicks (quickening) may begin.',
      commonSymptoms: ['Round ligament pain', 'Nasal congestion', 'Increased appetite', 'Pregnancy glow', 'Bleeding gums', 'Thicker hair'],
      selfCare: 'Invest in a pregnancy pillow for better sleep. Start moisturizing your belly daily to help with itchy stretching skin. Drink plenty of water to support increased blood volume.',
    },
  },
  {
    week: 20,
    trimester: 2,
    image: '/images/size_banana.png',
    babySize: 'Banana',
    babyWeight: '300 grams',
    babyLength: '6.5 inches',
    emoji: '🍌',
    babyDescription: 'Halfway there! Your baby is the size of a banana and can now HEAR your voice, heartbeat, and the sounds around you. Hair is growing on the head. The baby is covered in a waxy coating called vernix that protects the skin. You may learn the gender during the Anomaly Scan this week.',
    motherExperience: {
      physical: 'You can feel the baby kick! These first movements (called "quickening") feel like butterflies or gas bubbles. Your belly is clearly showing now. Backaches may start as your center of gravity shifts. Feet and ankles may swell, especially in the evening.',
      emotional: 'Feeling the baby move is often described as the most magical moment of pregnancy. It makes the baby feel "real" for the first time. Some women experience "pregnancy brain" — forgetfulness and difficulty concentrating.',
      commonSymptoms: ['Baby kicks (quickening)', 'Backaches', 'Leg cramps', 'Stretch marks appearing', 'Swollen feet/ankles', 'Increased appetite'],
      selfCare: 'The TIFFA / Anomaly Scan (Level 2 Ultrasound) happens now — it checks every organ of the baby. Increase calcium intake (milk, ragi, curd). Start sleeping on your left side.',
    },
  },
  {
    week: 24,
    trimester: 2,
    image: '/images/size_corn.png',
    babySize: 'Ear of Corn',
    babyWeight: '600 grams',
    babyLength: '11.8 inches',
    emoji: '🌽',
    babyDescription: 'Your baby is the size of an ear of corn! The skin is translucent but starting to build fat underneath. Lungs are developing branches of the respiratory tree and cells that produce surfactant (crucial for breathing after birth). Baby is resting peacefully and practicing breathing movements.',
    motherExperience: {
      physical: 'Your uterus is now above your belly button. You might experience itchy skin on your growing belly. Carpal tunnel syndrome (tingling wrists) can occur due to fluid retention. Your baby\'s kicks are becoming much stronger and more predictable.',
      emotional: 'As viability (24 weeks) is reached, many mothers feel a significant milestone has been passed. You might start dreaming about the baby and thinking seriously about the nursery and baby gear.',
      commonSymptoms: ['Strong baby kicks', 'Itchy belly', 'Dry eyes', 'Leg cramps', 'Carpal tunnel (tingling hands)', 'Braxton Hicks'],
      selfCare: 'Stay very hydrated to minimize Braxton Hicks. Consider a maternity support belt if your back aches. Do gentle stretches before bed to prevent leg cramps.',
    },
  },
  {
    week: 28,
    trimester: 3,
    image: '/images/size_eggplant.png',
    babySize: 'Eggplant',
    babyWeight: '1 kg',
    babyLength: '14.8 inches',
    emoji: '🍆',
    babyDescription: 'Welcome to the third trimester! Your baby\'s eyes can now open and close, and can detect light. The brain is developing rapidly — billions of neurons are forming. Baby can now dream during REM sleep! The lungs are maturing but are not yet ready for breathing outside.',
    motherExperience: {
      physical: 'Your belly is large and you may feel short of breath as baby pushes on your diaphragm. Braxton Hicks (practice contractions) may start — they feel like a tightening across your belly. Heartburn and indigestion are very common. You may need to urinate frequently again.',
      emotional: 'The reality of becoming a parent hits harder now. You may feel anxious about labor, delivery, and whether the baby is healthy. "Nesting instinct" may kick in — a sudden urge to clean and organize everything for the baby.',
      commonSymptoms: ['Shortness of breath', 'Braxton Hicks contractions', 'Heartburn / acid reflux', 'Difficulty sleeping', 'Hemorrhoids', 'Pelvic pressure'],
      selfCare: 'The GTT (Glucose Tolerance Test) for gestational diabetes should be done by now. Start counting baby kicks daily (10 kicks in 2 hours is normal). Prepare your hospital bag. Practice breathing exercises.',
    },
  },
  {
    week: 32,
    trimester: 3,
    image: '/images/size_squash.png',
    babySize: 'Squash',
    babyWeight: '1.7 kg',
    babyLength: '16.7 inches',
    emoji: '🎃',
    babyDescription: 'Your baby is the size of a squash! The skin is no longer translucent and is becoming opaque and smooth as fat accumulates. Real hair is growing on the head. Baby is likely sleeping 90-95% of the day, resting and growing rapidly.',
    motherExperience: {
      physical: 'You are gaining weight faster now (about a pound a week). The expanding uterus is pushing against your stomach, causing heartburn, and against your diaphragm, making it hard to take a deep breath. Leaking colostrum (first milk) from breasts is common.',
      emotional: 'You may feel exhausted again, similar to the first trimester. The anticipation is building, and you might feel a bit overwhelmed by the upcoming changes. It\'s completely normal to feel "done" with being pregnant.',
      commonSymptoms: ['Heartburn', 'Shortness of breath', 'Leaky breasts (colostrum)', 'Lower back pain', 'Frequent urination', 'Fatigue returning'],
      selfCare: 'Eat smaller, more frequent meals to manage heartburn. Keep tracking baby kicks. Start washing baby clothes and preparing the nursery. Take it easy and prioritize rest.',
    },
  },
  {
    week: 36,
    trimester: 3,
    image: '/images/size_papaya.png',
    babySize: 'Papaya',
    babyWeight: '2.6 kg',
    babyLength: '18.7 inches',
    emoji: '🥭',
    babyDescription: 'Your baby is nearly full-term and the size of a papaya! The baby is likely in head-down position, dropping into your pelvis in preparation for birth. Lungs are almost fully mature. Baby is gaining about 200 grams per week now — building up fat for warmth after birth.',
    motherExperience: {
      physical: 'You may feel "lightening" — the baby drops lower in your pelvis, making breathing easier but increasing pressure on your bladder. Walking becomes uncomfortable. Pelvic pain and pressure are common. Braxton Hicks contractions become more frequent.',
      emotional: 'A mix of excitement and fear about labor. You may feel impatient and eager to meet your baby. Anxiety about "being ready" is universal. Many mothers worry about whether they will be a good parent — every mother feels this.',
      commonSymptoms: ['Pelvic pressure and pain', 'Very frequent urination', 'Difficulty sleeping', 'Swollen feet and hands', 'Nesting instinct', 'False labor contractions'],
      selfCare: 'Eating dates (khajur) from week 36 may help with labor. Pack your hospital bag. Pre-delivery scan checks baby\'s position. Discuss your birth plan with your doctor. Rest as much as possible.',
    },
  },
  {
    week: 40,
    trimester: 3,
    image: '/images/size_watermelon.png',
    babySize: 'Watermelon',
    babyWeight: '3.2-3.5 kg',
    babyLength: '20 inches',
    emoji: '🍉',
    babyDescription: 'Full term! Your baby is fully developed and ready to meet the world. All organs are mature. Baby is about the size of a watermelon and has limited room to move. The baby\'s head should be engaged in your pelvis, ready for delivery. Only ~5% of babies arrive exactly on their due date.',
    motherExperience: {
      physical: 'You may feel intense pelvic pressure, lightning crotch (sharp pains), and frequent Braxton Hicks. Your cervix is softening and may start to dilate. You might lose your "mucus plug" — a sign that labor is approaching. Real contractions are regular, increasingly painful, and get closer together.',
      emotional: 'A rollercoaster of emotions: excitement to meet baby, fear of labor, frustration if baby is "late", and an overwhelming desire for the pregnancy to be over. This is all completely normal. You have been incredibly strong for 40 weeks.',
      commonSymptoms: ['Lightning crotch (sharp pelvic pains)', 'Loss of mucus plug', 'Water breaking', 'Regular contractions', 'Extreme fatigue', 'Nesting frenzy'],
      selfCare: 'Stay hydrated and eat light meals. Walk gently to encourage labor. Know the signs of true labor vs. false labor. If contractions are 5 minutes apart for 1 hour — go to the hospital. You are about to become a mother. You\'ve got this. 💪',
    },
  },
] as const;


// ── Navigation Items ────────────────────────────────────────
export const NAV_ITEMS = [
  { href: '/dashboard', label: 'Dashboard', icon: 'LayoutDashboard' },
  { href: '/family', label: 'Family', icon: 'Users' },
  { href: '/profiles', label: 'Profiles', icon: 'UserCircle' },
  { href: '/vault', label: 'Health Vault', icon: 'FolderHeart' },
  { href: '/medications', label: 'Medications', icon: 'Pill' },
  { href: '/appointments', label: 'Appointments', icon: 'CalendarDays' },
  { href: '/prescriptions', label: 'Prescriptions', icon: 'FileText' },
  { href: '/ai-companion', label: 'AI Companion', icon: 'Bot' },
  { href: '/emergency', label: 'Emergency', icon: 'ShieldAlert' },
  { href: '/pregnancy', label: 'Pregnancy', icon: 'Baby' },
] as const;

export const PREGNANCY_QUIZ = [
  {
    question: "Which of the following is a symptom that requires immediate medical attention?",
    options: ["Mild morning sickness", "Severe headache with blurred vision", "Feeling tired in the evening", "Slight swelling in feet after standing"],
    answer: 1,
    explanation: "Severe headache with blurred vision can be a sign of preeclampsia, a serious condition that requires immediate medical attention."
  },
  {
    question: "Why is Folic Acid important during early pregnancy?",
    options: ["It helps the baby gain weight", "It prevents neural tube defects", "It stops morning sickness", "It prevents gestational diabetes"],
    answer: 1,
    explanation: "Folic acid is crucial in the first trimester to prevent neural tube defects like spina bifida."
  },
  {
    question: "When should you start counting your baby's kicks?",
    options: ["Week 12", "Week 20", "Week 28", "Week 36"],
    answer: 2,
    explanation: "Most doctors recommend starting kick counts in the third trimester, around 28 weeks, when movements become more regular."
  },
  {
    question: "Which food should be avoided during pregnancy?",
    options: ["Pasteurized milk", "Cooked salmon", "Unpasteurized soft cheese", "Scrambled eggs"],
    answer: 2,
    explanation: "Unpasteurized soft cheeses can carry Listeria bacteria, which is dangerous during pregnancy. Always ensure dairy is pasteurized."
  },
  {
    question: "What is the recommended sleeping position in the third trimester?",
    options: ["On your back", "On your left side", "On your right side", "On your stomach"],
    answer: 1,
    explanation: "Sleeping on your left side improves blood flow and nutrients to the placenta and your baby, and helps your kidneys eliminate waste."
  },
  {
    question: "Around what week can you usually hear the baby's heartbeat via Doppler for the first time?",
    options: ["Week 4-5", "Week 10-12", "Week 18-20", "Week 24-26"],
    answer: 1,
    explanation: "A fetal Doppler can usually detect a baby's heartbeat starting around 10 to 12 weeks of pregnancy."
  },
  {
    question: "What is the primary purpose of the amniotic fluid?",
    options: ["To feed the baby", "To cushion and protect the baby", "To provide oxygen", "To keep the mother hydrated"],
    answer: 1,
    explanation: "Amniotic fluid acts as a cushion to protect the baby from bumps, regulates temperature, and helps in lung and bone development."
  },
  {
    question: "Which of the following is a completely normal symptom in the first trimester?",
    options: ["Heavy vaginal bleeding", "Sharp, continuous abdominal pain", "Nausea and breast tenderness", "Fever over 101°F"],
    answer: 2,
    explanation: "Nausea (morning sickness) and breast tenderness are very common early pregnancy symptoms caused by rising hormone levels."
  },
  {
    question: "How much additional water should a pregnant woman aim to drink daily?",
    options: ["No extra water needed", "1-2 extra cups (8-16 oz)", "4-5 extra cups (32-40 oz)", "10 extra cups"],
    answer: 2,
    explanation: "Pregnant women should aim for about 80 to 100 ounces (10-12 cups) of fluids daily, which is roughly 3-4 cups more than usual, to support the amniotic fluid and increased blood volume."
  },
  {
    question: "What is 'Braxton Hicks'?",
    options: ["A type of pregnancy vitamin", "False labor or 'practice' contractions", "A medical term for morning sickness", "A pregnancy-safe exercise"],
    answer: 1,
    explanation: "Braxton Hicks are 'practice' contractions where the uterus tightens. Unlike true labor, they are usually irregular and painless."
  },
  {
    question: "Why are Kegel exercises recommended during pregnancy?",
    options: ["To strengthen the pelvic floor muscles", "To prevent stretch marks", "To increase the baby's heart rate", "To reduce morning sickness"],
    answer: 0,
    explanation: "Kegels strengthen the pelvic floor, helping prevent urinary incontinence and supporting the extra weight of pregnancy."
  },
  {
    question: "What is the standard weight gain recommendation for a woman with a normal BMI during a single pregnancy?",
    options: ["10-15 lbs", "25-35 lbs", "45-55 lbs", "No weight gain is needed"],
    answer: 1,
    explanation: "For a normal BMI, the recommended weight gain is 25 to 35 pounds, distributed across the baby, placenta, fluids, and maternal stores."
  },
  {
    question: "Which vitamin helps the body absorb Iron and is recommended alongside prenatal iron supplements?",
    options: ["Vitamin A", "Vitamin C", "Vitamin D", "Vitamin E"],
    answer: 1,
    explanation: "Vitamin C significantly enhances the absorption of non-heme iron (plant-based iron and supplements). Drinking OJ with your iron pill helps!"
  },
  {
    question: "What does it mean if your 'water breaks' (rupture of membranes)?",
    options: ["You need to drink more water immediately", "The amniotic sac has torn and labor is imminent", "You are dehydrated", "The baby is thirsty"],
    answer: 1,
    explanation: "When your water breaks, the amniotic sac ruptures, releasing fluid. It is a sign that labor has started or will start very soon. You should contact your doctor."
  },
  {
    question: "What is 'colostrum'?",
    options: ["A type of pregnancy hormone", "The first milk produced by the breasts", "A part of the placenta", "A recommended pregnancy supplement"],
    answer: 1,
    explanation: "Colostrum is the nutrient-dense, antibody-rich first milk your breasts produce during pregnancy and the first few days postpartum."
  }
];
