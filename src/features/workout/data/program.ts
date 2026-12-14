import type { Program, ProgramDay } from '../domain/types'

const UPPER_A: ProgramDay = {
  id: 'day-upper-a',
  slug: 'upper-a',
  weekday: 0,
  title: 'Upper A',
  subtitle: 'Horizontal force',
  kind: 'strength',
  focus: 'Chest / upper back · Press / pull',
  estimatedMinutes: 62,
  pairs: [
    {
      id: 'upper-a-a',
      label: 'A',
      restSec: 100,
      transitionSec: 20,
      exercises: [
        { id: 'upper-a-a1', exerciseId: 'barbell-bench-press', sets: 4, targetReps: 6, unit: 'reps' },
        { id: 'upper-a-a2', exerciseId: 'chest-supported-row', sets: 4, targetReps: 10, unit: 'reps' },
      ],
    },
    {
      id: 'upper-a-b',
      label: 'B',
      restSec: 90,
      transitionSec: 20,
      exercises: [
        { id: 'upper-a-b1', exerciseId: 'standing-overhead-press', sets: 3, targetReps: 8, unit: 'reps' },
        { id: 'upper-a-b2', exerciseId: 'lat-pulldown', sets: 3, targetReps: 10, unit: 'reps' },
      ],
    },
    {
      id: 'upper-a-c',
      label: 'C',
      restSec: 60,
      transitionSec: 15,
      exercises: [
        { id: 'upper-a-c1', exerciseId: 'dumbbell-lateral-raise', sets: 3, targetReps: 15, unit: 'reps' },
        { id: 'upper-a-c2', exerciseId: 'face-pull', sets: 3, targetReps: 15, unit: 'reps' },
      ],
    },
    {
      id: 'upper-a-d',
      label: 'D',
      restSec: 60,
      transitionSec: 15,
      exercises: [
        { id: 'upper-a-d1', exerciseId: 'cable-triceps-pushdown', sets: 3, targetReps: 12, unit: 'reps' },
        { id: 'upper-a-d2', exerciseId: 'incline-dumbbell-curl', sets: 3, targetReps: 12, unit: 'reps' },
      ],
    },
  ],
  recovery: [],
}

const LOWER_A: ProgramDay = {
  id: 'day-lower-a',
  slug: 'lower-a',
  weekday: 1,
  title: 'Lower A',
  subtitle: 'Squat pattern',
  kind: 'strength',
  focus: 'Quads / hamstrings · Knee dominant',
  estimatedMinutes: 68,
  pairs: [
    {
      id: 'lower-a-a',
      label: 'A',
      restSec: 120,
      transitionSec: 25,
      exercises: [
        {
          id: 'lower-a-a1',
          exerciseId: 'barbell-back-squat',
          sets: 4,
          targetReps: 6,
          unit: 'reps',
          note: 'RPE 7–8 · own the last rep',
        },
        { id: 'lower-a-a2', exerciseId: 'romanian-deadlift', sets: 4, targetReps: 8, unit: 'reps' },
      ],
    },
    {
      id: 'lower-a-b',
      label: 'B',
      restSec: 90,
      transitionSec: 20,
      exercises: [
        { id: 'lower-a-b1', exerciseId: 'bulgarian-split-squat', sets: 3, targetReps: 8, unit: 'reps' },
        { id: 'lower-a-b2', exerciseId: 'lying-leg-curl', sets: 3, targetReps: 10, unit: 'reps' },
      ],
    },
    {
      id: 'lower-a-c',
      label: 'C',
      restSec: 60,
      transitionSec: 15,
      exercises: [
        { id: 'lower-a-c1', exerciseId: 'standing-calf-raise', sets: 3, targetReps: 15, unit: 'reps' },
        { id: 'lower-a-c2', exerciseId: 'hanging-knee-raise', sets: 3, targetReps: 12, unit: 'reps' },
      ],
    },
    {
      id: 'lower-a-d',
      label: 'D',
      restSec: 60,
      transitionSec: 15,
      exercises: [
        { id: 'lower-a-d1', exerciseId: 'leg-extension', sets: 3, targetReps: 12, unit: 'reps' },
        { id: 'lower-a-d2', exerciseId: 'cable-pull-through', sets: 3, targetReps: 15, unit: 'reps' },
      ],
    },
  ],
  recovery: [],
}

const REST_DAY: ProgramDay = {
  id: 'day-rest',
  slug: 'rest',
  weekday: 2,
  title: 'Active Rest',
  subtitle: 'Move easy, recover hard',
  kind: 'recovery',
  focus: 'Low intensity · circulation · sleep',
  estimatedMinutes: 35,
  pairs: [],
  recovery: [
    {
      id: 'rest-walk',
      title: 'Zone-2 walk',
      detail: '30–40 minutes at a pace you can hold a conversation. Nose breathing if possible.',
      minutes: 35,
      icon: 'walk',
    },
    {
      id: 'rest-mobility',
      title: 'Hip & shoulder flow',
      detail: 'Six to eight minutes of easy 90/90s, open books, and ankle rocks. No forcing range.',
      minutes: 8,
      icon: 'mobility',
    },
    {
      id: 'rest-water',
      title: 'Hydration target',
      detail: 'Two liters across the day, plus electrolytes if you trained hard yesterday.',
      icon: 'water',
    },
    {
      id: 'rest-breath',
      title: 'Downshift breath',
      detail: 'Five minutes of 4-second inhale, 6-second exhale. Sit or lie down, jaw loose.',
      minutes: 5,
      icon: 'breath',
    },
    {
      id: 'rest-sun',
      title: 'Morning light',
      detail: 'Ten minutes of daylight before screens. It anchors your sleep rhythm tonight.',
      minutes: 10,
      icon: 'sun',
    },
  ],
}

const UPPER_B: ProgramDay = {
  id: 'day-upper-b',
  slug: 'upper-b',
  weekday: 3,
  title: 'Upper B',
  subtitle: 'Vertical force',
  kind: 'strength',
  focus: 'Lats / chest · Pull / press',
  estimatedMinutes: 58,
  pairs: [
    {
      id: 'upper-b-a',
      label: 'A',
      restSec: 100,
      transitionSec: 20,
      exercises: [
        { id: 'upper-b-a1', exerciseId: 'weighted-pull-up', sets: 4, targetReps: 6, unit: 'reps' },
        { id: 'upper-b-a2', exerciseId: 'incline-dumbbell-press', sets: 4, targetReps: 10, unit: 'reps' },
      ],
    },
    {
      id: 'upper-b-b',
      label: 'B',
      restSec: 90,
      transitionSec: 20,
      exercises: [
        { id: 'upper-b-b1', exerciseId: 'seated-cable-row', sets: 3, targetReps: 10, unit: 'reps' },
        { id: 'upper-b-b2', exerciseId: 'dumbbell-shoulder-press', sets: 3, targetReps: 10, unit: 'reps' },
      ],
    },
    {
      id: 'upper-b-c',
      label: 'C',
      restSec: 60,
      transitionSec: 15,
      exercises: [
        { id: 'upper-b-c1', exerciseId: 'reverse-pec-deck', sets: 3, targetReps: 15, unit: 'reps' },
        { id: 'upper-b-c2', exerciseId: 'cable-fly', sets: 3, targetReps: 15, unit: 'reps' },
      ],
    },
    {
      id: 'upper-b-d',
      label: 'D',
      restSec: 60,
      transitionSec: 15,
      exercises: [
        { id: 'upper-b-d1', exerciseId: 'hammer-curl', sets: 3, targetReps: 12, unit: 'reps' },
        { id: 'upper-b-d2', exerciseId: 'skull-crusher', sets: 3, targetReps: 12, unit: 'reps' },
      ],
    },
  ],
  recovery: [],
}

const LOWER_B: ProgramDay = {
  id: 'day-lower-b',
  slug: 'lower-b',
  weekday: 4,
  title: 'Lower B',
  subtitle: 'Hinge pattern',
  kind: 'strength',
  focus: 'Glutes / hamstrings · Hip dominant',
  estimatedMinutes: 65,
  pairs: [
    {
      id: 'lower-b-a',
      label: 'A',
      restSec: 150,
      transitionSec: 30,
      exercises: [
        {
          id: 'lower-b-a1',
          exerciseId: 'barbell-deadlift',
          sets: 4,
          targetReps: 4,
          unit: 'reps',
          note: 'Heavy but crisp · stop 1 rep shy of grind',
        },
        { id: 'lower-b-a2', exerciseId: 'front-squat', sets: 4, targetReps: 6, unit: 'reps' },
      ],
    },
    {
      id: 'lower-b-b',
      label: 'B',
      restSec: 90,
      transitionSec: 20,
      exercises: [
        { id: 'lower-b-b1', exerciseId: 'barbell-hip-thrust', sets: 3, targetReps: 10, unit: 'reps' },
        { id: 'lower-b-b2', exerciseId: 'nordic-hamstring-curl', sets: 3, targetReps: 6, unit: 'reps' },
      ],
    },
    {
      id: 'lower-b-c',
      label: 'C',
      restSec: 60,
      transitionSec: 15,
      exercises: [
        { id: 'lower-b-c1', exerciseId: 'seated-calf-raise', sets: 3, targetReps: 15, unit: 'reps' },
        { id: 'lower-b-c2', exerciseId: 'pallof-press', sets: 3, targetReps: 10, unit: 'reps' },
      ],
    },
    {
      id: 'lower-b-d',
      label: 'D',
      restSec: 60,
      transitionSec: 15,
      exercises: [
        { id: 'lower-b-d1', exerciseId: 'leg-extension', sets: 3, targetReps: 12, unit: 'reps' },
        { id: 'lower-b-d2', exerciseId: 'seated-leg-curl', sets: 3, targetReps: 12, unit: 'reps' },
      ],
    },
  ],
  recovery: [],
}

const FULL_REST: ProgramDay = {
  id: 'day-full-rest',
  slug: 'full-rest',
  weekday: 5,
  title: 'Full Rest',
  subtitle: 'Adaptation happens now',
  kind: 'rest',
  focus: 'No training · sleep · nutrition',
  estimatedMinutes: 0,
  pairs: [],
  recovery: [
    {
      id: 'full-sleep',
      title: 'Sleep runway',
      detail: 'Aim for eight hours. Dim the lights an hour before bed and keep the room cool.',
      icon: 'moon',
    },
    {
      id: 'full-walk',
      title: 'Easy stroll',
      detail: 'Fifteen to twenty minutes of unloaded walking if you feel like moving. Optional.',
      minutes: 20,
      icon: 'walk',
    },
    {
      id: 'full-protein',
      title: 'Protein & produce',
      detail: 'Anchor each meal with a palm of protein and a fist of vegetables. Recovery is built from food.',
      icon: 'water',
    },
    {
      id: 'full-screen',
      title: 'Screens down',
      detail: 'Thirty screen-free minutes before bed. Read, stretch, or just sit with the quiet.',
      minutes: 30,
      icon: 'moon',
    },
    {
      id: 'full-notes',
      title: 'Weekly check-in',
      detail: 'Note one thing that felt strong and one thing to adjust next week. Keep it to two lines.',
      minutes: 5,
      icon: 'breath',
    },
  ],
}

const MOBILITY_DAY: ProgramDay = {
  id: 'day-mobility',
  slug: 'mobility',
  weekday: 6,
  title: 'Mobility',
  subtitle: 'Own your range',
  kind: 'mobility',
  focus: 'Hips / spine / shoulders · 40 minutes',
  estimatedMinutes: 40,
  pairs: [],
  recovery: [
    {
      id: 'mob-breath',
      title: 'Breath reset',
      detail: 'Ninety seconds of nasal breathing before you move. Let the ribs widen on the inhale.',
      seconds: 90,
      icon: 'breath',
    },
    {
      id: 'mob-cat-cow',
      title: 'Cat–Cow',
      detail: 'Eight slow reps, moving one vertebra at a time.',
      seconds: 120,
      icon: 'mobility',
    },
    {
      id: 'mob-9090',
      title: '90/90 Hip Switch',
      detail: 'Ten controlled switches per side. Stay tall, hands off the floor if possible.',
      seconds: 180,
      icon: 'stretch',
    },
    {
      id: 'mob-open-book',
      title: 'Thoracic Open Book',
      detail: 'Eight breaths per side. Exhale into the rotation and follow your hand.',
      seconds: 180,
      icon: 'stretch',
    },
    {
      id: 'mob-ankle',
      title: 'Ankle Dorsiflexion Rock',
      detail: 'Twelve rocks per ankle, heel glued down, knee over the second toe.',
      seconds: 120,
      icon: 'mobility',
    },
    {
      id: 'mob-wgs',
      title: "World's Greatest Stretch",
      detail: 'Five deep reps per side. Sink, rotate, and reach long.',
      seconds: 240,
      icon: 'stretch',
    },
    {
      id: 'mob-couch',
      title: 'Couch Stretch',
      detail: 'Sixty seconds per side. Tuck the pelvis, squeeze the glute, breathe.',
      seconds: 120,
      icon: 'stretch',
    },
    {
      id: 'mob-pec',
      title: 'Doorway Pec Stretch',
      detail: 'Forty-five seconds per side at a gentle stretch. No shoulder pinching.',
      seconds: 90,
      icon: 'stretch',
    },
    {
      id: 'mob-hamstring',
      title: 'Hamstring Floss',
      detail: 'Ten slow flosses per leg. Keep the other heel heavy on the floor.',
      seconds: 120,
      icon: 'mobility',
    },
    {
      id: 'mob-wall-slide',
      title: 'Wall Slide',
      detail: 'Ten reps with the ribs down. Reach tall at the top without arching.',
      seconds: 120,
      icon: 'mobility',
    },
  ],
}

export const PROGRAM: Program = {
  id: 'forma-aps-5',
  name: 'Antagonist Paired Sets',
  tagline: 'Five days. Seven rhythms.',
  description:
    'A five-day upper/lower split built on antagonist paired sets. Each pair alternates opposing muscle groups, so one side recovers while the other works. Wednesday is active rest, Saturday is full rest, and Sunday restores range.',
  days: [UPPER_A, LOWER_A, REST_DAY, UPPER_B, LOWER_B, FULL_REST, MOBILITY_DAY],
}

export const PROGRAM_MAP = new Map(PROGRAM.days.map((day) => [day.id, day]))
export const PROGRAM_SLUG_MAP = new Map(PROGRAM.days.map((day) => [day.slug, day]))

export function getProgramDay(dayId: string): ProgramDay | undefined {
  return PROGRAM_MAP.get(dayId)
}

export function getDayByWeekday(weekday: number): ProgramDay {
  return PROGRAM.days.find((day) => day.weekday === weekday) ?? PROGRAM.days[0]!
}

export function getTodayDay(date: Date = new Date()): ProgramDay {
  const index = (date.getDay() + 6) % 7
  return getDayByWeekday(index)
}

export function totalWorkingSets(day: ProgramDay): number {
  return day.pairs.reduce(
    (sum, pair) => sum + pair.exercises.reduce((pairSum, exercise) => pairSum + exercise.sets, 0),
    0,
  )
}

export function totalExercises(day: ProgramDay): number {
  return day.pairs.reduce((sum, pair) => sum + pair.exercises.length, 0)
}
