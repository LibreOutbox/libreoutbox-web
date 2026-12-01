import type { Metadata } from "next";
import { Suspense } from "react";

import { SignupView } from "@/features/auth/components/signup-view";

export const metadata: Metadata = { title: "Create an account" };

export default function SignupPage() {
  return (
    <Suspense>
      <SignupView />
    </Suspense>
  );
}
