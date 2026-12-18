"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Pencil, Plus, Trash2 } from "lucide-react";

import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { PageHeader } from "@/components/common/page-header";
import { Section } from "@/components/common/section";
import { EmptyState, ErrorState, LoadingRows } from "@/components/common/states";
import { Deadline } from "@/components/projects/deadline";
import { ProjectDialog } from "@/components/projects/project-dialog";
import { ProjectProgress } from "@/components/projects/project-progress";
import { ProjectStatusTag } from "@/components/projects/project-status";
import { CreateTicketDialog } from "@/components/tickets/create-ticket-dialog";
import { TicketRow } from "@/components/tickets/ticket-row";
import { Button } from "@/components/ui/button";
import { messageFrom } from "@/lib/api";
import { formatDate, parseApiDate } from "@/lib/format";
import { deleteProject } from "@/lib/projects";
import { can } from "@/lib/rbac";
import { TICKET_STATUSES } from "@/lib/ticket-meta";
import { useWorkspace } from "@/lib/use-workspace";
import { useAuthStore } from "@/store/auth-store";

function BackLink() {
  return (
    <Link
      href="/projects"
      className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
    >
      <ArrowLeft className="size-4" />
      Projects
    </Link>
  );
}

export default function ProjectPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const { projects, tickets, users, loading, error, reload, setProjects, setTickets } =
    useWorkspace();

  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [creatingTicket, setCreatingTicket] = useState(false);

  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (loading) return <LoadingRows rows={6} />;

  const project = projects.find((p) => p.id === Number(id));

  if (!project) {
    return (
      <>
        <BackLink />
        <EmptyState
          title="Project not found"
          description="It may have been deleted, or the link is wrong."
        />
      </>
    );
  }

  const projectTickets = tickets.filter((t) => t.project_id === project.id);
  const creator = users.find((u) => u.id === project.created_by);

  return (
    <>
      <PageHeader
        breadcrumbs={[{ label: "Projects", href: "/projects" }, { label: project.name }]}
        title={project.name}
        description={project.objective}
        actions={
          <>
            {can(user, "project:edit") && (
              <Button variant="outline" onClick={() => setEditing(true)}>
                <Pencil />
                Edit
              </Button>
            )}
            {can(user, "project:delete") && (
              <Button variant="destructive" onClick={() => setDeleting(true)}>
                <Trash2 />
                Delete
              </Button>
            )}
          </>
        }
      >
        <div className="mb-2">
          <ProjectStatusTag status={project.status} />
        </div>
      </PageHeader>

      <div className="grid gap-12 lg:grid-cols-[1fr_18rem]">
        <div className="min-w-0 space-y-10">
          <p className="max-w-prose leading-relaxed whitespace-pre-line">
            {project.description}
          </p>

          <Section
            title="Tickets"
            action={
              can(user, "ticket:create") && project.status !== "done" ? (
                <Button size="sm" variant="outline" onClick={() => setCreatingTicket(true)}>
                  <Plus />
                  New ticket
                </Button>
              ) : undefined
            }
          >
            {projectTickets.length === 0 ? (
              <EmptyState
                title="No tickets in this project"
                description="Tickets added to this project will be listed here by status."
              />
            ) : (
              <div className="space-y-6">
                {TICKET_STATUSES.map((status) => {
                  const group = projectTickets.filter((t) => t.status === status.value);
                  if (group.length === 0) return null;

                  return (
                    <div key={status.value}>
                      <h3 className="mb-1 text-sm text-muted-foreground">
                        {status.label}{" "}
                        <span className="tabular-nums">{group.length}</span>
                      </h3>
                      <div className="divide-y">
                        {group.map((ticket) => (
                          <TicketRow key={ticket.id} ticket={ticket} />
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Section>
        </div>

        <aside className="space-y-6 lg:border-l lg:pl-8">
          <ProjectProgress tickets={projectTickets} />
          <dl className="space-y-4 text-sm">
            <div>
              <dt className="text-muted-foreground">Deadline</dt>
              <dd className="mt-0.5">
                {project.deadline ? (
                  <>
                    {formatDate(project.deadline)}
                    <br />
                    <Deadline project={project} />
                  </>
                ) : (
                  "None set"
                )}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Created by</dt>
              <dd className="mt-0.5">{creator?.full_name ?? "A former member"}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Created</dt>
              <dd className="mt-0.5">
                {parseApiDate(project.created_at).toLocaleDateString(undefined, {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </dd>
            </div>
          </dl>
        </aside>
      </div>

      <ProjectDialog
        open={editing}
        onOpenChange={setEditing}
        project={project}
        onSaved={(saved) =>
          setProjects((current) => current.map((p) => (p.id === saved.id ? saved : p)))
        }
      />

      <CreateTicketDialog
        open={creatingTicket}
        onOpenChange={setCreatingTicket}
        projects={projects}
        users={users}
        currentUser={user}
        defaultProjectId={project.id}
        onCreated={(created) => setTickets((current) => [...created, ...current])}
      />

      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title={`Delete ${project.name}?`}
        description={
          projectTickets.length
            ? `This also deletes its ${projectTickets.length} ${projectTickets.length === 1 ? "ticket" : "tickets"}. This can't be undone.`
            : "This can't be undone."
        }
        confirmLabel="Delete project"
        onConfirm={async () => {
          try {
            await deleteProject(project.id);
          } catch (err) {
            throw new Error(messageFrom(err, "The project wasn't deleted. Try again."));
          }
          router.replace("/projects");
        }}
      />
    </>
  );
}
