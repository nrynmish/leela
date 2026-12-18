import { apiFetch } from "@/lib/api";
import type {
  Project,
  ProjectCreate,
  ProjectUpdate,
} from "@/lib/types";

export type {
  Project,
  ProjectCreate,
  ProjectStatus,
  ProjectUpdate,
} from "@/lib/types";

export function getProjects(): Promise<Project[]> {
  return apiFetch("/projects");
}

export function getProject(id: number): Promise<Project> {
  return apiFetch(`/projects/${id}`);
}

export function createProject(payload: ProjectCreate): Promise<Project> {
  return apiFetch("/projects", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateProject(
  id: number,
  payload: ProjectUpdate,
): Promise<Project> {
  return apiFetch(`/projects/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function deleteProject(id: number): Promise<void> {
  await apiFetch(`/projects/${id}`, { method: "DELETE" });
}
