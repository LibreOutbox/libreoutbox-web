import type { ReactNode } from "react";

import { StandaloneScreen } from "@/components/standalone-screen";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type AuthCardProps = {
  title: string;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
};

/** Centered card layout shared by the public auth pages, below the LibreOutbox wordmark. */
export function AuthCard({ title, description, children, footer }: AuthCardProps) {
  return (
    <StandaloneScreen>
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-lg">{title}</CardTitle>
          {description ? <CardDescription>{description}</CardDescription> : null}
        </CardHeader>
        <CardContent>{children}</CardContent>
        {footer ? (
          <CardFooter className="justify-center text-sm text-muted-foreground">{footer}</CardFooter>
        ) : null}
      </Card>
    </StandaloneScreen>
  );
}
