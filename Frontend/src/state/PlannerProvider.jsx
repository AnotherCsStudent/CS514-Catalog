import { useEffect, useMemo, useReducer, useState } from "react";
import { getUser, onAuthChange } from "@netlify/identity";
import { PlannerContext } from "./PlannerContext";
import {
  STORAGE_KEY,
  initialState,
  loadState,
  plannerReducer,
  saveState,
} from "./plannerReducer";
import { conflictsFor, findConflicts, resolveItems } from "../lib/schedule";
import { evaluatePrereqs } from "../lib/prereqs";

const GUEST_KEY = `${STORAGE_KEY}:guest`;

function plannerKey(user) {
  return user?.id ? `${STORAGE_KEY}:user:${user.id}` : GUEST_KEY;
}

function openPlanner(storageKey) {
  if (storageKey === GUEST_KEY) {
    return initialState();
  }

  return loadState(storageKey);
}

export default function PlannerProvider({ children }) {
  const [storageKey, setStorageKey] = useState(null);
  const [sessionError, setSessionError] = useState(false);

  useEffect(() => {
    let active = true;
    let receivedAuthEvent = false;

    const unsubscribe = onAuthChange((event, user) => {
      if (!active) return;

      receivedAuthEvent = true;
      setSessionError(false);
      setStorageKey(plannerKey(event === "logout" ? null : user));
    });

    async function loadCurrentUser() {
      try {
        const user = await getUser();

        if (active && !receivedAuthEvent) {
          setStorageKey(plannerKey(user));
        }
      } catch {
        if (active && !receivedAuthEvent) {
          setSessionError(true);
        }
      }
    }

    loadCurrentUser();

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  if (sessionError) {
    return <p role="alert">Could not load your account. Refresh to try again.</p>;
  }

  if (storageKey === null) {
    return <p className="app-loading">Loading your planner…</p>;
  }

  return (
    <PlannerSession key={storageKey} storageKey={storageKey}>
      {children}
    </PlannerSession>
  );
}

function PlannerSession({ storageKey, children }) {
  const [state, dispatch] = useReducer(plannerReducer, storageKey, openPlanner);

  useEffect(() => {
    if (storageKey !== GUEST_KEY) {
      saveState(state, storageKey);
    }
  }, [state, storageKey]);

  // Remove guest schedules saved by the previous version.
  useEffect(() => {
    if (storageKey === GUEST_KEY) {
      try {
        localStorage.removeItem(GUEST_KEY);
      } catch {
        // Guest mode still works when browser storage is unavailable.
      }
    }
  }, [storageKey]);

  const value = useMemo(() => {
    const activeSchedule = state.schedules.find(
      (schedule) => schedule.id === state.activeId
    );
    const items = resolveItems(activeSchedule);
    const completed = new Set(state.completed);
    const planned = new Set(items.map((item) => item.code));
    const conflicts = findConflicts(items);

    return {
      state,
      dispatch,
      activeSchedule,
      items,
      completed,
      planned,
      conflicts,
      conflictCodes: new Set(conflicts.flat().map((item) => item.code)),
      eligibility: (code) => evaluatePrereqs(code, completed, planned),
      conflictsFor: (section) => conflictsFor(section, items),
    };
  }, [state]);

  return (
    <PlannerContext.Provider value={value}>
      {children}
    </PlannerContext.Provider>
  );
}