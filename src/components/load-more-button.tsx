import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

type LoadMoreButtonProps = {
  hasMore: boolean;
  isLoading: boolean;
  onLoadMore: () => void;
  label?: string;
};

/** "Load more" for cursor lists that grow in place (timelines); renders nothing at the end. */
export function LoadMoreButton({
  hasMore,
  isLoading,
  onLoadMore,
  label = "Load more",
}: LoadMoreButtonProps) {
  if (!hasMore) {
    return null;
  }

  return (
    <div className="flex justify-center">
      <Button
        variant="outline"
        size="sm"
        className="min-h-10 sm:min-h-8"
        onClick={onLoadMore}
        disabled={isLoading}
      >
        {isLoading ? <Spinner data-icon="inline-start" /> : null}
        {label}
      </Button>
    </div>
  );
}
