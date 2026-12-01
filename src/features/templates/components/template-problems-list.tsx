import { AlertTriangle } from "lucide-react";
import Link from "next/link";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

import { describeLocation, type TemplateProblem } from "../lib/template-problems";

type TemplateProblemsListProps = {
  title: string;
  problems: readonly TemplateProblem[];
  /** Links problems inside partials to the partial editor. */
  partialIds?: ReadonlyMap<string, string>;
};

/** Server validation or render problems with their location; partial problems link to the partial. */
export function TemplateProblemsList({ title, problems, partialIds }: TemplateProblemsListProps) {
  if (problems.length === 0) {
    return null;
  }

  return (
    <Alert variant="destructive">
      <AlertTriangle aria-hidden />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>
        <ul className="mt-1 space-y-1.5" aria-label={title}>
          {problems.map((problem, index) => {
            const partialId = problem.partial ? partialIds?.get(problem.partial) : undefined;

            return (
              <li key={`${problem.field}-${problem.code}-${String(index)}`}>
                <span className="font-medium">{describeLocation(problem)}:</span> {problem.message}{" "}
                <code className="text-[11px] opacity-80">{problem.code}</code>
                {partialId ? (
                  <>
                    {" "}
                    <Link href={`/templates/partials/${partialId}`} className="underline">
                      Open partial
                    </Link>
                  </>
                ) : null}
              </li>
            );
          })}
        </ul>
      </AlertDescription>
    </Alert>
  );
}
