import { PrismaClient } from "../node_modules/.prisma-morgan/client/index.js";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();
const fresh = process.argv.includes("--fresh");
const adminOnly = process.argv.includes("--admin-only");
const memberPassword = "test123";

function pad(n) {
  return String(n).padStart(2, "0");
}

function toDateStr(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function addDays(s, n) {
  const d = new Date(s + "T12:00:00");
  d.setDate(d.getDate() + n);
  return toDateStr(d);
}

function monthKeyOf(s) {
  return s.slice(0, 7);
}

function addMonths(monthKey, n) {
  const [y, m] = monthKey.split("-").map(Number);
  const d = new Date(y, m - 1 + n, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

function daysInMonth(monthKey) {
  const [y, m] = monthKey.split("-").map(Number);
  return new Date(y, m, 0).getDate();
}

function weekKeyOf(s) {
  const d = new Date(s + "T12:00:00");
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return toDateStr(d);
}

const today = toDateStr(new Date());
const mk = monthKeyOf(today);
const wk = weekKeyOf(today);

async function ensureAdmin() {
  let admin = await prisma.user.findUnique({ where: { name: "admin" } });
  if (!admin) {
    admin = await prisma.user.create({
      data: {
        name: "admin",
        passwordHash: await bcrypt.hash("admin123", 10),
        role: "ADMIN",
        birthday: "1990-01-15",
      },
    });
    console.log("Created admin (admin / admin123)");
  }
  return admin;
}

async function clearDemoData() {
  await prisma.examQuestion.deleteMany();
  await prisma.examAssignment.deleteMany();
  await prisma.exam.deleteMany();
  await prisma.memberComment.deleteMany();
  await prisma.memberRequest.deleteMany();
  await prisma.experience.deleteMany();
  await prisma.experienceKind.deleteMany();
  await prisma.dailyTask.deleteMany();
  await prisma.dailyWorkLog.deleteMany();
  await prisma.task.deleteMany();
  await prisma.word.deleteMany();
  await prisma.sentence.deleteMany();
  await prisma.allowedIp.deleteMany();
  await prisma.user.deleteMany({ where: { role: "MEMBER" } });
  console.log("Cleared demo data (admin kept).");
}

async function seedUsers(hash) {
  const specs = [
    { name: "alex", birthday: "1994-11-03" },
    { name: "david", birthday: "1992-07-08" },
    { name: "emma", birthday: "1996-08-09" },
    { name: "john", birthday: "1995-03-12" },
    { name: "kim", birthday: "1997-05-19" },
    { name: "mary", birthday: "1998-10-25" },
  ];
  const users = {};
  for (const s of specs) {
    users[s.name] = await prisma.user.create({
      data: {
        name: s.name,
        passwordHash: hash,
        role: "MEMBER",
        birthday: s.birthday,
        active: s.active !== false,
      },
    });
  }
  const activeN = Object.values(users).filter((u) => u.active !== false).length;
  console.log(`Created ${Object.keys(users).length} member accounts (${activeN} active, password: ${memberPassword})`);
  return users;
}

function activeMembers(users) {
  return Object.values(users).filter((u) => u.active !== false);
}

function memberAt(members, i) {
  return members[i % members.length];
}

const MONTH_FOCUS = ["Client delivery", "Product improvements", "Support and maintenance"];
const WEEK_FOCUS = ["Feature work", "Fixes and review"];
const DAY_FOCUS = ["Design", "Coding", "Meeting", "Testing", "Deploy", "Review", "Support", "Research"];
const DAY_NOTES = [
  "Finished the main flow.",
  "Waiting on client feedback.",
  "Blocked on an API response.",
  "Paired with another member.",
  "Shipped to staging.",
  "Needs a follow-up tomorrow.",
];

function agedProgress(age, salt) {
  if (age <= 0) return [0, 15, 30, 45, 60, 75][salt % 6];
  if (age === 1) return [55, 70, 85, 100, 100][salt % 5];
  return [90, 100, 100, 100, 80][salt % 5];
}

function statusForProgress(progress, salt) {
  if (progress >= 100) return "COMPLETE";
  if (progress <= 0) return salt % 17 === 0 ? "FAIL" : "TODO";
  return salt % 19 === 0 ? "FAIL" : "IN_PROCESS";
}

async function createInChunks(rows, createMany) {
  const size = 200;
  for (let i = 0; i < rows.length; i += size) {
    await createMany(rows.slice(i, i + size));
  }
}

async function loadActiveMembers() {
  const rows = await prisma.user.findMany({
    where: { role: "MEMBER", active: true },
    orderBy: { name: "asc" },
  });
  /** @type {Record<string, { id: number }>} */
  const users = {};
  for (const u of rows) users[u.name] = u;
  return users;
}

async function seedIps() {
  for (const row of [
    { ip: "127.0.0.1", note: "Server PC" },
    { ip: "::1", note: "Server PC IPv6" },
    { ip: "192.168.1.10", note: "Office PC example" },
  ]) {
    await prisma.allowedIp.create({ data: row }).catch(() => {});
  }
}

async function migrateLegacyTasks() {
  const security = await prisma.task.updateMany({
    where: { visibility: "SECURITY" },
    data: { visibility: "COMMON" },
  });
  if (security.count > 0) console.log(`Updated ${security.count} task(s): SECURITY → COMMON`);
  const fund = await prisma.task.updateMany({
    where: { visibility: "FUND" },
    data: { visibility: "COMMON" },
  });
  if (fund.count > 0) console.log(`Updated ${fund.count} task(s): FUND → COMMON`);
}

async function seedWork(users, admin) {
  await migrateLegacyTasks();
  const active = activeMembers(users);
  if (active.length === 0) return;
  const john = users.john ?? active[0];
  const prevWk = addDays(wk, -7);

  const fixedTasks = [
    {
      periodType: "MONTH",
      periodKey: mk,
      title: "Release v2 client portal",
      description: "Finish UI and deploy to staging.",
      visibility: "COMMON",
      status: "IN_PROCESS",
      progress: 45,
      assigneeIndex: null,
    },
    {
      periodType: "MONTH",
      periodKey: mk,
      title: "Security audit — bank client",
      visibility: "COMMON",
      assigneeIndex: 1,
      status: "IN_PROCESS",
      progress: 30,
    },
    {
      periodType: "MONTH",
      periodKey: mk,
      title: "Internal documentation update",
      visibility: "COMMON",
      assigneeIndex: 2,
      status: "TODO",
    },
    {
      periodType: "WEEK",
      periodKey: wk,
      title: "ACME landing page",
      visibility: "COMMON",
      assigneeIndex: 0,
      status: "IN_PROCESS",
      progress: 65,
    },
    {
      periodType: "WEEK",
      periodKey: wk,
      title: "Team code review Friday",
      visibility: "COMMON",
      assigneeIndex: 0,
      status: "TODO",
    },
    {
      periodType: "WEEK",
      periodKey: wk,
      title: "API integration for partner X",
      visibility: "COMMON",
      assigneeIndex: 3,
      status: "IN_PROCESS",
      progress: 50,
    },
    {
      periodType: "WEEK",
      periodKey: wk,
      title: "Mobile app bug fixes",
      visibility: "COMMON",
      assigneeIndex: 5,
      status: "COMPLETE",
      progress: 100,
    },
    {
      periodType: "WEEK",
      periodKey: prevWk,
      title: "Previous week — server migration",
      visibility: "COMMON",
      assigneeIndex: 2,
      status: "COMPLETE",
      progress: 100,
    },
  ];

  const months = [0, 1, 2, 3].map((age) => addMonths(mk, -age));
  const weeks = Array.from({ length: 8 }, (_, age) => addDays(wk, -7 * age));

  const perMemberMonth = [];
  for (const [age, periodKey] of months.entries()) {
    active.forEach((u, i) => {
      MONTH_FOCUS.forEach((focus, j) => {
        const salt = u.id + age * 5 + i + j;
        const progress = agedProgress(age, salt);
        perMemberMonth.push({
          periodType: "MONTH",
          periodKey,
          title: `${focus} — ${u.name}`,
          description: `${focus} for ${periodKey}.`,
          visibility: "COMMON",
          assigneeId: u.id,
          createdById: admin.id,
          status: statusForProgress(progress, salt),
          progress,
        });
      });
    });
  }

  const perMemberWeek = [];
  for (const [age, periodKey] of weeks.entries()) {
    active.forEach((u, i) => {
      WEEK_FOCUS.forEach((focus, j) => {
        const salt = u.id + age * 3 + i + j * 2;
        const progress = agedProgress(age === 0 ? 0 : Math.min(age, 2), salt);
        perMemberWeek.push({
          periodType: "WEEK",
          periodKey,
          title: `${focus} — ${u.name}`,
          description: `${focus} for the week of ${periodKey}.`,
          visibility: "COMMON",
          assigneeId: u.id,
          createdById: u.id,
          status: statusForProgress(progress, salt),
          progress,
        });
      });
    });
  }

  const fixed = await Promise.all(
    fixedTasks.map((t) => {
      const { assigneeIndex, ...rest } = t;
      return prisma.task.create({
        data: {
          ...rest,
          assigneeId: assigneeIndex == null ? null : memberAt(active, assigneeIndex).id,
          createdById: admin.id,
        },
      });
    }),
  );
  await createInChunks(perMemberMonth, (data) => prisma.task.createMany({ data }));
  await createInChunks(perMemberWeek, (data) => prisma.task.createMany({ data }));

  const acmeTask = fixed.find((t) => t.title.includes("ACME"));

  const weekRows = await prisma.task.findMany({
    where: { periodType: "WEEK", assigneeId: { not: null } },
    select: { id: true, assigneeId: true, periodKey: true },
    orderBy: { id: "asc" },
  });
  const weekTaskByMember = new Map();
  for (const row of weekRows) {
    const key = `${row.assigneeId}:${row.periodKey}`;
    if (!weekTaskByMember.has(key)) weekTaskByMember.set(key, row.id);
  }

  const dates = new Set([today]);
  for (const weekStart of weeks) {
    for (let d = 0; d < 5; d++) {
      const date = addDays(weekStart, d);
      if (date <= today) dates.add(date);
    }
  }

  const dailyRows = [];
  const logRows = [];
  for (const date of dates) {
    const weekStart = weekKeyOf(date);
    const dayIndex = Math.abs(addDays(weekStart, 0).localeCompare(date));
    active.forEach((u, i) => {
      const count = 2 + (u.id % 2);
      let spent = 0;
      let progressSum = 0;
      for (let j = 0; j < count; j++) {
        const salt = u.id + date.length + i + j;
        const progress = date === today ? [0, 20, 40, 60][salt % 4] : agedProgress(date < addDays(today, -7) ? 2 : 1, salt);
        const status = statusForProgress(progress, salt);
        const startHour = 8 + ((u.id + j) % 4);
        const hours = Math.round((1.25 + (j % 3) * 0.75 + (u.id % 3) * 0.25) * 4) / 4;
        spent += hours;
        progressSum += progress;
        const linked = j === 0 ? weekTaskByMember.get(`${u.id}:${weekStart}`) : j === 1 && u.id === john.id ? acmeTask?.id : null;
        dailyRows.push({
          userId: u.id,
          date,
          title: `${DAY_FOCUS[(u.id + j + i) % DAY_FOCUS.length]} — ${u.name}`,
          description: DAY_NOTES[salt % DAY_NOTES.length],
          status,
          progress,
          spentHours: hours,
          timeFrom: `${pad(startHour)}:${j % 2 ? "30" : "00"}`,
          timeTo: `${pad(startHour + 2)}:${j % 2 ? "15" : "00"}`,
          commStatus: j === 0 ? "DONE" : j === 1 ? "PLANNED" : "NONE",
          commNote: j === 0 ? "Client call" : null,
          visitStatus: j === 0 && (u.id + dayIndex) % 7 === 0 ? "DONE" : "NONE",
          visitNote: j === 0 && (u.id + dayIndex) % 7 === 0 ? "On-site support" : null,
          taskId: linked ?? null,
        });
      }
      logRows.push({
        userId: u.id,
        date,
        totalHours: Math.round((spent + 0.5 + (u.id % 3) * 0.25) * 4) / 4,
        progress: Math.min(100, Math.round(progressSum / count)),
      });
    });
  }

  await createInChunks(dailyRows, (data) => prisma.dailyTask.createMany({ data }));
  await createInChunks(logRows, (data) => prisma.dailyWorkLog.createMany({ data }));

  console.log(
    `Created ${fixed.length + perMemberMonth.length + perMemberWeek.length} month/week To Dos, ${dailyRows.length} daily To Dos, and ${logRows.length} daily progress logs for ${active.length} members (${months.length} months, ${weeks.length} weeks).`,
  );
}

const ENGLISH_SEED_COUNT = 800;

const STARTER_WORDS = [
  ["apple", "둥근 과일"],
  ["book", "읽기 위해 묶은 책"],
  ["computer", "데이터를 처리하는 전자 기기"],
  ["river", "흐르는 물줄기"],
  ["happy", "기쁨이나 즐거움을 느끼는"],
  ["build", "짓거나 만들다"],
  ["fast", "빠르게 움직이는"],
  ["friend", "좋아하고 신뢰하는 사람"],
  ["market", "물건을 파는 장소"],
  ["window", "빛이 들어오게 벽에 낸 구멍"],
  ["strong", "힘이 센"],
  ["quiet", "소리가 거의 없는"],
  ["learn", "지식을 얻다"],
  ["write", "글자나 글을 쓰다"],
  ["speak", "말로 말하다"],
  ["listen", "소리에 귀 기울이다"],
  ["think", "생각하다"],
  ["change", "다르게 만들다"],
  ["problem", "풀어야 할 어려움"],
  ["answer", "질문에 대한 대답"],
  ["office", "일하는 곳"],
  ["meeting", "이야기하기 위해 모이는 자리"],
  ["project", "계획된 일"],
  ["deadline", "마감일"],
  ["budget", "돈에 대한 계획"],
  ["client", "일을 맡기는 고객"],
  ["team", "함께 일하는 무리"],
  ["email", "전자 메일"],
  ["password", "접근용 비밀 단어"],
  ["server", "서비스를 제공하는 컴퓨터"],
  ["network", "연결된 컴퓨터들"],
  ["security", "해로부터의 보호"],
  ["update", "더 새롭게 하다"],
  ["install", "소프트웨어를 설치하다"],
  ["backup", "안전을 위한 데이터 복사"],
  ["error", "잘못된 것"],
  ["success", "목표를 이룬 것"],
  ["improve", "더 나아지게 하다"],
  ["review", "다시 살펴보다"],
  ["submit", "승인을 위해 제출하다"],
];

const STARTER_SENTENCES = [
  ["How are you today?", "오늘 기분이 어떠세요?"],
  ["I will finish the task by Friday.", "금요일까지 그 일을 끝내겠습니다."],
  ["Could you send me the report?", "보고서를 보내 주시겠어요?"],
  ["The meeting starts at ten.", "회의는 10시에 시작합니다."],
  ["We need to update the server this weekend.", "이번 주말에 서버를 업데이트해야 합니다."],
  ["Please review my code before merge.", "병합 전에 제 코드를 검토해 주세요."],
  ["The client approved the new design.", "고객이 새 디자인을 승인했습니다."],
  ["I worked eight hours yesterday.", "어제 8시간 일했습니다."],
  ["There is a problem with the login page.", "로그인 페이지에 문제가 있습니다."],
  ["Let me know if you have any questions.", "질문이 있으면 알려 주세요."],
  ["The project deadline is next month.", "프로젝트 마감은 다음 달입니다."],
  ["She joined our team last week.", "그녀는 지난주에 우리 팀에 합류했습니다."],
  ["We spent too much on hosting last quarter.", "지난 분기에 호스팅에 너무 많이 썼습니다."],
  ["Can we schedule a call tomorrow?", "내일 통화 일정을 잡을 수 있을까요?"],
  ["The exam results will be ready soon.", "시험 결과가 곧 나올 것입니다."],
];

const WORD_TOPICS_KO = [
  "비즈니스",
  "기술",
  "여행",
  "건강",
  "교육",
  "자연",
  "문화",
  "금융",
  "소통",
  "과학",
  "예술",
  "음식",
  "스포츠",
  "법률",
  "공학",
];

const WORD_TRAITS_KO = [
  "필수",
  "일반",
  "고급",
  "일상",
  "실용",
  "격식",
  "비격식",
  "기술",
  "유용",
  "현대",
  "전통",
  "표준",
  "핵심",
  "기초",
  "전문",
];

const WORD_FORMS_KO = ["용어", "표현", "개념", "기술", "규칙", "도구", "아이디어", "방법", "습관", "목표"];

const SENTENCE_FRAMES = [
  (n) => [`I will review lesson ${n} after lunch.`, `점심 후 ${n}번 레슨을 복습하겠습니다.`],
  (n) => [`Could you explain item ${n} again?`, `${n}번 항목을 다시 설명해 주시겠어요?`],
  (n) => [`We finished module ${n} yesterday.`, `어제 ${n}번 모듈을 마쳤습니다.`],
  (n) => [`Please send the notes for section ${n}.`, `${n}번 섹션 노트를 보내 주세요.`],
  (n) => [`The quiz for unit ${n} starts at nine.`, `${n}번 단원 퀴즈는 9시에 시작합니다.`],
  (n) => [`She practiced sentence ${n} three times.`, `그녀는 ${n}번 문장을 세 번 연습했습니다.`],
  (n) => [`They updated the guide for step ${n}.`, `그들은 ${n}번 단계 안내를 업데이트했습니다.`],
  (n) => [`Let us discuss example ${n} tomorrow.`, `내일 ${n}번 예문을 논의하겠습니다.`],
];

function buildSeedWords(fromIndex, toIndex) {
  const out = [];
  for (let i = fromIndex; i < toIndex; i++) {
    if (i < STARTER_WORDS.length) {
      const [word, meaning] = STARTER_WORDS[i];
      out.push({ word, meaning });
      continue;
    }
    const n = i + 1;
    const topicKo = WORD_TOPICS_KO[i % WORD_TOPICS_KO.length];
    const traitKo = WORD_TRAITS_KO[(i >> 4) % WORD_TRAITS_KO.length];
    const formKo = WORD_FORMS_KO[(i >> 7) % WORD_FORMS_KO.length];
    const traitEn = ["essential", "common", "advanced", "daily", "practical"][i % 5];
    const formEn = ["term", "phrase", "concept", "skill", "rule"][i % 5];
    out.push({
      word: `${traitEn} ${formEn} ${n}`,
      meaning: `${topicKo} 분야의 ${traitKo} ${formKo}.`,
    });
  }
  return out;
}

function buildSeedSentences(fromIndex, toIndex) {
  const out = [];
  for (let i = fromIndex; i < toIndex; i++) {
    if (i < STARTER_SENTENCES.length) {
      const [sentence, translation] = STARTER_SENTENCES[i];
      out.push({ sentence, translation });
      continue;
    }
    const n = i + 1;
    const [sentence, translation] = SENTENCE_FRAMES[i % SENTENCE_FRAMES.length](n);
    out.push({ sentence, translation });
  }
  return out;
}

async function seedEnglish({ replace = false } = {}) {
  const wordCount = await prisma.word.count();
  const sentenceCount = await prisma.sentence.count();

  if (replace) {
    await prisma.word.deleteMany();
    await prisma.sentence.deleteMany();
  }

  const nextWords = replace ? 0 : wordCount;
  const nextSentences = replace ? 0 : sentenceCount;

  if (nextWords >= ENGLISH_SEED_COUNT && nextSentences >= ENGLISH_SEED_COUNT) {
    console.log(`English already has ${wordCount} words and ${sentenceCount} sentences.`);
    return;
  }

  const words = buildSeedWords(nextWords, ENGLISH_SEED_COUNT);
  const sentences = buildSeedSentences(nextSentences, ENGLISH_SEED_COUNT);

  if (words.length) await prisma.word.createMany({ data: words });
  if (sentences.length) await prisma.sentence.createMany({ data: sentences });

  console.log(
    `English: added ${words.length} words and ${sentences.length} sentences (totals target ${ENGLISH_SEED_COUNT} each).`,
  );
}

async function seedExperience(users) {
  const kinds = await Promise.all(
    ["Frontend", "Backend", "DevOps", "Client meeting", "Onboarding"].map((name) =>
      prisma.experienceKind.create({ data: { name } }),
    ),
  );
  console.log(`Created ${kinds.length} video kinds (upload videos in the Video page).`);
}

async function seedDashboardFeed(users, admin) {
  const requestSamples = [
    {
      name: "john",
      body: "Can we approve remote work on Fridays? I can stay on chat.",
      reply: "Approved — note it on your daily plan each Friday.",
    },
    {
      name: "mary",
      body: "Need read access to the staging database for regression tests.",
    },
    {
      name: "david",
      body: "Client wants a demo moved to Tuesday. Can admin join the call?",
      reply: "Yes — send a calendar invite for 2:00 PM.",
    },
    {
      name: "emma",
      body: "Submitting travel receipts from last week's site visit — which cost center?",
    },
    {
      name: "alex",
      body: "New monitor request: is there a spending cap per person?",
      reply: "Up to $350 without extra approval.",
    },
    {
      name: "kim",
      body: "PTO for the last week of the month — already on the shared calendar.",
    },
  ];

  let requestCount = 0;
  for (const row of requestSamples) {
    const member = users[row.name];
    if (!member?.active) continue;
    const daysAgo = requestCount;
    const stamp = new Date();
    stamp.setDate(stamp.getDate() - daysAgo);
    await prisma.memberRequest.create({
      data: {
        userId: member.id,
        body: row.body,
        adminReply: row.reply ?? null,
        adminReplyAt: row.reply ? stamp : null,
        createdAt: stamp,
        updatedAt: stamp,
      },
    });
    requestCount++;
  }

  const commentRows = [
    { name: "john", body: "Shipped the login fix to staging." },
    { name: "mary", body: "English study group at 5pm if anyone wants to join." },
    { name: "david", body: "Client call went well — notes in the work task." },
    { name: "admin", body: "Reminder: update daily To Dos before end of day." },
    { name: "kim", body: "October expense reports are almost complete." },
    { name: "alex", body: "Video upload for onboarding is ready for review." },
  ];

  for (let i = 0; i < commentRows.length; i++) {
    const row = commentRows[i];
    const author = row.name === "admin" ? admin : users[row.name];
    if (!author) continue;
    const stamp = new Date();
    stamp.setHours(stamp.getHours() - i * 5);
    await prisma.memberComment.create({
      data: { userId: author.id, body: row.body, createdAt: stamp },
    });
  }

  console.log(`Created ${requestCount} member requests and ${commentRows.length} dashboard comments.`);
}

function mulberry32(seed) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickN(items, n, seed) {
  if (n <= 0 || items.length === 0) return [];
  const copy = [...items];
  const rnd = mulberry32(seed);
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, Math.min(n, copy.length));
}

function buildExamQuestionRows(assignmentId, exam, words, sentences) {
  const pickedWords = pickN(words, exam.wordCount, assignmentId * 17 + 1);
  const pickedSentences = pickN(sentences, exam.sentenceCount, assignmentId * 31 + 7);
  const rows = [];
  let order = 1;
  for (const w of pickedWords) {
    rows.push({ assignmentId, order: order++, type: "WORD", prompt: w.meaning, expected: w.word });
  }
  for (const s of pickedSentences) {
    rows.push({
      assignmentId,
      order: order++,
      type: "SENTENCE",
      prompt: s.translation,
      expected: s.sentence,
    });
  }
  return rows;
}

function fakeMemberAnswer(expected, order, memberIndex) {
  const mode = (memberIndex + order) % 3;
  if (mode === 0) return expected;
  if (mode === 1) return `Draft answer ${memberIndex + 1}-${order}`;
  return expected.length > 4 ? expected.slice(0, Math.ceil(expected.length * 0.6)) : expected;
}

function shouldSeedSubmit(daysAgo, memberIndex, examIndex) {
  if (daysAgo === 0) return memberIndex % 2 === 0;
  if (daysAgo <= 2 && (memberIndex + examIndex) % 6 === 0) return false;
  return true;
}

async function seedAssignmentSubmission(assignment, exam, memberIndex, examIndex, daysAgo, words, sentences) {
  const rows = buildExamQuestionRows(assignment.id, exam, words, sentences);
  if (rows.length === 0) return;

  const submit = shouldSeedSubmit(daysAgo, memberIndex, examIndex);
  await prisma.examQuestion.createMany({
    data: rows.map((r) => ({
      ...r,
      answer: submit ? fakeMemberAnswer(r.expected, r.order, memberIndex) : null,
    })),
  });

  if (!submit) return;

  const submittedAt = new Date(exam.date + "T16:30:00");
  submittedAt.setMinutes(submittedAt.getMinutes() + memberIndex);
  await prisma.examAssignment.update({
    where: { id: assignment.id },
    data: { submittedAt },
  });
}

async function seedExams(users) {
  const members = activeMembers(users);
  if (members.length === 0) return;

  const [wordAgg, sentenceAgg] = await Promise.all([
    prisma.word.aggregate({ _max: { id: true } }),
    prisma.sentence.aggregate({ _max: { id: true } }),
  ]);
  const wordMaxId = wordAgg._max.id ?? 1;
  const sentenceMaxId = sentenceAgg._max.id ?? 1;

  const [words, sentences] = await Promise.all([
    prisma.word.findMany({
      where: { id: { gte: 1, lte: wordMaxId } },
      select: { word: true, meaning: true },
    }),
    prisma.sentence.findMany({
      where: { id: { gte: 1, lte: sentenceMaxId } },
      select: { sentence: true, translation: true },
    }),
  ]);

  const examCount = 72;
  const stepDays = 2;

  let created = 0;
  let submitCount = 0;
  for (let i = 0; i < examCount; i++) {
    const daysAgo = i * stepDays;
    const date = addDays(today, -daysAgo);
    const wordCount = 5 + (i % 11);
    const sentenceCount = 5 + ((i + 3) % 11);
    const exam = await prisma.exam.create({
      data: {
        date,
        wordCount,
        wordFrom: 1,
        wordTo: wordMaxId,
        sentenceCount,
        sentenceFrom: 1,
        sentenceTo: sentenceMaxId,
        assignments: {
          create: members.map((m, mi) => ({
            userId: m.id,
            score:
              daysAgo <= 2 && (mi + i) % 6 === 0
                ? null
                : Math.min(100, Math.max(0, 48 + ((mi * 7 + i * 3) % 50) + (i % 5) - 2)),
          })),
        },
      },
    });
    await prisma.exam.update({
      where: { id: exam.id },
      data: { createdAt: new Date(date + "T12:00:00") },
    });

    const assignments = await prisma.examAssignment.findMany({
      where: { examId: exam.id },
      orderBy: { userId: "asc" },
    });
    const memberIndexByUserId = new Map(members.map((m, mi) => [m.id, mi]));

    for (const a of assignments) {
      const mi = memberIndexByUserId.get(a.userId) ?? 0;
      await seedAssignmentSubmission(a, exam, mi, i, daysAgo, words, sentences);
      if (shouldSeedSubmit(daysAgo, mi, i)) submitCount++;
    }

    created++;
  }
  console.log(
    `Created ${created} exams with marks, ${submitCount} submitted assignments (answers) for ${members.length} members.`,
  );
}

async function refreshExamSeeds() {
  await prisma.examQuestion.deleteMany();
  await prisma.examAssignment.deleteMany();
  await prisma.exam.deleteMany();
  const users = await loadActiveMembers();
  if (Object.keys(users).length === 0) {
    console.log("No active members. Run: npm run db:seed:demo");
    return;
  }
  await seedExams(users);
}

async function refreshDashboardFeed(admin) {
  await prisma.memberComment.deleteMany();
  await prisma.memberRequest.deleteMany();
  const users = await loadActiveMembers();
  if (Object.keys(users).length === 0) {
    console.log("No active members. Run: npm run db:seed:demo");
    return;
  }
  await seedDashboardFeed(users, admin);
}

async function main() {
  const admin = await ensureAdmin();
  await migrateLegacyTasks();

  if (adminOnly) {
    console.log("Database ready (admin only). Add members in Users, or run: npm run db:seed:demo");
    return;
  }

  const englishOnly = process.argv.includes("--english");
  const workOnly = process.argv.includes("--work");
  const examsOnly = process.argv.includes("--exams");
  const dashboardOnly = process.argv.includes("--dashboard");

  if (dashboardOnly) {
    await refreshDashboardFeed(admin);
    console.log("Dashboard requests and comments refreshed.");
    return;
  }

  if (examsOnly) {
    await refreshExamSeeds();
    console.log("Exam demo data refreshed.");
    return;
  }

  if (workOnly) {
    const users = await loadActiveMembers();
    const active = activeMembers(users);
    if (active.length === 0) {
      console.log("No active members. Run: npm run db:seed:demo");
      return;
    }
    await prisma.dailyTask.deleteMany();
    await prisma.dailyWorkLog.deleteMany();
    await prisma.task.deleteMany();
    await seedWork(users, admin);
    console.log(`Work plans refreshed for ${active.length} active members.`);
    return;
  }

  if (englishOnly) {
    await seedEnglish({ replace: process.argv.includes("--replace") });
    return;
  }

  const memberCount = await prisma.user.count({ where: { role: "MEMBER" } });

  if (!fresh) {
    if (memberCount > 0) {
      console.log(
        "Data already in database. Demo reset: npm run db:seed:demo. English only: node prisma/seed.mjs --english",
      );
    } else {
      console.log("Database ready (admin only). Add members in Users, or run: npm run db:seed:demo");
    }
    return;
  }

  if (fresh) {
    await clearDemoData();
    const hash = await bcrypt.hash(memberPassword, 10);
    const users = await seedUsers(hash);
    await seedIps();
    await seedWork(users, admin);
    await seedEnglish();
    await seedExperience(users);
    await seedDashboardFeed(users, admin);
    await seedExams(users);
    const active = activeMembers(users);
    console.log("\nDone. Logins:");
    console.log("  admin / admin123");
    console.log(`  ${active.map((u) => u.name).join(", ")} / ${memberPassword}`);
  }
}

await main();
await prisma.$disconnect();
