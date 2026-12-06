import { PrismaClient } from '@prisma/client';
import { domainsData, rolesData, curatedCoursesData, diagnosticQuestionsData } from './seedData';
import { seedPracticeQuizzes } from './seed-quizzes';

const prisma = new PrismaClient();

export async function seedDatabase(client: PrismaClient = prisma) {
  console.log('🌱 Starting Skill Setu database seeding...');

  // 1. Seed Domains & Skills
  const skillCodeToIdMap = new Map<string, string>();

  for (const domainData of domainsData) {
    const domain = await client.domain.upsert({
      where: { code: domainData.code },
      update: {
        name: domainData.name,
        description: domainData.description,
        icon: domainData.icon
      },
      create: {
        code: domainData.code,
        name: domainData.name,
        description: domainData.description,
        icon: domainData.icon
      }
    });

    for (const skillData of domainData.skills) {
      const skill = await client.skill.upsert({
        where: { code: skillData.code },
        update: {
          name: skillData.name,
          category: skillData.category,
          description: skillData.description,
          domainId: domain.id
        },
        create: {
          code: skillData.code,
          name: skillData.name,
          category: skillData.category,
          description: skillData.description,
          domainId: domain.id
        }
      });
      skillCodeToIdMap.set(skill.code, skill.id);
    }
  }
  console.log(`✅ Seeded ${domainsData.length} domains and skills.`);

  // 2. Seed Roles and Role Skill Requirements
  for (const roleData of rolesData) {
    const role = await client.role.upsert({
      where: { code: roleData.code },
      update: {
        title: roleData.title,
        description: roleData.description,
        industryDemand: roleData.industryDemand
      },
      create: {
        code: roleData.code,
        title: roleData.title,
        description: roleData.description,
        industryDemand: roleData.industryDemand
      }
    });

    for (const req of roleData.requirements) {
      const skillId = skillCodeToIdMap.get(req.skillCode);
      if (skillId) {
        await client.roleSkillRequirement.upsert({
          where: {
            roleId_skillId: {
              roleId: role.id,
              skillId: skillId
            }
          },
          update: {
            requiredProficiency: req.requiredProficiency,
            priority: req.priority as any,
            weight: req.weight
          },
          create: {
            roleId: role.id,
            skillId: skillId,
            requiredProficiency: req.requiredProficiency,
            priority: req.priority as any,
            weight: req.weight
          }
        });
      }
    }
  }
  console.log(`✅ Seeded ${rolesData.length} career roles and requirements.`);

  // 3. Seed Curated Courses & Course-Skill relations (insert missing only; never overwrite existing courses)
  let coursesCreated = 0;
  let coursesSkipped = 0;

  for (const courseData of curatedCoursesData) {
    const courseId = courseData.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 50);

    const existingCourse = await client.course.findFirst({
      where: {
        OR: [
          { id: courseId },
          { destinationUrl: courseData.destinationUrl }
        ]
      },
      include: {
        _count: { select: { courseSkills: true } }
      }
    });

    const course =
      existingCourse ??
      (await client.course.create({
        data: {
          id: courseId,
          title: courseData.title,
          provider: courseData.provider,
          destinationUrl: courseData.destinationUrl,
          skillsCovered: courseData.skillsCovered,
          difficulty: courseData.difficulty,
          estimatedHours: courseData.estimatedHours,
          language: courseData.language,
          isFree: courseData.isFree,
          rating: courseData.rating,
          ratingSource: courseData.ratingSource,
          description: courseData.description
        }
      }));

    if (existingCourse) {
      coursesSkipped += 1;
    } else {
      coursesCreated += 1;
    }

    // Populate CourseSkill relations for newly inserted courses or existing courses missing join rows
    if (!existingCourse || existingCourse._count.courseSkills === 0) {
      for (const skillCode of courseData.skillsCovered) {
        const skillId = skillCodeToIdMap.get(skillCode);
        if (skillId) {
          await client.courseSkill.upsert({
            where: {
              courseId_skillId: {
                courseId: course.id,
                skillId: skillId
              }
            },
            update: {},
            create: {
              courseId: course.id,
              skillId: skillId
            }
          });
        }
      }
    }
  }
  console.log(`✅ Curated courses: inserted ${coursesCreated} new, preserved ${coursesSkipped} existing.`);

  // 4. Seed Diagnostic Assessment Questions (insert missing only)
  let questionsCreated = 0;
  for (const q of diagnosticQuestionsData) {
    const skillId = skillCodeToIdMap.get(q.skillCode);
    if (skillId) {
      const existing = await client.assessmentQuestion.findFirst({
        where: {
          skillId: skillId,
          questionText: q.questionText
        }
      });

      if (!existing) {
        await client.assessmentQuestion.create({
          data: {
            skillId: skillId,
            questionText: q.questionText,
            type: q.type as any,
            difficulty: q.difficulty as any,
            options: q.options,
            correctAnswers: q.correctAnswers,
            explanation: q.explanation
          }
        });
        questionsCreated += 1;
      }
    }
  }
  console.log(`✅ Diagnostic questions: inserted ${questionsCreated} new (${diagnosticQuestionsData.length} defined).`);

  // 5. Seed Practice Quizzes for all skills (insert missing only)
  const seededQuizCount = await seedPracticeQuizzes(client);
  console.log(`✅ Practice quizzes: processed ${seededQuizCount} quiz definitions across all skills.`);

  // 6. Bootstrap Initial Administrator only when no admin exists yet (never overwrite existing users)
  const adminEmail = process.env.INITIAL_ADMIN_EMAIL;
  if (adminEmail) {
    const adminCount = await client.user.count({ where: { role: 'admin' } });
    if (adminCount === 0) {
      const existingAdmin = await client.user.findUnique({
        where: { email: adminEmail }
      });
      if (existingAdmin) {
        await client.user.update({
          where: { email: adminEmail },
          data: { role: 'admin' }
        });
        console.log(`👑 Assigned initial admin role to bootstrapped administrator: ${adminEmail}`);
      }
    }
  }

  console.log('🎉 Seeding successfully completed!');
}

if (require.main === module) {
  seedDatabase()
    .catch((e) => {
      console.error('Error during seeding:', e);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
