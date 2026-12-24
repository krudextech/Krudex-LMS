"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui";
import { CourseThumb } from "@/components/course-thumb";
import { attachMedia } from "@/features/media/upload";
import { clearCover } from "../builder-actions";
import { FileUploader } from "./file-uploader";
import { useSave } from "./use-save";

type Props = { courseId: string; title: string; coverPath: string | null; coverSeed: number; categoryName: string | null };

export function CoverPanel({ courseId, title, coverPath, coverSeed, categoryName }: Props) {
  const router = useRouter();
  const { pending, run } = useSave();

  return (
    <div className="flex max-w-2xl flex-col gap-4">
      <div className="w-full max-w-sm">
        <CourseThumb lettered title={title} coverPath={coverPath} coverSeed={coverSeed} categoryName={categoryName} />
      </div>
      <p className="text-sm text-muted">{coverPath ? "Showing your uploaded cover." : "Showing the generated cover. Upload an image to replace it."}</p>
      <FileUploader
        kind="cover"
        courseId={courseId}
        buttonLabel={coverPath ? "Replace cover image" : "Upload cover image"}
        attach={({ path }) => attachMedia({ kind: "cover", courseId, path })}
        onDone={() => router.refresh()}
      />
      {coverPath && (
        <div>
          <Button
            variant="ghost"
            loading={pending}
            onClick={async () => {
              const res = await run(() => clearCover(courseId), { success: "Switched back to the generated cover." });
              if (res.ok) router.refresh();
            }}
          >
            Use generated cover
          </Button>
        </div>
      )}
    </div>
  );
}
