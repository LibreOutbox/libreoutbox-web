import { StandaloneScreen } from "./standalone-screen";

/** Shown instead of the app when required runtime configuration is missing (server component). */
export function ConfigurationError({ message }: { message: string }) {
  return (
    <StandaloneScreen>
      <div className="w-full max-w-lg space-y-3 rounded-lg border bg-card p-6">
        <h1 className="text-lg font-semibold">LibreOutbox is not configured</h1>
        <p className="text-sm text-muted-foreground">{message}</p>
        <pre className="overflow-x-auto rounded-md bg-muted p-3 text-xs">
          LIBREOUTBOX_API_URL=https://api.example.com
        </pre>
      </div>
    </StandaloneScreen>
  );
}
