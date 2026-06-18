// ============================================================
// Pediatric Developmental Milestones
// Based on CDC/WHO guidelines
// ============================================================

export interface PediatricMilestone {
  key: string;
  name: string;
  category: 'motor' | 'speech' | 'social' | 'cognitive';
  expectedMonthMin: number;
  expectedMonthMax: number;
  description: string;
  delayWarning: string;
}

export const PEDIATRIC_MILESTONES: PediatricMilestone[] = [
  // Motor Milestones
  { key: 'head_control', name: 'Head Control', category: 'motor', expectedMonthMin: 1, expectedMonthMax: 3, description: 'Baby can hold head steady when held upright.', delayWarning: 'If no head control by 4 months, consult pediatrician.' },
  { key: 'rolling_over', name: 'Rolling Over', category: 'motor', expectedMonthMin: 3, expectedMonthMax: 5, description: 'Baby can roll from tummy to back and vice versa.', delayWarning: 'If not rolling by 6 months, discuss with doctor.' },
  { key: 'sitting_unsupported', name: 'Sitting Without Support', category: 'motor', expectedMonthMin: 5, expectedMonthMax: 7, description: 'Baby can sit steadily on their own without toppling over.', delayWarning: 'If not sitting by 9 months, seek evaluation.' },
  { key: 'crawling', name: 'Crawling', category: 'motor', expectedMonthMin: 7, expectedMonthMax: 10, description: 'Baby moves on hands and knees. Some babies scoot or army crawl instead.', delayWarning: 'Some babies skip crawling entirely — this is usually fine if they are mobile.' },
  { key: 'pulling_to_stand', name: 'Pulling to Stand', category: 'motor', expectedMonthMin: 8, expectedMonthMax: 11, description: 'Baby pulls themselves up to standing using furniture.', delayWarning: 'If not pulling to stand by 12 months, consult doctor.' },
  { key: 'walking', name: 'First Steps', category: 'motor', expectedMonthMin: 9, expectedMonthMax: 15, description: 'Baby takes their first independent steps. Most babies walk by 12-15 months.', delayWarning: 'If not walking by 18 months, pediatric evaluation is recommended.' },
  { key: 'running', name: 'Running', category: 'motor', expectedMonthMin: 18, expectedMonthMax: 24, description: 'Toddler can run, though may be unsteady at first.', delayWarning: 'If not running by 24 months, discuss gross motor development.' },
  { key: 'jumping', name: 'Jumping with Both Feet', category: 'motor', expectedMonthMin: 24, expectedMonthMax: 30, description: 'Child can jump up and land on both feet.', delayWarning: 'If not jumping by 36 months, motor evaluation may be needed.' },
  { key: 'tricycle', name: 'Pedaling a Tricycle', category: 'motor', expectedMonthMin: 30, expectedMonthMax: 36, description: 'Child can pedal a tricycle forward.', delayWarning: 'Coordination milestones vary — discuss if concerned by 42 months.' },

  // Speech & Language
  { key: 'cooing', name: 'Cooing', category: 'speech', expectedMonthMin: 1, expectedMonthMax: 3, description: 'Baby makes soft vowel sounds like "ooo" and "aah".', delayWarning: 'If not making any sounds by 4 months, hearing check recommended.' },
  { key: 'babbling', name: 'Babbling', category: 'speech', expectedMonthMin: 4, expectedMonthMax: 7, description: 'Baby makes consonant-vowel combinations like "ba-ba", "da-da", "ma-ma".', delayWarning: 'If not babbling by 9 months, speech evaluation may be needed.' },
  { key: 'first_words', name: 'First Words', category: 'speech', expectedMonthMin: 10, expectedMonthMax: 14, description: 'Baby says their first meaningful word like "mama", "dada", or "ball".', delayWarning: 'If no words by 16 months, early speech intervention is strongly recommended.' },
  { key: 'two_word_phrases', name: 'Two-Word Phrases', category: 'speech', expectedMonthMin: 18, expectedMonthMax: 24, description: 'Child combines two words like "more milk", "daddy go", "big truck".', delayWarning: 'If not combining words by 24 months, speech therapy evaluation is important.' },
  { key: 'sentences', name: 'Simple Sentences', category: 'speech', expectedMonthMin: 24, expectedMonthMax: 36, description: 'Child speaks in 3-4 word sentences. Strangers can understand about 75% of speech.', delayWarning: 'If speech is mostly unintelligible by 3 years, seek speech pathologist.' },
  { key: 'storytelling', name: 'Tells Simple Stories', category: 'speech', expectedMonthMin: 36, expectedMonthMax: 48, description: 'Child can tell a simple story about something that happened to them.', delayWarning: 'Difficulty with narrative skills by 4 years may indicate language delay.' },

  // Social & Emotional
  { key: 'social_smile', name: 'Social Smile', category: 'social', expectedMonthMin: 1, expectedMonthMax: 3, description: 'Baby smiles back at you when you smile at them.', delayWarning: 'If no social smile by 3 months, consult pediatrician — could be early sign of ASD.' },
  { key: 'laughing', name: 'Laughing', category: 'social', expectedMonthMin: 3, expectedMonthMax: 5, description: 'Baby laughs out loud when played with or tickled.', delayWarning: 'If no laughter by 6 months, discuss social development with doctor.' },
  { key: 'stranger_anxiety', name: 'Stranger Anxiety', category: 'social', expectedMonthMin: 6, expectedMonthMax: 10, description: 'Baby shows distress around unfamiliar people. This is a HEALTHY sign of attachment.', delayWarning: 'Complete absence of stranger anxiety by 12 months may warrant evaluation.' },
  { key: 'waving_bye', name: 'Waving Bye-Bye', category: 'social', expectedMonthMin: 8, expectedMonthMax: 12, description: 'Baby waves goodbye when prompted or imitatively.', delayWarning: 'If no gestures (waving, pointing, clapping) by 12 months, ASD screening recommended.' },
  { key: 'parallel_play', name: 'Parallel Play', category: 'social', expectedMonthMin: 18, expectedMonthMax: 24, description: 'Child plays alongside other children (not yet cooperatively).', delayWarning: 'If no interest in other children by 24 months, social development assessment may help.' },
  { key: 'cooperative_play', name: 'Cooperative Play', category: 'social', expectedMonthMin: 36, expectedMonthMax: 48, description: 'Child plays WITH other children, takes turns, and follows simple game rules.', delayWarning: 'Difficulty with cooperative play by 4 years may indicate social skill needs.' },

  // Cognitive
  { key: 'tracking_objects', name: 'Tracking Moving Objects', category: 'cognitive', expectedMonthMin: 1, expectedMonthMax: 3, description: 'Baby follows a moving object (like a toy) with their eyes.', delayWarning: 'If not tracking objects by 4 months, vision check recommended.' },
  { key: 'object_permanence', name: 'Object Permanence', category: 'cognitive', expectedMonthMin: 6, expectedMonthMax: 9, description: 'Baby understands that objects still exist when hidden. Looks for a hidden toy.', delayWarning: 'If no interest in finding hidden objects by 12 months, cognitive assessment may help.' },
  { key: 'pointing', name: 'Pointing to Show', category: 'cognitive', expectedMonthMin: 9, expectedMonthMax: 14, description: 'Baby points at objects to show you or to request something. This is a KEY communication milestone.', delayWarning: 'If not pointing by 14 months, this is a significant red flag — consult pediatrician immediately.' },
  { key: 'pretend_play', name: 'Pretend Play', category: 'cognitive', expectedMonthMin: 14, expectedMonthMax: 22, description: 'Child pretends to feed a doll, talk on a toy phone, or "cook" with play food.', delayWarning: 'Absence of pretend play by 24 months can be an early indicator of ASD.' },
  { key: 'sorting_shapes', name: 'Sorting Shapes & Colors', category: 'cognitive', expectedMonthMin: 24, expectedMonthMax: 36, description: 'Child can sort objects by shape and color. Completes simple puzzles.', delayWarning: 'If unable to sort or do simple puzzles by 3 years, cognitive evaluation may help.' },
  { key: 'counting', name: 'Counting to 10', category: 'cognitive', expectedMonthMin: 36, expectedMonthMax: 48, description: 'Child can count up to 10 objects with one-to-one correspondence.', delayWarning: 'Difficulty with basic counting by 4 years may indicate need for learning support.' },
];

export const MILESTONE_CATEGORIES = [
  { value: 'motor', label: 'Motor Skills', icon: '🏃', color: '#2563EB', description: 'Physical movement and coordination' },
  { value: 'speech', label: 'Speech & Language', icon: '🗣️', color: '#EC4899', description: 'Communication and language development' },
  { value: 'social', label: 'Social & Emotional', icon: '🤝', color: '#F59E0B', description: 'Interactions and emotional awareness' },
  { value: 'cognitive', label: 'Cognitive', icon: '🧠', color: '#8B5CF6', description: 'Thinking, learning, and problem-solving' },
] as const;
