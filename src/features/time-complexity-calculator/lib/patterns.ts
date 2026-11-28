/** Presets of the calculator, with the result the analyzer must give for each. */
export const COMMON_PATTERNS = [
    {
        label: 'Single loop (O(n))',
        time: 'O(n)',
        space: 'O(1)',
        code: `for (let i = 0; i < n; i++) {\n  // do work\n}`,
    },
    {
        label: 'Nested loops (O(n²))',
        time: 'O(n²)',
        space: 'O(1)',
        code: `for (let i = 0; i < n; i++) {\n  for (let j = 0; j < n; j++) {\n    // do work\n  }\n}`,
    },
    {
        label: 'Binary search (O(log n))',
        time: 'O(log n)',
        space: 'O(1)',
        code: `function binarySearch(arr, target) {\n  let lo = 0, hi = arr.length - 1;\n  while (lo <= hi) {\n    const mid = Math.floor((lo + hi) / 2);\n    if (arr[mid] === target) return mid;\n    else if (arr[mid] < target) lo = mid + 1;\n    else hi = mid - 1;\n  }\n  return -1;\n}`,
    },
    {
        label: 'Merge sort (O(n log n))',
        time: 'O(n log n)',
        space: 'O(n)',
        code: `function mergeSort(arr) {\n  if (arr.length <= 1) return arr;\n  const mid = Math.floor(arr.length / 2);\n  const left = mergeSort(arr.slice(0, mid));\n  const right = mergeSort(arr.slice(mid));\n  return merge(left, right);\n}`,
    },
    {
        label: 'Recursive Fibonacci (O(2ⁿ))',
        time: 'O(2ⁿ)',
        space: 'O(n)',
        code: `function fib(n) {\n  if (n <= 1) return n;\n  return fib(n - 1) + fib(n - 2);\n}`,
    },
    {
        label: 'Permutations (O(n!))',
        time: 'O(n!)',
        space: 'O(n²)',
        code: `function permute(arr, current = []) {\n  if (arr.length === 0) { results.push(current); return; }\n  for (let i = 0; i < arr.length; i++) {\n    permute(\n      [...arr.slice(0, i), ...arr.slice(i + 1)],\n      [...current, arr[i]]\n    );\n  }\n}`,
    },
];
