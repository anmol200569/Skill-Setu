import { PrismaClient } from '@prisma/client';
import { domainsData, diagnosticQuestionsData } from './seedData';

export interface PracticeQuizSeed {
  id: string;
  skillCode: string;
  title: string;
  description: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  questions: {
    questionText: string;
    type: 'single_mcq' | 'multi_mcq' | 'true_false';
    difficulty: 'beginner' | 'intermediate' | 'advanced';
    options: { id: string; text: string }[];
    correctAnswers: string[];
    explanation: string;
    topicTag: string;
  }[];
}

/**
 * Generates deterministic practice quiz definitions covering every skill in domainsData.
 */
export function buildPracticeQuizSeeds(): PracticeQuizSeed[] {
  const quizzes: PracticeQuizSeed[] = [];

  for (const domain of domainsData) {
    for (const skill of domain.skills) {
      const skillQuestions = diagnosticQuestionsData
        .filter((q) => q.skillCode === skill.code)
        .slice(0, 3);

      if (skillQuestions.length === 0) continue;

      quizzes.push({
        id: `seed-quiz-${skill.code}`,
        skillCode: skill.code,
        title: `${skill.name} Practice Quiz`,
        description: `Curated practice quiz covering core concepts in ${skill.name} (${domain.name}).`,
        difficulty: 'intermediate',
        questions: skillQuestions.map((q) => ({
          questionText: q.questionText,
          type: q.type,
          difficulty: q.difficulty,
          options: q.options,
          correctAnswers: q.correctAnswers,
          explanation: q.explanation,
          topicTag: skill.name
        }))
      });
    }
  }

  return quizzes;
}

export async function seedPracticeQuizzes(prisma: PrismaClient): Promise<number> {
  const existingAdmin = await prisma.user.findFirst({
    where: { role: 'admin' },
    orderBy: { createdAt: 'asc' }
  });

  const creator =
    existingAdmin ||
    (await prisma.user.upsert({
      where: { email: 'curriculum-seed@skillsetu.dev' },
      update: {},
      create: {
        id: '00000000-0000-4000-8000-000000000001',
        email: 'curriculum-seed@skillsetu.dev',
        role: 'admin'
      }
    }));

  const practiceQuizzes = buildPracticeQuizSeeds();

  for (const quizSeed of practiceQuizzes) {
    const existing = await prisma.quiz.findUnique({
      where: { id: quizSeed.id },
      include: { _count: { select: { questions: true } } }
    });

    if (!existing) {
      await prisma.quiz.create({
        data: {
          id: quizSeed.id,
          creatorId: creator.id,
          title: quizSeed.title,
          description: quizSeed.description,
          sourceType: 'topic_prompt',
          isPublished: true,
          questionCount: quizSeed.questions.length,
          difficulty: quizSeed.difficulty,
          language: 'en',
          questions: {
            create: quizSeed.questions.map((q, idx) => ({
              questionText: q.questionText,
              type: q.type,
              difficulty: q.difficulty,
              options: q.options,
              correctAnswers: q.correctAnswers,
              explanation: q.explanation,
              topicTag: q.topicTag,
              orderIndex: idx + 1
            }))
          }
        }
      });
    }
  }

  return practiceQuizzes.length;
}

if (require.main === module) {
  const standalonePrisma = new PrismaClient();
  seedPracticeQuizzes(standalonePrisma)
    .then((count) => {
      console.log(`✅ Standalone practice quiz seed processed ${count} definitions without overwriting existing quizzes.`);
    })
    .catch((err) => {
      console.error('Error during practice quiz seeding:', err);
      process.exit(1);
    })
    .finally(async () => {
      await standalonePrisma.$disconnect();
    });
}
