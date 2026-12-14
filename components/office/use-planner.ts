"use client";

import * as React from "react";
import { api } from "@/lib/api";
import type { Space } from "@/lib/spaces";
import type { Person } from "@/lib/tasks";

/** People and spaces, loaded once for the task and calendar screens. */
export function usePlanner() {
  const [people, setPeople] = React.useState<Person[]>([]);
  const [spaces, setSpaces] = React.useState<Space[]>([]);
  React.useEffect(() => {
    api<{ people: Person[] }>("/people").then((r) => setPeople(r.people), () => {});
    api<{ spaces: Space[] }>("/spaces").then((r) => setSpaces(r.spaces), () => {});
  }, []);
  return { people, setPeople, spaces };
}
