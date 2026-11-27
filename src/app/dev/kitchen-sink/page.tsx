import type { ReactNode } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Bell, BookOpen, Settings, Trash2 } from "lucide-react";
import {
  Avatar,
  Badge,
  Button,
  Card,
  Checkbox,
  Dialog,
  DialogClose,
  DialogContent,
  DialogTrigger,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  EmptyState,
  ErrorState,
  Field,
  IconButton,
  Input,
  NoAccess,
  Pagination,
  ProgressBar,
  ProgressRing,
  RadioGroup,
  RadioGroupItem,
  Select,
  Sheet,
  SheetContent,
  SheetTrigger,
  Skeleton,
  Switch,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
  ThemeSwitcher,
  Tooltip,
} from "@/components/ui";
import { ErrorStateWithRetry, ToastDemo } from "./demos";

const LONG_TITLE =
  "Building Reliable Product Analytics from Scratch: SQL Window Functions, Cohort Retention, Funnel Metrics and Experiment Readouts for Busy Teams";

const pageHref = (page: number) => `/dev/kitchen-sink?page=${page}`;

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-6 border-t border-border pt-8">
      <h2 id={id} className="text-2xl">
        {title}
      </h2>
      {children}
    </section>
  );
}

function Sample({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <h3 className="text-sm text-muted">{label}</h3>
      {children}
    </div>
  );
}

export default function KitchenSinkPage() {
  if (process.env.NODE_ENV === "production") notFound();

  return (
    <main id="main" className="mx-auto flex w-full max-w-6xl flex-col gap-12 px-4 py-12">
      <header className="flex flex-col gap-4">
        <h1 className="text-4xl">Krudex UI kitchen sink</h1>
        <p className="max-w-prose text-muted">
          Every primitive in every state. Switch the theme to check both palettes, then resize below 640px to check phone
          layouts.
        </p>
        <ThemeSwitcher />
      </header>

      <Section id="buttons" title="Buttons">
        <div className="grid gap-6 sm:grid-cols-2">
          {(["primary", "secondary", "ghost", "danger"] as const).map((variant) => (
            <Sample key={variant} label={variant}>
              <div className="flex flex-wrap items-center gap-3">
                <Button variant={variant}>Mark lesson complete</Button>
                <Button variant={variant} size="sm">
                  Small
                </Button>
                <Button variant={variant} disabled>
                  Disabled
                </Button>
                <Button variant={variant} loading>
                  Submitting
                </Button>
              </div>
            </Sample>
          ))}
        </div>
        <Sample label="As a link (asChild) and with a long label">
          <div className="flex flex-wrap items-center gap-3">
            <Button asChild>
              <Link href="/courses">Browse all courses</Link>
            </Button>
            <Button variant="secondary" className="max-w-full">
              <span className="truncate">Submit assignment: Cohort retention analysis for the onboarding funnel</span>
            </Button>
          </div>
        </Sample>
        <Sample label="Icon buttons (label shown as tooltip, 32px and 40px)">
          <div className="flex flex-wrap items-center gap-3">
            <IconButton label="Notifications" size="sm">
              <Bell strokeWidth={1.5} className="size-5" />
            </IconButton>
            <IconButton label="Settings" variant="secondary">
              <Settings strokeWidth={1.5} className="size-5" />
            </IconButton>
            <IconButton label="Delete draft" disabled>
              <Trash2 strokeWidth={1.5} className="size-5" />
            </IconButton>
            <Tooltip content="Resume where you left off">
              <Button variant="secondary">Hover or focus for a tooltip</Button>
            </Tooltip>
          </div>
        </Sample>
      </Section>

      <Section id="forms" title="Form controls">
        <div className="grid gap-6 sm:grid-cols-2">
          <Field label="Full name" hint="As it will appear on your certificates.">
            <Input defaultValue="Priya Raman" autoComplete="name" />
          </Field>
          <Field label="Email" required error="Enter an email address like name@example.com.">
            <Input type="email" defaultValue="priya.raman@" />
          </Field>
          <Field label="Display name (locked)">
            <Input defaultValue="priya-raman" disabled />
          </Field>
          <Field label="Headline" hint="One line shown on your instructor profile.">
            <Input defaultValue={LONG_TITLE} />
          </Field>
          <Field label="Course summary" hint="Shown on the course card. Up to 280 characters.">
            <Textarea placeholder="What will learners be able to do after this course?" />
          </Field>
          <Field label="Reason for declining" error="Add a short note so the applicant knows what to improve.">
            <Textarea defaultValue="" />
          </Field>
          <Field label="Level">
            <Select defaultValue="intermediate">
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </Select>
          </Field>
          <Field label="Category (disabled)">
            <Select disabled defaultValue="data">
              <option value="data">Data</option>
            </Select>
          </Field>
        </div>

        <div className="grid gap-6 sm:grid-cols-3">
          <Sample label="Checkbox">
            <div className="flex flex-col gap-3">
              <Checkbox label="Email me when an assignment is graded" />
              <Checkbox label="Show captions by default" defaultChecked />
              <Checkbox label="Weekly progress summary (not available on this plan)" disabled />
              <Checkbox label={LONG_TITLE} />
            </div>
          </Sample>
          <Sample label="Radio group">
            <RadioGroup aria-label="Weekly learning goal" defaultValue="120">
              <RadioGroupItem value="60" label="60 minutes a week" />
              <RadioGroupItem value="120" label="120 minutes a week" />
              <RadioGroupItem value="240" label="240 minutes a week" />
              <RadioGroupItem value="custom" label="Custom goal (coming soon)" disabled />
            </RadioGroup>
          </Sample>
          <Sample label="Switch">
            <div className="flex flex-col gap-3">
              <Switch label="Autoplay next lesson" defaultChecked />
              <Switch label="Reduce animations" />
              <Switch label="Public profile (admins only)" disabled />
            </div>
          </Sample>
        </div>
      </Section>

      <Section id="cards" title="Cards, badges and avatars">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <Card as="article" className="flex flex-col gap-3">
            <div className="flex flex-wrap gap-2">
              <Badge variant="accent">Data</Badge>
              <Badge>Beginner</Badge>
            </div>
            <h3 className="line-clamp-2 text-lg" title="SQL for Product Analysts">
              SQL for Product Analysts
            </h3>
            <p className="text-sm text-muted">4 modules, 18 lessons, about 6 hours.</p>
          </Card>
          <Card as="article" className="flex flex-col gap-3">
            <div className="flex flex-wrap gap-2">
              <Badge variant="success">Published</Badge>
              <Badge variant="warning">In review</Badge>
              <Badge variant="danger">Returned</Badge>
            </div>
            <h3 className="line-clamp-2 text-lg" title={LONG_TITLE}>
              {LONG_TITLE}
            </h3>
            <p className="text-sm text-muted">Long title clamped to two lines; the full text is in the title attribute.</p>
          </Card>
          <Card as="section" className="flex min-w-0 items-center gap-4">
            <Avatar name="Priya Raman" size="lg" />
            <div className="min-w-0">
              <p className="truncate font-medium">Priya Raman-Venkataraghavan Subramaniam</p>
              <p className="truncate text-sm text-muted">Instructor, Data</p>
            </div>
          </Card>
        </div>
        <Sample label="Avatar sizes: initials fallback, single name, image">
          <div className="flex flex-wrap items-center gap-4">
            <Avatar name="Priya Raman" size="sm" />
            <Avatar name="Priya Raman" size="md" />
            <Avatar name="Priya Raman" size="lg" />
            <Avatar name="Madonna" />
            <Avatar name="Marcus Lee" src="/favicon.ico" />
          </div>
        </Sample>
      </Section>

      <Section id="progress" title="Progress and loading">
        <div className="grid gap-6 sm:grid-cols-2">
          <Sample label="Progress bar: 0, 35, 88, 100">
            <div className="flex flex-col gap-4">
              <ProgressBar value={0} label="Not started" showLabel />
              <ProgressBar value={35} label="SQL for Product Analysts" showLabel />
              <ProgressBar value={88} label="Accessible Interface Design" showLabel />
              <ProgressBar value={100} label="Course complete" showLabel />
              <ProgressBar value={60} label="Label only for screen readers" />
            </div>
          </Sample>
          <Sample label="Progress ring: sm, md, lg">
            <div className="flex flex-wrap items-center gap-6">
              <ProgressRing value={100} label="Weekly goal reached" size="sm" />
              <ProgressRing value={72} label="Weekly goal" />
              <ProgressRing value={35} label="Course progress" size="lg" />
            </div>
          </Sample>
        </div>
        <Sample label="Skeleton card (aria-busy region)">
          <div aria-busy="true" className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((key) => (
              <Card key={key} className="flex flex-col gap-3">
                <Skeleton className="aspect-video w-full" />
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
              </Card>
            ))}
          </div>
        </Sample>
      </Section>

      <Section id="tabs" title="Tabs">
        <Tabs defaultValue="notes">
          <TabsList aria-label="Lesson panels">
            <TabsTrigger value="notes">Notes</TabsTrigger>
            <TabsTrigger value="resources">Resources</TabsTrigger>
            <TabsTrigger value="questions">Questions and answers</TabsTrigger>
            <TabsTrigger value="transcript" disabled>
              Transcript
            </TabsTrigger>
          </TabsList>
          <TabsContent value="notes">
            <p className="max-w-prose text-sm">04:12. A window function keeps every row; GROUP BY collapses them.</p>
          </TabsContent>
          <TabsContent value="resources">
            <p className="max-w-prose text-sm">window-functions-cheatsheet.pdf (212 KB)</p>
          </TabsContent>
          <TabsContent value="questions">
            <p className="max-w-prose text-sm">No questions yet. Ask the first one.</p>
          </TabsContent>
        </Tabs>
      </Section>

      <Section id="overlays" title="Dialog, sheet, menu and toast">
        <div className="flex flex-wrap items-center gap-3">
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="danger">Delete draft course</Button>
            </DialogTrigger>
            <DialogContent
              title="Delete this draft course?"
              description={"This permanently removes “SQL for Product Analysts” and its 18 lessons. This cannot be undone."}
              footer={
                <>
                  <DialogClose asChild>
                    <Button variant="secondary">Keep draft</Button>
                  </DialogClose>
                  <DialogClose asChild>
                    <Button variant="danger">Delete course</Button>
                  </DialogClose>
                </>
              }
            />
          </Dialog>

          <Dialog>
            <DialogTrigger asChild>
              <Button variant="secondary">Grade submission</Button>
            </DialogTrigger>
            <DialogContent
              title="Your submission was graded: 88/100"
              description="Feedback from your instructor is below. You can resubmit until the course closes."
              footer={
                <DialogClose asChild>
                  <Button>Back to lesson</Button>
                </DialogClose>
              }
            >
              <div className="flex flex-col gap-4">
                {[
                  "Your retention query is correct and easy to read. The CTE naming made the logic simple to follow.",
                  "The week-4 cohort double counts users who reinstalled the app. Deduplicate on user_id before you aggregate.",
                  "Next time, state your assumptions about time zones at the top of the notebook.",
                  "Strong chart choice. Label the y-axis with the unit so a reader does not have to guess.",
                ].map((paragraph) => (
                  <p key={paragraph} className="text-sm">
                    {paragraph}
                  </p>
                ))}
              </div>
            </DialogContent>
          </Dialog>

          <Sheet>
            <SheetTrigger asChild>
              <Button variant="secondary">Open notes (right, bottom on phones)</Button>
            </SheetTrigger>
            <SheetContent title="Notes" description="Saved to this lesson.">
              <p className="text-sm">04:12. A window function keeps every row; GROUP BY collapses them.</p>
            </SheetContent>
          </Sheet>

          <Sheet>
            <SheetTrigger asChild>
              <Button variant="secondary">Open curriculum (left)</Button>
            </SheetTrigger>
            <SheetContent side="left" title="Curriculum">
              <p className="text-sm">Module 2: Window functions, 5 lessons.</p>
            </SheetContent>
          </Sheet>

          <Sheet>
            <SheetTrigger asChild>
              <Button variant="secondary">Open resources (bottom)</Button>
            </SheetTrigger>
            <SheetContent side="bottom" title="Resources">
              <p className="text-sm">window-functions-cheatsheet.pdf (212 KB)</p>
            </SheetContent>
          </Sheet>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="secondary">Course actions</Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuLabel>
                <span className="block truncate font-medium">SQL for Product Analysts</span>
                <span className="block text-xs text-muted">Draft</span>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem>Edit course</DropdownMenuItem>
              <DropdownMenuItem>Preview as learner</DropdownMenuItem>
              <DropdownMenuItem disabled>Submit for review (add a cover first)</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="danger">Delete draft</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <Sample label="Toasts (polite live region, bottom right)">
          <ToastDemo />
        </Sample>
      </Section>

      <Section id="states" title="Empty, error and no-access states">
        <EmptyState
          illustration={<BookOpen strokeWidth={1} aria-hidden="true" className="size-full text-muted" />}
          title="You have not enrolled in any courses yet"
          description="Pick a course to start. Your progress, notes and certificates will appear here."
          action={
            <Button asChild>
              <Link href="/courses">Browse courses</Link>
            </Button>
          }
        />
        <EmptyState
          title="No courses match your filters"
          description="Try a different level or a shorter search term, or clear the filters to see all 42 courses."
          action={
            <Button variant="secondary" asChild>
              <Link href="/dev/kitchen-sink">Clear filters</Link>
            </Button>
          }
        />
        <div className="grid gap-6 lg:grid-cols-2">
          <ErrorStateWithRetry />
          <ErrorState
            title="Could not publish this course"
            message={`${LONG_TITLE} needs a cover image and at least one lesson with content before it can be submitted for review.`}
            action={
              <Button variant="secondary" asChild>
                <Link href="/studio">Back to my courses</Link>
              </Button>
            }
          />
        </div>
        <NoAccess
          message="Only instructors can open Studio. Apply to teach and we will review your application within three working days."
          action={
            <Button asChild>
              <Link href="/teach">Apply to teach</Link>
            </Button>
          }
        />
      </Section>

      <Section id="pagination" title="Pagination">
        <div className="grid gap-6 sm:grid-cols-2">
          <Sample label="Page 1 of 12">
            <Pagination page={1} pageCount={12} hrefFor={pageHref} />
          </Sample>
          <Sample label="Page 6 of 12">
            <Pagination page={6} pageCount={12} hrefFor={pageHref} />
          </Sample>
          <Sample label="Page 12 of 12">
            <Pagination page={12} pageCount={12} hrefFor={pageHref} />
          </Sample>
          <Sample label="Page 3 of 4 (no ellipsis)">
            <Pagination page={3} pageCount={4} hrefFor={pageHref} />
          </Sample>
        </div>
      </Section>

    </main>
  );
}
