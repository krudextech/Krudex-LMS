import Link from "next/link";
import { NotFoundArt } from "@/components/art";
import { Button, EmptyState } from "@/components/ui";

export default function StudioNotFound() {
  return (
    <div className="max-w-3xl">
      <h1 className="sr-only">Not found</h1>
      <EmptyState
        titleAs="h2"
        illustration={<NotFoundArt />}
        title="We couldn't find that course or lesson"
        description="It may have been deleted, or it belongs to another instructor. Your own courses are listed in the Studio."
        action={
          <Button asChild>
            <Link href="/studio">Back to My courses</Link>
          </Button>
        }
      />
    </div>
  );
}
