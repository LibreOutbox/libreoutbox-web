/** Small red counter on a tab whose part has validation problems. */
export function ProblemCount({ count }: { count: number }) {
  return (
    <span
      className="ml-1 rounded-full bg-destructive px-1.5 text-[10px] text-white"
      aria-label={`${String(count)} problems`}
    >
      {count}
    </span>
  );
}
