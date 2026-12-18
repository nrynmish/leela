"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";

import { Field, FormError, OptionSelect } from "@/components/common/form-field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { messageFrom } from "@/lib/api";
import { createProject, updateProject } from "@/lib/projects";
import { PROJECT_STATUSES } from "@/lib/ticket-meta";
import type { Project, ProjectStatus } from "@/lib/types";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: (project: Project) => void;
  /** Edit this project; omit to create a new one. */
  project?: Project | null;
};

export function ProjectDialog(props: Props) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        {/* Mounted only while open, so the form starts fresh each time. */}
        <ProjectForm {...props} />
      </DialogContent>
    </Dialog>
  );
}

function ProjectForm({ onOpenChange, onSaved, project }: Props) {
  const [name, setName] = useState(project?.name ?? "");
  const [objective, setObjective] = useState(project?.objective ?? "");
  const [description, setDescription] = useState(project?.description ?? "");
  const [deadline, setDeadline] = useState(project?.deadline?.slice(0, 10) ?? "");
  const [status, setStatus] = useState<ProjectStatus>(project?.status ?? "active");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const values = {
      name: name.trim(),
      objective: objective.trim(),
      description: description.trim(),
      deadline: deadline || null,
    };

    if (!values.name || !values.objective || !values.description) {
      setError("Add a name, objective and description.");
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const saved = project
        ? await updateProject(project.id, { ...values, status })
        : await createProject(values);
      onSaved(saved);
      onOpenChange(false);
    } catch (err) {
      setError(messageFrom(err, "The project wasn't saved. Try again."));
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <DialogHeader>
        <DialogTitle>{project ? "Edit project" : "New project"}</DialogTitle>
        <DialogDescription>
          {project
            ? "Changes are visible to the whole team."
            : "Projects group the tickets for one piece of the vehicle or one goal."}
        </DialogDescription>
      </DialogHeader>

      <Field label="Name">
        {(id) => (
          <Input
            id={id}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Autonomous navigation stack"
            maxLength={255}
            autoFocus
          />
        )}
      </Field>

      <Field label="Objective" hint="One sentence on what done looks like.">
        {(id) => (
          <Input
            id={id}
            value={objective}
            onChange={(e) => setObjective(e.target.value)}
            placeholder="Complete a 1 km waypoint course without intervention"
          />
        )}
      </Field>

      <Field label="Description">
        {(id) => (
          <Textarea
            id={id}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={4}
          />
        )}
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Deadline">
          {(id) => (
            <Input
              id={id}
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
            />
          )}
        </Field>

        {project && (
          <Field label="Status">
            {(id) => (
              <OptionSelect
                id={id}
                value={status}
                onChange={(value) => setStatus(value as ProjectStatus)}
                options={PROJECT_STATUSES}
              />
            )}
          </Field>
        )}
      </div>

      <FormError message={error} />

      <DialogFooter>
        <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" disabled={saving}>
          {saving && <Loader2 className="animate-spin" />}
          {project ? "Save changes" : "Create project"}
        </Button>
      </DialogFooter>
    </form>
  );
}
