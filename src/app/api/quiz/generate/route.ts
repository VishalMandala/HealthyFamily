import { NextResponse } from 'next/server';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { generateObject } from 'ai';
import { z } from 'zod';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

const google = createGoogleGenerativeAI({
  apiKey: process.env.GOOGLE_API_KEY || '',
});

// A list of common medication categories to generate questions for
const CATEGORIES = [
  'Antibiotics',
  'Cardiology',
  'Diabetes',
  'Pain Management',
  'Gastroenterology',
  'Psychiatry',
  'Respiratory',
  'Dermatology',
];

export async function POST(req: Request) {
  try {
    const cookieStore = await cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      {
        cookies: {
          get(name: string) {
            return cookieStore.get(name)?.value;
          },
        },
      }
    );

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { category } = await req.json().catch(() => ({ category: undefined }));
    const selectedCategory = category || CATEGORIES[Math.floor(Math.random() * CATEGORIES.length)];

    const { object } = await generateObject({
      model: google('gemini-1.5-pro-latest'),
      schema: z.object({
        questions: z.array(z.object({
          category: z.string(),
          medication_name: z.string(),
          question_text: z.string(),
          options: z.array(z.string()).length(4),
          correct_answer_index: z.number().min(0).max(3),
          explanation: z.string(),
          difficulty: z.enum(['easy', 'medium', 'hard']),
        })).length(5)
      }),
      prompt: `Generate exactly 5 medically accurate multiple-choice questions for a pharmacist training quiz.
      Focus on the category: ${selectedCategory}.
      
      For each question:
      - Pick a real, commonly prescribed medication.
      - The question should test knowledge on purpose, severe side effects, contraindications, or specific dosing rules.
      - Provide 4 distinct options.
      - Provide the 0-based index of the correct answer.
      - Provide a concise but detailed explanation (1-2 sentences) of WHY the answer is correct and others are wrong.
      - Ensure options are plausible to make it challenging.`,
    });

    // Save the generated questions to the database
    const questionsToInsert = object.questions.map(q => ({
      category: q.category,
      medication_name: q.medication_name,
      question_text: q.question_text,
      options: JSON.stringify(q.options),
      correct_answer_index: q.correct_answer_index,
      explanation: q.explanation,
      difficulty: q.difficulty,
    }));

    const { data, error } = await supabase
      .from('quiz_questions')
      .insert(questionsToInsert)
      .select();

    if (error) {
      console.error('Failed to save questions:', error);
      return NextResponse.json({ error: 'Failed to save generated questions' }, { status: 500 });
    }

    return NextResponse.json({ questions: data });
  } catch (error: any) {
    console.error('Quiz Generation Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
