import { homePageHost } from "../lib/consent";
import { ClientLogo } from "./client-logo";

type AppNameCellProps = {
  name: string;
  clientId?: string | null;
  logoUri?: string | null;
  clientUri?: string | null;
};

/** An app's logo, name and home page host, for tables. */
export function AppNameCell({ name, clientId, logoUri, clientUri }: AppNameCellProps) {
  const host = homePageHost(clientUri);

  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <ClientLogo clientId={clientId} logoUri={logoUri} />
      <div className="min-w-0">
        <p className="truncate font-medium">{name}</p>
        {host ? <p className="truncate text-xs text-muted-foreground">{host}</p> : null}
      </div>
    </div>
  );
}
