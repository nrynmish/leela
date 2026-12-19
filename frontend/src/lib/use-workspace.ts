"use client";

import { useCallback, useEffect } from "react";
import { create } from "zustand";

import { messageFrom } from "@/lib/api";
import { getProjects } from "@/lib/projects";
import { getTickets } from "@/lib/tickets";
import type { Project, Ticket } from "@/lib/types";
import { getUsers } from "@/lib/users";
import type { User } from "@/types/auth";

type WorkspaceState = {
  projects: Project[];
  tickets: Ticket[];
  users: User[];
  /** True once the first load finished; later loads refresh in place. */
  loaded: boolean;
  error: string | null;
  fetchedAt: number;
};

const empty: WorkspaceState = {
  projects: [],
  tickets: [],
  users: [],
  loaded: false,
  error: null,
  fetchedAt: 0,
};

const useWorkspaceStore = create<WorkspaceState>(() => empty);

let inflight: Promise<void> | null = null;
// Data younger than this is shown without asking the server again, so
// moving between pages is instant.
const FRESH_MS = 15_000;

function revalidate(force = false) {
  const { fetchedAt, loaded } = useWorkspaceStore.getState();
  if (!force && loaded && Date.now() - fetchedAt < FRESH_MS) return;

  inflight ??= Promise.all([getProjects(), getTickets(), getUsers()])
    .then(
      ([projects, tickets, users]) => {
        useWorkspaceStore.setState({
          projects,
          tickets,
          users,
          loaded: true,
          error: null,
          fetchedAt: Date.now(),
        });
      },
      (error) => {
        useWorkspaceStore.setState({
          error: messageFrom(error, "Couldn't reach the Leela server."),
        });
      },
    )
    .finally(() => {
      inflight = null;
    });
}

/** The photo version for a person, from the shared people list. */
export function useAvatarVersion(userId: number | undefined): number | null {
  return useWorkspaceStore(
    (state) => state.users.find((u) => u.id === userId)?.avatar_version ?? null,
  );
}

/** Put a changed person (e.g. a new photo) into the shared list. */
export function updateWorkspaceUser(user: User) {
  useWorkspaceStore.setState((current) => ({
    users: current.users.map((u) => (u.id === user.id ? { ...u, ...user } : u)),
  }));
}

/** Forget everything, e.g. when someone signs out. */
export function resetWorkspace() {
  useWorkspaceStore.setState(empty);
}

/**
 * Projects, tickets and people, shared by every page. The first visit
 * loads them; later pages show what's cached at once and refresh it in
 * the background.
 */
export function useWorkspace() {
  const state = useWorkspaceStore();

  useEffect(() => {
    revalidate();
  }, []);

  const reload = useCallback(() => {
    useWorkspaceStore.setState({ error: null });
    revalidate(true);
  }, []);

  const setTickets = useCallback(
    (update: (tickets: Ticket[]) => Ticket[]) =>
      useWorkspaceStore.setState((current) => ({ tickets: update(current.tickets) })),
    [],
  );

  const setProjects = useCallback(
    (update: (projects: Project[]) => Project[]) =>
      useWorkspaceStore.setState((current) => ({ projects: update(current.projects) })),
    [],
  );

  return {
    projects: state.projects,
    tickets: state.tickets,
    users: state.users,
    loading: !state.loaded && !state.error,
    error: state.loaded ? null : state.error,
    reload,
    setTickets,
    setProjects,
  };
}
