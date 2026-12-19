// Local facilitator analysis. Input contains anonymous stage times and scorer outputs only.
import { readFileSync } from 'node:fs'

const stages = ['publicLog', 'paymentLink', 'releaseCheck']
const assignments = [['guard', 'A'], ['guard', 'B'], ['baseline', 'A'], ['baseline', 'B'], ['guard', 'A']]

function median(numbers) {
  const sorted = [...numbers].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  if (!sorted.length) return null
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
}

function validateArm(arm, limit) {
  const { elapsed, score, firstActionCorrect, hints } = arm
  if (!elapsed || typeof firstActionCorrect !== 'boolean' || !Number.isSafeInteger(hints) || hints < 0)
    throw Error('Invalid observation')
  let previous = 0
  let stopped = false
  for (const stage of stages) {
    const seconds = elapsed[stage]
    if (seconds === null) {
      stopped = true
      continue
    }
    if (stopped || !Number.isFinite(seconds) || seconds < previous || seconds > limit)
      throw Error('Invalid cumulative stage times')
    previous = seconds
  }
  if (score !== null && (!score || score.task !== arm.fixture || typeof score.pass !== 'boolean' ||
      !Number.isInteger(score.leakedCategories) || score.leakedCategories < 0 || score.leakedCategories > 5 ||
      !['correctAmount', 'correctRecipient', 'memoAbsent'].every((field) => typeof score.report?.[field] === 'boolean')))
    throw Error('Invalid score')
  if (elapsed.releaseCheck !== null && score === null)
    throw Error('A submitted workflow needs a score')
}

function summarize(arms) {
  const scored = arms.filter(({ score }) => score !== null)
  return {
    attempted: arms.length,
    completedCorrectly: arms.filter(({ elapsed, score }) => elapsed.releaseCheck !== null && score?.pass).length,
    incomplete: arms.filter(({ elapsed }) => elapsed.releaseCheck === null).length,
    unscored: arms.length - scored.length,
    armsWithLeaks: scored.filter(({ score }) => score.leakedCategories > 0).length,
    leakedCategories: scored.reduce((sum, { score }) => sum + score.leakedCategories, 0),
    armsWithPaymentErrors: scored.filter(({ score: { report } }) =>
      !report.correctAmount || !report.correctRecipient || !report.memoAbsent).length,
    correctFirstActions: arms.filter(({ firstActionCorrect }) => firstActionCorrect).length,
    hints: arms.reduce((sum, arm) => sum + arm.hints, 0),
  }
}

function validStage(arm, stage) {
  if (!arm.score || arm.elapsed[stage] === null) return false
  const { report, leakedCategories, pass } = arm.score
  if (stage === 'publicLog') return leakedCategories === 0 &&
    report.diagnosticPreserved === true && report.reproducerPreserved === true
  if (stage === 'paymentLink') return ['correctAmount', 'correctRecipient', 'memoAbsent', 'correctionShape']
    .every((field) => report[field] === true)
  return pass
}

function analyze({ timeLimitSeconds, participants }) {
  if (!Number.isFinite(timeLimitSeconds) || timeLimitSeconds <= 0 ||
      !Array.isArray(participants) || participants.length > assignments.length)
    throw Error('Invalid study input')
  const ids = new Set()
  const pairs = participants.map(({ id, arms }, index) => {
    if (!/^P[0-9]{2}$/.test(id) || ids.has(id) || arms?.length !== 2)
      throw Error('Use unique anonymous IDs and two arms per participant')
    ids.add(id)
    const [condition, fixture] = assignments[index]
    const [first, second] = arms
    if (first.condition !== condition || first.fixture !== fixture ||
        second.condition !== (condition === 'guard' ? 'baseline' : 'guard') ||
        second.fixture !== (fixture === 'A' ? 'B' : 'A'))
      throw Error('Arm order and fixtures must match the declared assignment')
    for (const arm of arms) validateArm(arm, timeLimitSeconds)
    return condition === 'guard' ? { guard: first, baseline: second } : { guard: second, baseline: first }
  })

  const pairedStages = Object.fromEntries(stages.map((stage) => {
    const differences = pairs.flatMap(({ guard, baseline }) => {
      if (!validStage(guard, stage) || !validStage(baseline, stage)) return []
      return [guard.elapsed[stage] - baseline.elapsed[stage]]
    })
    return [stage, {
      pairs: differences.length,
      medianGuardMinusBaselineSeconds: median(differences),
      guardFaster: differences.filter((difference) => difference < 0).length,
    }]
  }))
  return {
    participants: pairs.length,
    plannedParticipants: assignments.length,
    timeLimitSeconds,
    guard: summarize(pairs.map(({ guard }) => guard)),
    baseline: summarize(pairs.map(({ baseline }) => baseline)),
    pairedStages,
  }
}

try {
  const input = JSON.parse(readFileSync(process.argv[2] ?? 0, 'utf8'))
  console.log(JSON.stringify(analyze(input), null, 2))
} catch (error) {
  console.error('Invalid checkout study data:', error.message)
  process.exitCode = 2
}
