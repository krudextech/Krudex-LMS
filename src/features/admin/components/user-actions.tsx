"use client";

import { useState } from "react";
import { Ellipsis, ShieldCheck, ShieldOff, UserCog } from "lucide-react";
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  RadioGroup,
  RadioGroupItem,
} from "@/components/ui";
import { setRole, setSuspended } from "../actions";
import { ConfirmDialog } from "./confirm-dialog";
import { ROLE_LABEL, type Role } from "./labels";

const ROLE_CAN: Record<Role, string> = {
  learner: "Can enroll in courses, learn and earn certificates.",
  instructor: "Everything a learner can do, plus build courses in the Studio and send them for review.",
  admin: "Everything an instructor can do, plus manage users, review courses and applications, and see platform reports.",
};

type UserActionsProps = { id: string; name: string; role: Role; suspended: boolean; isSelf: boolean };

export function UserActions({ id, name, role, suspended, isSelf }: UserActionsProps) {
  const [dialog, setDialog] = useState<"role" | "suspend" | null>(null);
  const [nextRole, setNextRole] = useState<Role>(role);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="sm" aria-label={`Actions for ${name}`} className="w-8 px-0">
            <Ellipsis strokeWidth={1.5} aria-hidden="true" className="size-5" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          {isSelf && (
            <>
              <DropdownMenuLabel className="text-xs font-normal text-muted">
                This is your account. You can&apos;t change your own role or suspend yourself, so an admin is always left to run things.
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
            </>
          )}
          <DropdownMenuItem
            disabled={isSelf}
            onSelect={() => {
              setNextRole(role);
              setDialog("role");
            }}
          >
            <UserCog strokeWidth={1.5} aria-hidden="true" className="size-5 shrink-0" />
            Change role
          </DropdownMenuItem>
          <DropdownMenuItem disabled={isSelf} variant={suspended ? "default" : "danger"} onSelect={() => setDialog("suspend")}>
            {suspended ? (
              <ShieldCheck strokeWidth={1.5} aria-hidden="true" className="size-5 shrink-0" />
            ) : (
              <ShieldOff strokeWidth={1.5} aria-hidden="true" className="size-5 shrink-0" />
            )}
            {suspended ? "Restore account" : "Suspend account"}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ConfirmDialog
        open={dialog === "role"}
        onOpenChange={(open) => !open && setDialog(null)}
        title={`Change role for ${name}`}
        description={`Currently ${ROLE_LABEL[role].toLowerCase()}. Choose what ${name} can do on Krudex.`}
        confirmLabel="Change role"
        confirmDisabled={nextRole === role}
        success="Role changed"
        successDescription={`${name} is now ${nextRole === "admin" ? "an" : "a"} ${ROLE_LABEL[nextRole].toLowerCase()}.`}
        action={() => setRole({ userId: id, role: nextRole })}
      >
        <RadioGroup aria-label="Role" value={nextRole} onValueChange={(v) => setNextRole(v as Role)}>
          {(Object.keys(ROLE_LABEL) as Role[]).map((r) => (
            <RadioGroupItem
              key={r}
              value={r}
              label={
                <>
                  <span className="block font-medium">{ROLE_LABEL[r]}</span>
                  <span className="block text-sm text-muted">{ROLE_CAN[r]}</span>
                </>
              }
            />
          ))}
        </RadioGroup>
      </ConfirmDialog>

      <ConfirmDialog
        open={dialog === "suspend"}
        onOpenChange={(open) => !open && setDialog(null)}
        title={suspended ? `Restore ${name}?` : `Suspend ${name}?`}
        description={
          suspended
            ? `${name} will be able to enroll, submit work and make changes again.`
            : `${name} can still sign in and read, but can't enroll, submit work or make changes. You can restore the account at any time.`
        }
        confirmLabel={suspended ? "Restore account" : "Suspend account"}
        confirmVariant={suspended ? "primary" : "danger"}
        success={suspended ? "Account restored" : "Account suspended"}
        successDescription={name}
        action={() => setSuspended({ userId: id, suspended: !suspended })}
      />
    </>
  );
}
