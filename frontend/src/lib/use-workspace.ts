"use client";

import { useCallback, useEffect, useState } from "react";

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
  loading: boolean;
  error: string | null;
};

/**
 * Loads projects, tickets and people together. Every page in the app
 * needs some combination of the three, and the lists are small.
 */
export function useWorkspace() {
  const [state, setState] = useState<WorkspaceState>({
    projects: [],
    tickets: [],
    users: [],
    loading: true,
    error: null,
  });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;

    Promise.all([getProjects(), getTickets(), getUsers()]).then(
      ([projects, tickets, users]) => {
        if (!cancelled) {
          setState({ projects, tickets, users, loading: false, error: null });
        }
      },
      (error) => {
        if (!cancelled) {
          setState((current) => ({
            ...current,
            loading: false,
            error: messageFrom(error, "Couldn't reach the Leela server."),
          }));
        }
      },
    );

    return () => {
      cancelled = true;
    };
  }, [version]);

  const reload = useCallback(() => {
    setState((current) => ({ ...current, loading: true, error: null }));
    setVersion((v) => v + 1);
  }, []);

  const setTickets = useCallback(
    (update: (tickets: Ticket[]) => Ticket[]) =>
      setState((current) => ({ ...current, tickets: update(current.tickets) })),
    [],
  );

  const setProjects = useCallback(
    (update: (projects: Project[]) => Project[]) =>
      setState((current) => ({
        ...current,
        projects: update(current.projects),
      })),
    [],
  );

  return { ...state, reload, setTickets, setProjects };
}
