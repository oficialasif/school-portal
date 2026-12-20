export function calculateGrade(
  obtained: number,
  maxMarks: number
): { grade: string; gpa: number } {
  if (maxMarks <= 0) return { grade: "F", gpa: 0 };
  const pct = (obtained / maxMarks) * 100;
  if (pct >= 80) return { grade: "A+", gpa: 5.0 };
  if (pct >= 70) return { grade: "A", gpa: 4.0 };
  if (pct >= 60) return { grade: "A-", gpa: 3.5 };
  if (pct >= 50) return { grade: "B", gpa: 3.0 };
  if (pct >= 40) return { grade: "C", gpa: 2.0 };
  if (pct >= 33) return { grade: "D", gpa: 1.0 };
  return { grade: "F", gpa: 0.0 };
}
