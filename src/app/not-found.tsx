import Link from "next/link";

import { StandaloneScreen } from "@/components/standalone-screen";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <StandaloneScreen>
      <div className="flex flex-col items-center gap-4 text-center">
        <p className="font-mono text-sm text-muted-foreground">404</p>
        <h1 className="text-xl font-semibold">Page not found</h1>
        <Button asChild variant="outline">
          <Link href="/">Back to the dashboard</Link>
        </Button>
      </div>
    </StandaloneScreen>
  );
}
