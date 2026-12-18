"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Search } from "lucide-react";

import { ProjectIcon } from "@/components/layout/sidebar";
import { PageHeader } from "@/components/common/page-header";
import { EmptyState, ErrorState, LoadingRows } from "@/components/common/states";
import { Deadline } from "@/components/projects/deadline";
import { ProjectDialog } from "@/components/projects/project-dialog";
import { ProjectProgress } from "@/components/projects/project-progress";
import { ProjectStatusTag } from "@/components/projects/project-status";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { can } from "@/lib/rbac";
import { PROJECT_STATUSES } from "@/lib/ticket-meta";
import type { ProjectStatus } from "@/lib/types";
import { useWorkspace } from "@/lib/use-workspace";
import { useAuthStore } from "@/store/auth-store";

type Filter = "all" | ProjectStatus;

export default function ProjectsPage() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const { projects, tickets, loading, error, reload } = useWorkspace();

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [creating, setCreating] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();

    return projects.filter(
      (project) =>
        (filter === "all" || project.status === filter) &&
        (!q ||
          [project.name, project.objective, project.description].some((text) =>
            text.toLowerCase().includes(q),
          )),
    );
  }, [projects, query, filter]);

  const countFor = (status: Filter) =>
    status === "all"
      ? projects.length
      : projects.filter((p) => p.status === status).length;

  return (
    <>
      <PageHeader
        breadcrumbs={[{ label: "UGV-DTU", href: "/dashboard" }, { label: "Projects" }]}
        title="Projects"
        description="Each project collects the tickets for one subsystem or goal."
        actions={
          can(user, "project:create") && (
            <Button onClick={() => setCreating(true)}>
              <Plus />
              New project
            </Button>
          )
        }
      />

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs value={filter} onValueChange={(value) => setFilter(value as Filter)}>
          <TabsList>
            {[{ value: "all" as const, label: "All" }, ...PROJECT_STATUSES].map((tab) => (
              <TabsTrigger key={tab.value} value={tab.value}>
                {tab.label}
                <span className="text-xs text-muted-foreground tabular-nums">
                  {loading ? "" : countFor(tab.value)}
                </span>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        <div className="relative sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search projects"
            aria-label="Search projects"
            className="pl-9"
          />
        </div>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : loading ? (
        <LoadingRows rows={4} />
      ) : filtered.length === 0 ? (
        <EmptyState
          title={projects.length ? "No projects match" : "No projects yet"}
          description={
            projects.length
              ? "Try another search term or status."
              : can(user, "project:create")
                ? "Create the first project to start adding tickets."
                : "Projects created by heads and admins will be listed here."
          }
        />
      ) : (
        <ul className="divide-y border-y">
          {filtered.map((project) => (
            <li key={project.id}>
              <Link
                href={`/projects/${project.id}`}
                className="group grid gap-x-8 gap-y-3 px-2 py-4 outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring md:grid-cols-[2.5rem_1fr_14rem]"
              >
                <ProjectIcon project={project} className="hidden size-9 text-base md:inline-flex" />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-semibold group-hover:text-primary group-hover:underline">
                      {project.name}
                    </h2>
                    <ProjectStatusTag status={project.status} />
                  </div>
                  <p className="mt-1 line-clamp-2 max-w-prose text-sm text-muted-foreground">
                    {project.objective}
                  </p>
                </div>
                <div className="space-y-2 md:pt-1.5">
                  <ProjectProgress
                    tickets={tickets.filter((t) => t.project_id === project.id)}
                  />
                  <Deadline project={project} />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <ProjectDialog
        open={creating}
        onOpenChange={setCreating}
        onSaved={(project) => router.push(`/projects/${project.id}`)}
      />
    </>
  );
}
