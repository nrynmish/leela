"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Loader2, Trash2, X } from "lucide-react";

import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { FormError, OptionSelect } from "@/components/common/form-field";
import { PageHeader } from "@/components/common/page-header";
import { Section } from "@/components/common/section";
import { EmptyState, ErrorState, LoadingRows } from "@/components/common/states";
import { UserAvatar } from "@/components/common/user-avatar";
import { Button } from "@/components/ui/button";
import { messageFrom } from "@/lib/api";
import { ROLE_LABEL } from "@/lib/rbac";
import {
  approveRegistration,
  getPendingRegistrations,
  rejectRegistration,
} from "@/lib/registrations";
import {
  DEPARTMENTS,
  deleteUser,
  getAdminUsers,
  updateUserDepartment,
  updateUserRole,
} from "@/lib/users";
import { useAuthStore } from "@/store/auth-store";
import type { User, UserRole } from "@/types/auth";

const ROLE_OPTIONS = (["member", "head", "admin"] as const).map((role) => ({
  value: role,
  label: ROLE_LABEL[role],
}));

/** Mirrors the API: admins re-team members and heads, heads re-team members. */
function canChangeTeam(currentUser: User, target: User) {
  if (currentUser.role === "admin") return target.role !== "admin";
  if (currentUser.role === "head") {
    return target.role === "member" && target.id !== currentUser.id;
  }
  return false;
}

function teamOptions(current: string) {
  const teams: string[] = [...DEPARTMENTS];
  if (current && !teams.includes(current)) teams.push(current);
  return teams.map((team) => ({ value: team, label: team }));
}

export default function PeoplePage() {
  const currentUser = useAuthStore((state) => state.user);
  const isAdmin = currentUser?.role === "admin";
  const allowed = isAdmin || currentUser?.role === "head";

  const [people, setPeople] = useState<User[]>([]);
  const [pending, setPending] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPeople = useCallback(
    () =>
      Promise.all([
        getAdminUsers(),
        isAdmin ? getPendingRegistrations() : Promise.resolve([]),
      ]).then(
        ([all, waiting]) => {
          setPeople(all);
          setPending(waiting);
          setError(null);
          setLoading(false);
        },
        (err) => {
          setError(messageFrom(err, "People couldn't be loaded."));
          setLoading(false);
        },
      ),
    [isAdmin],
  );

  useEffect(() => {
    if (allowed) fetchPeople();
  }, [allowed, fetchPeople]);

  function retry() {
    setLoading(true);
    setError(null);
    fetchPeople();
  }

  if (!currentUser) return <LoadingRows rows={5} />;

  if (!allowed) {
    return (
      <EmptyState
        title="Only heads and admins manage people"
        description="Ask an admin if your role or team needs to change."
      />
    );
  }

  const members = people.filter((p) => p.status === "approved");
  const rejected = people.filter((p) => p.status === "rejected");

  function replace(user: User) {
    setPeople((current) => current.map((p) => (p.id === user.id ? user : p)));
  }

  return (
    <>
      <PageHeader
        breadcrumbs={[{ label: "UGV-DTU", href: "/dashboard" }, { label: "People" }]}
        title="People"
        description={
          isAdmin
            ? "Approve new accounts and set each person's role and team."
            : "Move members of the team between departments."
        }
      />

      {error ? (
        <ErrorState message={error} onRetry={retry} />
      ) : loading ? (
        <LoadingRows rows={5} />
      ) : (
        <div className="space-y-12">
          {isAdmin && (
            <Section title={`Waiting for approval${pending.length ? ` (${pending.length})` : ""}`}>
              {pending.length === 0 ? (
                <p className="py-3 text-sm text-muted-foreground">
                  No one is waiting. New sign-ups appear here until you approve or reject them.
                </p>
              ) : (
                <ul className="divide-y">
                  {pending.map((person) => (
                    <PendingRow
                      key={person.id}
                      person={person}
                      onDone={(updated) => {
                        setPending((current) => current.filter((p) => p.id !== person.id));
                        setPeople((current) =>
                          current.some((p) => p.id === updated.id)
                            ? current.map((p) => (p.id === updated.id ? updated : p))
                            : [...current, updated],
                        );
                      }}
                    />
                  ))}
                </ul>
              )}
            </Section>
          )}

          <Section title={`Team (${members.length})`}>
            <ul className="divide-y">
              {members.map((person) => (
                <PersonRow
                  key={`${person.id}-${person.role}-${person.department}`}
                  person={person}
                  currentUser={currentUser}
                  onSaved={replace}
                  onDeleted={(id) => setPeople((current) => current.filter((p) => p.id !== id))}
                />
              ))}
            </ul>
          </Section>

          {isAdmin && rejected.length > 0 && (
            <Section title="Rejected sign-ups">
              <p className="mb-2 text-sm text-muted-foreground">
                These people can&apos;t sign in. Give one a role to let them in, or delete the account.
              </p>
              <ul className="divide-y">
                {rejected.map((person) => (
                  <PersonRow
                    key={`${person.id}-${person.role}-${person.department}`}
                    person={person}
                    currentUser={currentUser}
                    onSaved={replace}
                    onDeleted={(id) => setPeople((current) => current.filter((p) => p.id !== id))}
                  />
                ))}
              </ul>
            </Section>
          )}
        </div>
      )}
    </>
  );
}

function Identity({ person, note }: { person: User; note?: string }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <UserAvatar name={person.full_name} />
      <div className="min-w-0">
        <p className="truncate font-medium">
          {person.full_name}
          {note && <span className="ml-2 text-xs font-normal text-muted-foreground">{note}</span>}
        </p>
        <p className="truncate text-sm text-muted-foreground">
          <span className="tabular-nums">{person.roll_no}</span>
          <span className="mx-2 text-border" aria-hidden>|</span>
          {person.email}
        </p>
      </div>
    </div>
  );
}

function PendingRow({ person, onDone }: { person: User; onDone: (user: User) => void }) {
  const [busy, setBusy] = useState<null | "approve" | "reject">(null);
  const [error, setError] = useState<string | null>(null);

  async function decide(kind: "approve" | "reject") {
    setBusy(kind);
    setError(null);
    try {
      onDone(await (kind === "approve" ? approveRegistration : rejectRegistration)(person.id));
    } catch (err) {
      setError(messageFrom(err, "That didn't go through. Try again."));
      setBusy(null);
    }
  }

  return (
    <li className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <Identity person={person} note={`wants to join ${person.department}`} />
        <FormError message={error} />
      </div>
      <div className="flex shrink-0 gap-2">
        <Button variant="outline" size="sm" disabled={busy !== null} onClick={() => decide("reject")}>
          {busy === "reject" ? <Loader2 className="animate-spin" /> : <X />}
          Reject
        </Button>
        <Button size="sm" disabled={busy !== null} onClick={() => decide("approve")}>
          {busy === "approve" ? <Loader2 className="animate-spin" /> : <Check />}
          Approve as member
        </Button>
      </div>
    </li>
  );
}

function PersonRow({
  person,
  currentUser,
  onSaved,
  onDeleted,
}: {
  person: User;
  currentUser: User;
  onSaved: (user: User) => void;
  onDeleted: (id: number) => void;
}) {
  const isAdmin = currentUser.role === "admin";
  const isSelf = person.id === currentUser.id;
  const teamEditable = canChangeTeam(currentUser, person);
  const roleEditable = isAdmin && !isSelf;

  const [role, setRole] = useState<UserRole>(person.role);
  const [team, setTeam] = useState(person.department);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const dirty =
    role !== person.role ||
    team !== person.department ||
    person.status === "rejected";

  async function save() {
    setSaving(true);
    setError(null);
    try {
      let saved = person;
      if (role !== person.role || person.status === "rejected") {
        saved = await updateUserRole(person.id, { role, department: team });
      }
      if (team !== saved.department) {
        saved = await updateUserDepartment(person.id, team);
      }
      onSaved(saved);
    } catch (err) {
      setError(messageFrom(err, "The changes weren't saved. Try again."));
      setSaving(false);
    }
  }

  return (
    <li className="grid gap-3 py-4 lg:grid-cols-[minmax(0,1fr)_9rem_13rem_6.5rem] lg:items-center">
      <div className="min-w-0">
        <Identity person={person} note={isSelf ? "you" : undefined} />
        <FormError message={error} />
      </div>

      <div>
        {roleEditable ? (
          <OptionSelect
            value={role}
            onChange={(v) => setRole(v as UserRole)}
            options={ROLE_OPTIONS}
            aria-label={`Role for ${person.full_name}`}
          />
        ) : (
          <p className="text-sm">{ROLE_LABEL[person.role]}</p>
        )}
      </div>

      <div>
        {teamEditable ? (
          <OptionSelect
            value={team}
            onChange={setTeam}
            options={teamOptions(person.department)}
            aria-label={`Team for ${person.full_name}`}
          />
        ) : (
          <p className="text-sm text-muted-foreground">{person.department}</p>
        )}
      </div>

      <div className="flex justify-end gap-2">
        {(roleEditable || teamEditable) && dirty && (
          <Button size="sm" disabled={saving} onClick={save}>
            {saving && <Loader2 className="animate-spin" />}
            {person.status === "rejected" ? "Let in" : "Save"}
          </Button>
        )}
        {isAdmin && !isSelf && (
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setConfirmDelete(true)}
            aria-label={`Delete ${person.full_name}`}
          >
            <Trash2 />
          </Button>
        )}
      </div>

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={`Delete ${person.full_name}?`}
        description="Their account is removed, along with the projects and tickets they created. Tickets assigned to them become unassigned. This can't be undone."
        confirmLabel="Delete account"
        onConfirm={async () => {
          try {
            await deleteUser(person.id);
          } catch (err) {
            throw new Error(messageFrom(err, "The account wasn't deleted. Try again."));
          }
          onDeleted(person.id);
        }}
      />
    </li>
  );
}
