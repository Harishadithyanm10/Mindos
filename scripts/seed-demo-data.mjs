import assert from 'node:assert/strict';
import {
  applicationDefault,
  getApps,
  initializeApp,
} from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

const TARGET_UID = 'VQddto3qC0UcKsD5ZGZgjwfAnSp1';
const START_DATE = '2026-12-08';
const END_DATE = '2027-01-06';
const TIME_ZONE_OFFSET = '+05:30';
const MAX_TRANSACTION_WRITES = 450;
const APP_NAME = 'mindos-demo-data-seeder';

function dayAtOffset(offset) {
  const date = new Date(`${START_DATE}T12:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

function timestampAt(dateKey, time) {
  return new Date(`${dateKey}T${time}:00${TIME_ZONE_OFFSET}`);
}

function plusMinutes(date, minutes) {
  return new Date(date.getTime() + minutes * 60_000);
}

function addDocument(plan, kind, path, data) {
  plan.push({ kind, path, data });
}

function makeTasks() {
  const plan = [];
  const taskSpecs = [
    ['Implement task filters in MindOS', 'Verify All, Today, Upcoming, and Completed filters with real Firestore data.', 'Work', 'high', 1, 'completed', '10:00'],
    ['Polish task loading and empty states', 'Check loading, empty, and recoverable error states on the task screen.', 'Work', 'medium', 3, 'pending', null],
    ['Review Firestore rules for habit completions', 'Confirm completion IDs use local YYYY-MM-DD dates and reject unscheduled days.', 'Work', 'high', 4, 'completed', '16:00'],
    ['Test Android Quick Create keyboard flow', 'Exercise title, description, priority, due date, and successful submission.', 'Work', 'medium', 0, 'pending', '14:00'],
    ['Complete the React Native TextInput module', 'Practice controlled inputs, refs, keyboard types, and validation.', 'Study', 'medium', 5, 'completed', null],
    ['Build a reusable React Native form card', 'Create a small accessible form with labels, errors, and a submit state.', 'Study', 'medium', 7, 'pending', '18:30'],
    ['Practice React Navigation deep links', 'Trace route params and notification links through Expo Router.', 'Study', 'low', 8, 'completed', null],
    ['Read React Native rendering documentation', 'Summarize reconciliation, native views, and render performance.', 'Study', 'low', 10, 'pending', null],
    ['Implement linear regression in Python', 'Use a small synthetic dataset and explain the loss function.', 'Study', 'medium', 2, 'completed', '12:00'],
    ['Compare precision and recall on a sample model', 'Record the trade-offs and confusion-matrix interpretation.', 'Study', 'low', 11, 'pending', null],
    ['Study attention mechanisms', 'Write a short explanation of queries, keys, values, and attention scores.', 'Study', 'medium', 13, 'pending', '19:00'],
    ['Solve DSA arrays and hashing set', 'Complete a focused set of array and hash-map problems.', 'Study', 'high', 0, 'completed', '11:00'],
    ['Practice graph BFS and DFS problems', 'Solve traversal problems and explain visited-set invariants.', 'Study', 'high', 6, 'pending', '17:00'],
    ['Review dynamic programming patterns', 'Practice state definition, transitions, and base cases.', 'Study', 'high', 9, 'pending', null],
    ['Complete binary search practice set', 'Cover boundary conditions and lower/upper bound variants.', 'Study', 'medium', 12, 'completed', '18:00'],
    ['Solve heap and priority queue problems', 'Implement heap operations and solve two scheduling questions.', 'Study', 'medium', 15, 'pending', null],
    ['Take one timed DSA mock', 'Complete a timed set, then review correctness and complexity.', 'Study', 'high', 18, 'pending', '10:30'],
    ['Submit the DBMS assignment', 'Finish the normalization questions and verify the submitted file.', 'Study', 'high', 2, 'completed', '15:00'],
    ['Finish the mobile app lab record', 'Document screenshots, implementation notes, and test results.', 'Study', 'medium', 5, 'pending', null],
    ['Prepare college presentation slides', 'Create a concise deck and rehearse the key transitions.', 'Study', 'medium', 8, 'completed', '13:00'],
    ['Review operating systems notes', 'Revise process scheduling, synchronization, and memory topics.', 'Study', 'low', 11, 'pending', null],
    ['Summarize research paper literature', 'Group related work by approach and note unresolved limitations.', 'Study', 'high', 3, 'completed', '16:30'],
    ['Draft the research methodology section', 'Write the proposed method, evaluation criteria, and scope.', 'Study', 'high', 14, 'pending', '20:00'],
    ['Organize paper citations and references', 'Check citation consistency and complete missing bibliographic details.', 'Study', 'medium', 17, 'pending', null],
    ['Tailor a resume for a fictional demo role', 'Create a clearly fictional resume variant for testing application notes.', 'Work', 'high', 4, 'completed', '12:30'],
    ['Write the portfolio project README', 'Document setup, screenshots, architecture, and lessons learned.', 'Work', 'medium', 9, 'pending', null],
    ['Practice behavioral interview answers', 'Draft concise STAR examples for collaboration and problem solving.', 'Work', 'medium', 12, 'completed', '18:30'],
    ['Review mobile system design prompts', 'Practice offline sync, pagination, caching, and error handling.', 'Work', 'high', 16, 'pending', '11:00'],
    ['Complete a mock DSA interview round', 'Explain the approach aloud and review time and space complexity.', 'Work', 'high', 20, 'pending', null],
    ['Record a two-minute technical introduction', 'Practice a clear, truthful summary of skills and project experience.', 'Personal', 'medium', 21, 'pending', '17:30'],
    ['Plan weekly groceries and meals', 'Make a short list before the next grocery run.', 'Personal', 'low', 1, 'completed', null],
    ['Renew library books and tidy the desk', 'Handle the library visit and clear the study workspace.', 'Personal', 'low', 7, 'pending', null],
  ];

  taskSpecs.forEach(
    ([title, description, category, priority, dueOffset, status, dueTime], index) => {
      const id = `demo_v1_task_${String(index + 1).padStart(2, '0')}`;
      const createdOffset =
        dueOffset === null
          ? (index * 3) % 18
          : Math.max(0, dueOffset - (1 + (index % 4)));
      const createdAt = timestampAt(dayAtOffset(createdOffset), '08:30');
      const completedOffset =
        status === 'completed'
          ? Math.max(
              createdOffset,
              Math.min(dueOffset ?? createdOffset + 1, 29),
            )
          : null;
      const completedAt =
        completedOffset === null
          ? null
          : timestampAt(dayAtOffset(completedOffset), '17:30');

      addDocument(plan, 'tasks', `users/${TARGET_UID}/tasks/${id}`, {
        id,
        title,
        description,
        priority,
        category,
        status,
        dueDate: dueOffset === null ? null : dayAtOffset(dueOffset),
        dueTime,
        reminder: false,
        createdAt,
        updatedAt: completedAt ?? plusMinutes(createdAt, 15),
        completedAt,
      });
    },
  );

  const monthlyGoals = [
    ['Complete MindOS V1', 'Finish and review the V1 feature set; demo goal task.', 'Work', 'high'],
    ['Improve React Native skills', 'Practice native inputs, keyboard handling, navigation, and performance.', 'Study', 'medium'],
    ['Practice DSA consistently', 'Complete a steady set of DSA practice sessions during the demo month.', 'Study', 'high'],
    ['Complete portfolio projects', 'Ship and document portfolio work with clear setup instructions.', 'Work', 'medium'],
    ['Improve interview readiness', 'Practice technical explanations and behavioral examples.', 'Personal', 'medium'],
  ];

  monthlyGoals.forEach(([title, description, category, priority], index) => {
    const id = `demo_v1_goal_${String(index + 1).padStart(2, '0')}`;
    const createdAt = timestampAt(dayAtOffset(index * 2), '09:00');
    addDocument(plan, 'tasks', `users/${TARGET_UID}/tasks/${id}`, {
      id,
      title: `Monthly goal: ${title}`,
      description: `DEMO GOAL — ${description}`,
      priority,
      category,
      status: 'pending',
      dueDate: END_DATE,
      dueTime: null,
      reminder: false,
      createdAt,
      updatedAt: createdAt,
      completedAt: null,
    });
  });

  return plan;
}

const habitSpecs = [
  {
    id: 'demo_v1_habit_morning_exercise',
    name: 'Morning exercise',
    description: 'A short movement session to start the day with energy.',
    icon: 'dumbbell',
    category: 'Fitness',
    color: '#F2B866',
    frequency: { type: 'daily', weekdays: [] },
    reminderTime: '07:00',
    missedOffsets: [2, 8, 17, 25],
  },
  {
    id: 'demo_v1_habit_dsa_practice',
    name: 'DSA practice',
    description: 'Practice one focused data structures or algorithms problem.',
    icon: 'book-open',
    category: 'Learning',
    color: '#9B87FF',
    frequency: { type: 'weekdays', weekdays: [1, 2, 3, 4, 5] },
    reminderTime: '18:00',
    missedOffsets: [2, 8, 16, 24],
  },
  {
    id: 'demo_v1_habit_coding_practice',
    name: 'Coding practice',
    description: 'Spend time implementing or improving a small piece of code.',
    icon: 'sparkles',
    category: 'Learning',
    color: '#62A8FF',
    frequency: { type: 'daily', weekdays: [] },
    reminderTime: '19:00',
    missedOffsets: [6, 14, 23],
  },
  {
    id: 'demo_v1_habit_reading',
    name: 'Reading',
    description: 'Read a few pages of a technical or personal-interest book.',
    icon: 'book-open',
    category: 'Learning',
    color: '#6ED6C3',
    frequency: { type: 'daily', weekdays: [] },
    reminderTime: '20:30',
    missedOffsets: [5, 13, 22, 28],
  },
  {
    id: 'demo_v1_habit_ai_ml_learning',
    name: 'Learning AI/ML',
    description: 'Review one AI/ML concept and capture a short learning note.',
    icon: 'sparkles',
    category: 'Learning',
    color: '#F07178',
    frequency: { type: 'weekdays', weekdays: [1, 2, 3, 4, 5] },
    reminderTime: '17:30',
    missedOffsets: [3, 9, 17, 25],
  },
  {
    id: 'demo_v1_habit_water',
    name: 'Drinking sufficient water',
    description: 'Work toward the daily water goal and record a completed day.',
    icon: 'droplets',
    category: 'Health',
    color: '#62A8FF',
    frequency: { type: 'daily', weekdays: [] },
    target: 8,
    reminderTime: '13:00',
    missedOffsets: [1, 10, 19, 27],
  },
  {
    id: 'demo_v1_habit_daily_planning',
    name: 'Daily planning',
    description: 'Choose a few priorities and make a realistic plan for the day.',
    icon: 'leaf',
    category: 'Productivity',
    color: '#9B87FF',
    frequency: { type: 'daily', weekdays: [] },
    reminderTime: '08:00',
    missedOffsets: [7, 15, 20, 29],
  },
];

function isScheduled(frequency, dateKey) {
  if (frequency.type === 'daily') return true;
  const weekday = new Date(`${dateKey}T12:00:00.000Z`).getUTCDay();
  return frequency.weekdays.includes(weekday);
}

function makeHabits() {
  const plan = [];
  habitSpecs.forEach((habit, habitIndex) => {
    const { missedOffsets, ...habitFields } = habit;
    const createdAt = timestampAt(START_DATE, '06:30');
    addDocument(
      plan,
      'habits',
      `users/${TARGET_UID}/habits/${habit.id}`,
      {
        id: habit.id,
        name: habit.name,
        description: habit.description,
        icon: habit.icon,
        category: habit.category,
        color: habit.color,
        frequency: habit.frequency,
        target: habit.target ?? null,
        reminderTime: habit.reminderTime ?? null,
        startDate: START_DATE,
        isActive: true,
        createdAt,
        updatedAt: createdAt,
      },
    );

    for (let offset = 0; offset < 30; offset += 1) {
      const date = dayAtOffset(offset);
      if (!isScheduled(habit.frequency, date) || missedOffsets.includes(offset)) {
        continue;
      }

      const data = {
        date,
        completedAt: timestampAt(
          date,
          ['07:15', '08:45', '10:00', '11:30', '12:30', '13:15', '09:00'][
            habitIndex
          ],
        ),
      };
      if (habit.target) data.value = habit.target;
      addDocument(
        plan,
        'habitCompletions',
        `users/${TARGET_UID}/habits/${habit.id}/completions/${date}`,
        data,
      );
    }
  });
  return plan;
}

function makeEvents() {
  const eventSpecs = [
    ['MindOS sprint planning', 'Review the demo backlog and pick a realistic focus for the week.', 0, 0, '09:30', '10:15'],
    ['College project work session', 'Work through the next milestone with a short checklist.', 1, 1, '15:00', '16:30'],
    ['React Native study block', 'Practice controlled inputs and layout behavior.', 3, 3, '10:00', '11:30'],
    ['Research paper literature review', 'Compare papers and record a concise synthesis.', 5, 5, '14:00', '16:00'],
    ['College lab submission deadline', 'Demo deadline for the mobile application lab record.', 7, 7, '09:00', '09:30'],
    ['DSA mock interview practice', 'A fictional self-practice slot; no real recruiter is involved.', 9, 9, '18:00', '19:00'],
    ['AI/ML study session', 'Review model evaluation and make revision notes.', 11, 11, '11:00', '12:30'],
    ['Personal errands', 'Demo calendar block for groceries and household tasks.', 13, 13, '16:00', '17:00'],
    ['Research paper methodology review', 'Review the draft method and evaluation plan.', 16, 16, '10:00', '11:30'],
    ['Fictional demo application deadline', 'A synthetic deadline used only to test the Career tracker.', 20, 20, '09:00', '09:30'],
    ['Portfolio project review', 'Check project documentation and collect follow-up tasks.', 24, 24, '14:00', '15:00'],
    ['Monthly reflection and planning', 'Look back on the demo period and plan the next month.', 29, 29, '17:00', '18:00'],
  ];
  const palette = ['#9B87FF', '#6ED6C3', '#F2B866', '#F07178', '#62A8FF'];
  return eventSpecs.map(
    ([title, description, startOffset, endOffset, startTime, endTime], index) => {
      const id = `demo_v1_event_${String(index + 1).padStart(2, '0')}`;
      const createdAt = timestampAt(
        dayAtOffset(Math.max(0, startOffset - 2)),
        '09:00',
      );
      return {
        kind: 'events',
        path: `users/${TARGET_UID}/events/${id}`,
        data: {
          id,
          title: `[Demo] ${title}`,
          description,
          startDate: dayAtOffset(startOffset),
          endDate: dayAtOffset(endOffset),
          startTime,
          endTime,
          color: palette[index % palette.length],
          createdAt,
          updatedAt: plusMinutes(createdAt, 10),
        },
      };
    },
  );
}

function makeNotes() {
  const noteSpecs = [
    ['React Native learning roadmap', 'Learning', true, 'DEMO NOTE — React Native learning roadmap\n\n1. Refresh TypeScript and component fundamentals.\n2. Practice controlled inputs, keyboard behavior, and accessibility.\n3. Build navigation flows and handle loading/error states.\n4. Review native performance, app lifecycle, and offline behavior.\n5. Ship a small project and document trade-offs.'],
    ['AI/ML learning roadmap', 'Learning', true, 'DEMO NOTE — AI/ML learning roadmap\n\nStart with Python, probability, linear algebra, and data preparation. Build small regression and classification examples, compare metrics, and keep a short experiment log. Move to neural-network fundamentals only after the evaluation basics are clear.'],
    ['Career goals', 'Career', true, 'DEMO NOTE — Career goals\n\nFocus on demonstrable engineering work, clear communication, and steady interview practice. Keep the goals realistic and review progress weekly. All application records in this dataset are fictional UI fixtures.'],
    ['International job search', 'Career', false, 'DEMO NOTE — International job search\n\nTrack country, role, time zone, work authorization questions, and application dates. Use only verified company career pages in real searches. The links and companies in the seed dataset are placeholders, not actual opportunities.'],
    ['MindOS development ideas', 'MindOS', true, 'DEMO NOTE — MindOS ideas\n\nExplore accessible keyboard-aware forms, reliable reminders, calendar/task connections, useful empty states, and clear offline feedback. Validate changes on both iOS and Android before release.'],
    ['Research paper ideas', 'Research', false, 'DEMO NOTE — Research ideas\n\nPotential directions: evaluate privacy-aware productivity analytics, compare lightweight recommendation approaches, and study how interruption-aware focus sessions affect task completion. Narrow the question before selecting a method.'],
    ['Interview preparation notes', 'Career', false, 'DEMO NOTE — Interview prep\n\nPractice explaining one project end-to-end: constraints, architecture, testing, trade-offs, and what you would improve. For coding questions, clarify assumptions, state complexity, and test edge cases aloud.'],
    ['Weekly reflections', 'Reflection', false, 'DEMO NOTE — Weekly reflection\n\nWhat moved forward? What took longer than expected? Which habit was easiest to keep? Pick one small adjustment for the next week and avoid turning the review into a long to-do list.'],
  ];

  return noteSpecs.map(([title, category, isPinned, content], index) => {
    const id = `demo_v1_note_${String(index + 1).padStart(2, '0')}`;
    const createdAt = timestampAt(dayAtOffset(index * 2), '12:00');
    return {
      kind: 'notes',
      path: `users/${TARGET_UID}/notes/${id}`,
      data: {
        id,
        title,
        content,
        category,
        isPinned,
        createdAt,
        updatedAt: plusMinutes(createdAt, index * 11),
      },
    };
  });
}

function makeFocusSessions(taskPlan) {
  const date = START_DATE;
  const taskIds = taskPlan
    .filter((document) => document.kind === 'tasks')
    .map((document) => document.data.id)
    .filter((id) => id.startsWith('demo_v1_task_'));
  const sessionSpecs = [
    ['focus', 1500, 1500, 'completed', '07:00', 0],
    ['focus', 1500, 1500, 'completed', '08:15', 1],
    ['shortBreak', 300, 300, 'completed', '08:45', null],
    ['focus', 1500, 1500, 'completed', '10:00', 2],
    ['longBreak', 900, 900, 'completed', '10:30', null],
    ['focus', 1500, 780, 'abandoned', '13:00', 3],
  ];

  return sessionSpecs.map(
    ([type, duration, actualDuration, status, startTime, taskIndex], index) => {
      const id = `demo_v1_focus_${String(index + 1).padStart(2, '0')}`;
      const startedAt = timestampAt(date, startTime);
      const completedAt =
        status === 'completed'
          ? plusMinutes(startedAt, duration / 60)
          : null;
      return {
        kind: 'focusSessions',
        path: `users/${TARGET_UID}/focusSessions/${id}`,
        data: {
          id,
          type,
          duration,
          actualDuration,
          startedAt,
          completedAt,
          status,
          relatedTaskId:
            taskIndex === null ? null : taskIds[taskIndex % taskIds.length],
          createdAt: startedAt,
          updatedAt:
            completedAt ?? plusMinutes(startedAt, actualDuration / 60),
        },
      };
    },
  );
}

function makeApplications() {
  const applications = [
    ['Demo AuroraStack', 'Junior React Native Developer', 'India', 'Bengaluru', 'Interested', null, 11, null, 0, 'INR'],
    ['Demo Riverstone AI', 'AI/ML Intern', 'India', 'Hyderabad', 'Preparing', null, 16, null, 0, 'INR'],
    ['Demo Northstar Apps', 'Mobile Engineer', 'Germany', 'Berlin', 'Applied', 3, 18, null, 65000, 'EUR'],
    ['Demo PixelHarbor', 'Frontend Developer', 'United Kingdom', 'London', 'Assessment', 5, 20, 15, 52000, 'GBP'],
    ['Demo Orchard Systems', 'Software Engineer Intern', 'Singapore', 'Singapore', 'Interview', 1, 17, 12, 72000, 'SGD'],
    ['Demo Lantern Works', 'React Native Engineer', 'United States', 'Austin', 'Offer', 2, 21, 14, 115000, 'USD'],
    ['Demo Cloudberry Labs', 'Associate Software Engineer', 'India', 'Pune', 'Rejected', 4, 13, null, 1400000, 'INR'],
    ['Demo Alpine Circuit', 'Mobile Application Developer', 'Germany', 'Munich', 'Applied', 8, 24, null, 70000, 'EUR'],
    ['Demo Thames Byte', 'Graduate Software Engineer', 'United Kingdom', 'Manchester', 'Interested', null, 27, null, 48000, 'GBP'],
    ['Demo Merlion Logic', 'Platform Engineering Intern', 'Singapore', 'Singapore', 'Preparing', null, 29, null, 68000, 'SGD'],
  ];
  return applications.map(
    ([company, jobTitle, country, city, status, applicationOffset, deadlineOffset, interviewOffset, salary, currency], index) => {
      const id = `demo_v1_application_${String(index + 1).padStart(2, '0')}`;
      const createdAt = timestampAt(dayAtOffset(index), '10:00');
      const applicationDate =
        applicationOffset === null ? null : dayAtOffset(applicationOffset);
      return {
        kind: 'applications',
        path: `users/${TARGET_UID}/applications/${id}`,
        data: {
          id,
          company,
          jobTitle,
          country,
          city,
          employmentType: index % 3 === 0 ? 'Internship' : 'Full-time',
          jobUrl: `https://example.com/${id}/job`,
          companyUrl: `https://example.com/${id}`,
          salary,
          currency,
          status,
          applicationDate,
          deadline: dayAtOffset(deadlineOffset),
          interviewDate:
            interviewOffset === null ? null : dayAtOffset(interviewOffset),
          notes: 'FICTIONAL DEMO RECORD — created only to test the MindOS Career tracker; no real application or communication occurred.',
          resumeReference: `https://example.com/${id}/resume.pdf`,
          createdAt,
          updatedAt: plusMinutes(createdAt, 30 + index),
        },
      };
    },
  );
}

function buildPlan() {
  const tasks = makeTasks();
  const habits = makeHabits();
  const events = makeEvents();
  const notes = makeNotes();
  const focusSessions = makeFocusSessions(tasks);
  const applications = makeApplications();
  return [
    ...tasks,
    ...habits,
    ...events,
    ...notes,
    ...focusSessions,
    ...applications,
  ];
}

function validatePlan(plan) {
  const paths = new Set();
  for (const document of plan) {
    assert(!paths.has(document.path), `Duplicate planned path: ${document.path}`);
    paths.add(document.path);
    assert(
      document.path.startsWith(`users/${TARGET_UID}/`),
      `Document is outside the target user: ${document.path}`,
    );
    assert(
      document.path.split('/').length % 2 === 0,
      `Invalid Firestore document path: ${document.path}`,
    );
    assert(
      document.data &&
        typeof document.data === 'object' &&
        !Array.isArray(document.data),
      `Unexpected schema shape at ${document.path}`,
    );
    const documentId = document.path.split('/').at(-1);
    assert(
      document.kind === 'habitCompletions'
        ? document.data.date === documentId
        : document.data.id === documentId,
      `Document ID does not match its schema at ${document.path}`,
    );
    assert(
      Object.values(document.data).every(
        (value) => value !== undefined,
      ),
      `Undefined Firestore field at ${document.path}`,
    );
  }

  const taskIds = new Set(
    plan
      .filter((document) => document.kind === 'tasks')
      .map((document) => document.data.id),
  );
  for (const session of plan.filter(
    (document) => document.kind === 'focusSessions',
  )) {
    const taskId = session.data.relatedTaskId;
    assert(
      taskId === null || taskIds.has(taskId),
      `Focus session references missing task ${taskId}`,
    );
  }
  assert(
    plan.length <= MAX_TRANSACTION_WRITES,
    `Plan has ${plan.length} writes; limit is ${MAX_TRANSACTION_WRITES}.`,
  );
}

function summarizePlan(plan) {
  const counts = {
    tasks: plan.filter((item) => item.kind === 'tasks').length,
    habits: plan.filter((item) => item.kind === 'habits').length,
    habitCompletions: plan.filter((item) => item.kind === 'habitCompletions').length,
    events: plan.filter((item) => item.kind === 'events').length,
    notes: plan.filter((item) => item.kind === 'notes').length,
    focusSessions: plan.filter((item) => item.kind === 'focusSessions').length,
    applications: plan.filter((item) => item.kind === 'applications').length,
    totalDocuments: plan.length,
  };
  return counts;
}

function parseArguments(argv) {
  const options = { mode: null, projectId: null, confirmUid: null };
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === '--dry-run' || argument === '--apply') {
      const mode = argument === '--apply' ? 'apply' : 'dry-run';
      if (options.mode && options.mode !== mode) {
        throw new Error('--dry-run and --apply cannot be used together.');
      }
      options.mode = mode;
      continue;
    }
    if (argument === '--project') {
      const value = argv[++index];
      if (!value || value.startsWith('--')) {
        throw new Error('--project requires a Firebase project ID.');
      }
      options.projectId = value;
      continue;
    }
    if (argument.startsWith('--project=')) {
      options.projectId = argument.slice('--project='.length);
      continue;
    }
    if (argument === '--confirm-uid') {
      const value = argv[++index];
      if (!value || value.startsWith('--')) {
        throw new Error('--confirm-uid requires a UID.');
      }
      options.confirmUid = value;
      continue;
    }
    if (argument.startsWith('--confirm-uid=')) {
      options.confirmUid = argument.slice('--confirm-uid='.length);
      continue;
    }
    throw new Error(`Unknown option: ${argument}`);
  }
  return options;
}

function canonicalize(value) {
  if (value instanceof Date) return { timestamp: value.toISOString() };
  if (value && typeof value.toDate === 'function') {
    return { timestamp: value.toDate().toISOString() };
  }
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, canonicalize(value[key])]),
    );
  }
  return value;
}

function sameDocument(actual, expected) {
  return (
    JSON.stringify(canonicalize(actual)) ===
    JSON.stringify(canonicalize(expected))
  );
}

async function applyPlan(plan, projectId) {
  const app =
    getApps().find((candidate) => candidate.name === APP_NAME) ??
    initializeApp(
      { credential: applicationDefault(), projectId },
      APP_NAME,
    );
  const auth = getAuth(app);
  const db = getFirestore(app);
  const user = await auth.getUser(TARGET_UID);
  assert.equal(user.uid, TARGET_UID, 'Firebase Auth returned an unexpected UID.');

  const references = plan.map((item) => ({
    ...item,
    reference: db.doc(item.path),
  }));
  const result = await db.runTransaction(async (transaction) => {
    const snapshots = await transaction.getAll(
      ...references.map((item) => item.reference),
    );
    const conflicts = [];
    const missing = [];
    let unchanged = 0;

    snapshots.forEach((snapshot, index) => {
      const item = references[index];
      if (!snapshot.exists) {
        missing.push(item);
      } else if (sameDocument(snapshot.data(), item.data)) {
        unchanged += 1;
      } else {
        conflicts.push(item.path);
      }
    });

    if (conflicts.length) {
      throw new Error(
        `Refusing to overwrite ${conflicts.length} existing document(s) whose contents differ:\n${conflicts
          .slice(0, 20)
          .join('\n')}${conflicts.length > 20 ? '\n…' : ''}`,
      );
    }

    for (const item of missing) {
      transaction.create(item.reference, item.data);
    }
    return { created: missing.length, unchanged };
  });

  return result;
}

async function main() {
  const options = parseArguments(process.argv.slice(2));
  const apply = options.mode === 'apply';
  const plan = buildPlan();
  validatePlan(plan);
  const summary = summarizePlan(plan);

  if (!apply) {
    console.log('DRY RUN — no Firebase connection, reads, or writes performed.');
    console.log(`Target UID: ${TARGET_UID}`);
    console.log(`Date range: ${START_DATE} through ${END_DATE}`);
    console.log('Demo timezone for timestamps: Asia/Kolkata (+05:30)');
    console.log('Planned document counts:');
    console.log(JSON.stringify(summary, null, 2));
    console.log(
      'Monthly goals: represented as 5 demo tasks because this app has no Goals model or screen.',
    );
    console.log(
      'Safety: deterministic demo_v1_ IDs; apply skips exact prior demo documents and aborts on differing ID collisions.',
    );
    console.log(
      'No user profile document is created, modified, or deleted. Re-run with --apply only after reviewing this plan.',
    );
    return;
  }

  if (!options.projectId?.trim()) {
    throw new Error('--apply requires an explicit --project <firebase-project-id>.');
  }
  if (options.confirmUid !== TARGET_UID) {
    throw new Error(
      `--apply also requires --confirm-uid ${TARGET_UID} to prevent targeting a different account.`,
    );
  }

  const result = await applyPlan(plan, options.projectId.trim());
  console.log('Demo data seed complete.');
  console.log(`Project: ${options.projectId}`);
  console.log(`Target UID: ${TARGET_UID}`);
  console.log(JSON.stringify({ ...summary, ...result }, null, 2));
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
