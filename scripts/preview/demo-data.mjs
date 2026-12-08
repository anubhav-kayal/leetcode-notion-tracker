// Deterministic demo data for local previews and store screenshots.
const DAY = 86_400_000
const PROBLEMS = [
  ['two-sum', 'Two Sum', 'Easy', ['Array', 'Hash Table']],
  ['valid-parentheses', 'Valid Parentheses', 'Easy', ['String', 'Stack']],
  ['merge-intervals', 'Merge Intervals', 'Medium', ['Array', 'Sorting']],
  ['lru-cache', 'LRU Cache', 'Medium', ['Hash Table', 'Linked List', 'Design']],
  ['number-of-islands', 'Number of Islands', 'Medium', ['Graph', 'BFS', 'DFS']],
  ['coin-change', 'Coin Change', 'Medium', ['Dynamic Programming']],
  ['longest-substring-without-repeating-characters', 'Longest Substring Without Repeating Characters', 'Medium', ['String', 'Sliding Window']],
  ['course-schedule', 'Course Schedule', 'Medium', ['Graph', 'Topological Sort']],
  ['trapping-rain-water', 'Trapping Rain Water', 'Hard', ['Array', 'Two Pointers', 'Stack']],
  ['median-of-two-sorted-arrays', 'Median of Two Sorted Arrays', 'Hard', ['Array', 'Binary Search']],
  ['binary-tree-level-order-traversal', 'Binary Tree Level Order Traversal', 'Medium', ['Tree', 'BFS']],
  ['kth-largest-element-in-an-array', 'Kth Largest Element in an Array', 'Medium', ['Heap', 'Sorting']],
  ['climbing-stairs', 'Climbing Stairs', 'Easy', ['Dynamic Programming']],
  ['word-search', 'Word Search', 'Medium', ['Backtracking', 'Matrix']],
  ['reverse-linked-list', 'Reverse Linked List', 'Easy', ['Linked List']],
  ['edit-distance', 'Edit Distance', 'Medium', ['Dynamic Programming', 'String']],
]

function rng(seed) {
  return () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296)
}

export function buildDemoData(now = Date.now()) {
  const rand = rng(42)
  const submissions = []
  const problems = {}
  let id = 1000

  for (let dayOffset = 120; dayOffset >= 0; dayOffset--) {
    const active = dayOffset < 9 || rand() < 0.55
    if (!active) continue
    const count = 1 + Math.floor(rand() * 3)
    for (let i = 0; i < count; i++) {
      const [slug, title, difficulty, topics] = PROBLEMS[Math.floor(rand() * PROBLEMS.length)]
      const ts = now - dayOffset * DAY - Math.floor(rand() * 8) * 3_600_000
      const solvedAlready = problems[slug]?.status === 'Solved'
      // A few hard problems stay unsolved so every screen has realistic gaps.
      const stuck = ['median-of-two-sorted-arrays', 'course-schedule', 'edit-distance'].includes(slug)
      const result = !stuck && (solvedAlready || rand() < 0.6) ? 'Accepted' : ['Wrong Answer', 'Time Limit Exceeded', 'Runtime Error'][Math.floor(rand() * 3)]
      submissions.push({
        id: `lc-${id++}`, problemSlug: slug, problemTitle: title, difficulty, result,
        language: rand() < 0.7 ? 'cpp' : 'python3', code: '', runtime: `${Math.floor(rand() * 90)} ms`,
        memory: `${(10 + rand() * 30).toFixed(1)} MB`, timestamp: ts,
        leetcodeUrl: `https://leetcode.com/problems/${slug}/`, synced: false, topics,
      })
      const p = problems[slug] ?? { slug, title, difficulty, leetcodeUrl: `https://leetcode.com/problems/${slug}/`, status: 'Attempted', attemptCount: 0, lastAttempted: ts, topics }
      p.attemptCount++
      p.lastAttempted = Math.max(p.lastAttempted, ts)
      if (result === 'Accepted' && p.status !== 'Solved') {
        p.status = 'Solved'
        p.firstSolved = ts
        p.sm2 = { interval: 6, repetition: 2, easinessFactor: 2.5, nextReviewDate: ts + (rand() < 0.5 ? 2 : 30) * DAY }
      }
      problems[slug] = p
    }
  }
  problems['lru-cache'].companies = ['Amazon', 'Microsoft']
  problems['number-of-islands'].companies = ['Google', 'Amazon']
  problems['lru-cache'].notes = 'HashMap + doubly linked list. Move to head on get().'
  submissions.sort((a, b) => a.timestamp - b.timestamp)

  return {
    schemaVersion: 2,
    submissions,
    problems,
    streak: 9,
    lastSubmissionDate: '',
    totalSolved: Object.values(problems).filter(p => p.status === 'Solved').length,
    insight: null,
    pendingQueue: [],
    companyList: ['Google', 'Amazon', 'Microsoft', 'Flipkart', 'Atlassian', 'Uber'],
    interviews: [
      { id: 'i1', company: 'Amazon', date: now + 12 * DAY, status: 'Upcoming' },
      { id: 'i2', company: 'Flipkart', date: now + 26 * DAY, status: 'Upcoming' },
    ],
    syncError: null,
    lastSyncedAt: null,
  }
}
