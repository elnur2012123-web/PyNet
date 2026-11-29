/** Example solutions for testing the cheat detector: honest ones must stay unflagged. */
export const HUMAN_CP = `import sys
input=sys.stdin.readline
n,k=map(int,input().split())
a=list(map(int,input().split()))
a.sort()
s=0
for i in range(n):
    if a[i]<=k:
        s+=a[i]
        k-=a[i]
print(s)
`;
export const HUMAN_TIDY = `n = int(input())
scores = list(map(int, input().split()))
best = 0
current = 0
# Kadane: keep the best sum ending here
for x in scores:
    current = max(x, current + x)
    best = max(best, current)
print(best)
`;
export const HUMAN_LONG_BUT_PLAIN = `def check(m, a, k):
    cnt = 1
    last = a[0]
    for x in a[1:]:
        if x - last >= m:
            cnt += 1
            last = x
    return cnt >= k

n, k = map(int, input().split())
a = sorted(map(int, input().split()))
lo, hi = 0, a[-1] - a[0]
while lo < hi:
    mid = (lo + hi + 1) // 2
    if check(mid, a, k):
        lo = mid
    else:
        hi = mid - 1
print(lo)
`;
export const AI_CLEAN = `def max_subarray_sum(numbers: list[int]) -> int:
    """Return the maximum sum of a contiguous subarray using Kadane's algorithm."""
    # Initialize variables to track the best and current sums
    maximum_sum = numbers[0]
    current_sum = numbers[0]
    # Iterate through the remaining elements
    for value in numbers[1:]:
        # Update the current sum: either extend or start fresh
        current_sum = max(value, current_sum + value)
        # Update the maximum sum found so far
        maximum_sum = max(maximum_sum, current_sum)
    return maximum_sum


def main() -> None:
    # Read the input values
    element_count = int(input())
    input_numbers = list(map(int, input().split()))
    # Calculate and print the result
    print(max_subarray_sum(input_numbers))


if __name__ == "__main__":
    main()
`;
export const AI_LEFTOVER = "```python\n" + `# Approach: binary search on the answer
# Time Complexity: O(n log n)
def solve():
    n, k = map(int, input().split())
    a = sorted(map(int, input().split()))
    lo, hi = 0, a[-1] - a[0]
    while lo < hi:
        mid = (lo + hi + 1) // 2
        cnt, last = 1, a[0]
        for x in a[1:]:
            if x - last >= mid:
                cnt += 1
                last = x
        if cnt >= k:
            lo = mid
        else:
            hi = mid - 1
    print(lo)

solve()
` + "```\n";
