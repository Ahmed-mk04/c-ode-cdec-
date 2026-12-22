export const previewCase = {
  number: "01",
  time: "01:45:00",
  points: 150,
  title: "The Missing Log",
  image: "/images/hero/crime-scene.webp",
  statement: [
    "Someone deleted a single access log from the evidence room. Each record had a unique ID from 1 to n, and the remaining records were recovered out of order.",
    "Given n and the list of recovered IDs, return the missing ID.",
  ],
  examples: [
    { input: "5\n3 1 5 2", output: "4" },
    { input: "6\n6 2 4 3 5", output: "1" },
  ],
  constraints: ["2 ≤ n ≤ 100,000", "1 ≤ ID ≤ n", "The list contains n − 1 distinct IDs."],
  language: "Python 3",
  code: ["def solve(n, records):", "    # Write your solution here", "    pass"],
};
