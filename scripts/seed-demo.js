// Fills a separate demo database with fictional data for screenshots and demos.
// The URL is hardcoded so this script can never clear your real database.
const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient({
  // Relative to the prisma/ folder, so this is prisma/data/demo.db
  datasources: { db: { url: "file:./data/demo.db" } },
});

const TEAMS = [
  ["Quantum Owls", "OWL123"],
  ["Binary Falcons", "FAL456"],
  ["Logic Lions", "LIO789"],
  ["Cosmic Carabaos", "CAR246"],
  ["Vector Vipers", "VIP135"],
  ["Neon Tamaraws", "TAM864"],
  ["Pixel Pawikans", "PAW975"],
  ["Atomic Agilas", "AGI357"],
];

// [question, points, options]; the first option is the correct one
const QUESTIONS = [
  ["Which planet is known as the Red Planet?", 5, ["Mars", "Venus", "Jupiter", "Mercury"]],
  ["What is the largest ocean on Earth?", 5, ["Pacific Ocean", "Atlantic Ocean", "Indian Ocean", "Arctic Ocean"]],
  ["Who is the author of Noli Me Tangere?", 10, ["Jose Rizal", "Andres Bonifacio", "Francisco Balagtas", "Apolinario Mabini"]],
  ["What is the value of 12 squared?", 10, ["144", "124", "132", "154"]],
  ["Which gas do plants absorb from the air?", 15, ["Carbon dioxide", "Oxygen", "Nitrogen", "Hydrogen"]],
  ["What does CPU stand for?", 15, ["Central Processing Unit", "Computer Personal Unit", "Central Program Utility", "Core Processing Usage"]],
  ["Which data structure follows first in, first out?", 20, ["Queue", "Stack", "Tree", "Graph"]],
  ["What is the chemical symbol for gold?", 10, ["Au", "Ag", "Gd", "Go"]],
  ["How many sides does a heptagon have?", 10, ["Seven", "Six", "Eight", "Nine"]],
  ["In what year did the first Moon landing happen?", 15, ["1969", "1959", "1972", "1965"]],
];

// The question shown as live on the quiz and question control screens (0-based)
const ACTIVE = 6;

// One row per team, one mark per answered question: 1 correct, 0 wrong,
// - not answered yet. The last mark is for the active question.
const RESULTS = [
  "1111111",
  "1111101",
  "1010110",
  "1101011",
  "011110-",
  "1111001",
  "100101-",
  "0101000",
];

const CATEGORIES = [
  ["Ms. Intramurals", ["Alex Rivera", "Sam Navarro", "Jamie Santos", "Robin Cruz"]],
  ["Mr. Intramurals", ["Chris Dela Vega", "Jordan Reyes", "Casey Mendoza", "Drew Villanueva"]],
];

const RUBRICS = [
  ["Formal Wear", [["Poise and Bearing", 40], ["Elegance of Attire", 30], ["Stage Presence", 30]]],
  ["Question and Answer", [["Content of Answer", 50], ["Delivery", 30], ["Confidence", 20]]],
];

const JUDGES = [
  ["Judge Aquino", "JDG001"],
  ["Judge Dimagiba", "JDG002"],
  ["Judge Castillo", "JDG003"],
];

// Share of the maximum points each participant gets, per category
const RATINGS = [
  [0.88, 0.95, 0.82, 0.91],
  [0.93, 0.84, 0.89, 0.8],
];

async function clear() {
  // Children first, to satisfy the foreign keys
  for (const model of [
    "judgeScore", "answer", "option", "question", "contest", "team",
    "pageantParticipant", "categoryRubric", "criteria", "rubric",
    "pageantCategory", "judge", "user",
  ]) {
    await prisma[model].deleteMany();
  }
  // Restart IDs at 1, so the screens show the same numbers after every reset
  await prisma.$executeRawUnsafe("DELETE FROM sqlite_sequence");
}

async function seedQuiz() {
  const contest = await prisma.contest.create({
    data: { contest: "Brain Collision Demo Quiz Bee" },
  });

  const questions = [];
  for (const [index, [question, points, options]] of QUESTIONS.entries()) {
    questions.push(
      await prisma.question.create({
        data: {
          contest_id: contest.id,
          question,
          points,
          is_active: index === ACTIVE,
          options: {
            create: options.map((option, i) => ({ option, is_correct: i === 0 })),
          },
        },
      })
    );
  }

  for (const [teamIndex, [team_name, access_code]] of TEAMS.entries()) {
    const team = await prisma.team.create({ data: { team_name, access_code } });
    for (const [i, mark] of [...RESULTS[teamIndex]].entries()) {
      if (mark === "-") continue;
      const is_correct = mark === "1";
      const options = QUESTIONS[i][2];
      await prisma.answer.create({
        data: {
          question_id: questions[i].id,
          team_id: team.id,
          answer: is_correct ? options[0] : options[1 + (teamIndex % 3)],
          is_correct,
        },
      });
    }
  }
}

async function seedPageant() {
  const rubrics = [];
  for (const [rubric, criteria] of RUBRICS) {
    rubrics.push(
      await prisma.rubric.create({
        data: {
          rubric,
          criteria: {
            create: criteria.map(([citerion, points]) => ({
              citerion,
              points,
              is_active: true,
            })),
          },
        },
        include: { criteria: { orderBy: { id: "asc" } } },
      })
    );
  }

  const judges = [];
  for (const [name, access_code] of JUDGES) {
    judges.push(await prisma.judge.create({ data: { name, access_code } }));
  }

  for (const [categoryIndex, [category, names]] of CATEGORIES.entries()) {
    const created = await prisma.pageantCategory.create({
      data: {
        category,
        categoryRubric: {
          create: rubrics.map((rubric) => ({ rubric_id: rubric.id })),
        },
      },
    });

    for (const [i, name] of names.entries()) {
      const participant = await prisma.pageantParticipant.create({
        data: { name, candidate_no: i + 1, pc_id: created.id },
      });

      for (const [judgeIndex, judge] of judges.entries()) {
        for (const [rubricIndex, rubric] of rubrics.entries()) {
          // The third judge has not scored the second category's Q&A yet,
          // so the screens also show what pending scores look like
          if (categoryIndex === 1 && judgeIndex === 2 && rubricIndex === 1) continue;

          for (const [c, criterion] of rubric.criteria.entries()) {
            const variation = (((judgeIndex + i + c) % 3) - 1) * 0.02;
            const raw = criterion.points * (RATINGS[categoryIndex][i] + variation);
            await prisma.judgeScore.create({
              data: {
                judge_id: judge.id,
                participant_id: participant.id,
                criteria_id: criterion.id,
                score: Math.min(criterion.points, Math.round(raw * 2) / 2),
              },
            });
          }
        }
      }
    }
  }
}

async function seedUsers() {
  const password = await bcrypt.hash("demo1234", 10);
  await prisma.user.createMany({
    data: [
      { name: "Demo Admin", username: "admin", password, role: "ADMIN" },
      { name: "Demo Facilitator", username: "facilitator", password },
    ],
  });
}

async function main() {
  await clear();
  await seedQuiz();
  await seedPageant();
  await seedUsers();

  console.log("Demo data ready in prisma/data/demo.db");
  console.log("Team codes: " + TEAMS.map(([, code]) => code).join(", "));
  console.log("Judge codes: " + JUDGES.map(([, code]) => code).join(", "));
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
