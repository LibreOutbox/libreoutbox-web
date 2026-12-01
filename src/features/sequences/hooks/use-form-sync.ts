"use client";

import { useEffect, useRef } from "react";
import type { FieldValues, UseFormReturn } from "react-hook-form";

/**
 * Pushes every change of an inspector form to the builder (even while invalid, so the canvas and
 * the definition validation always reflect what the user typed) and shows field errors right away.
 */
export function useFormSync<T extends FieldValues>(
  form: UseFormReturn<T>,
  emit: (values: T) => void,
) {
  const emitRef = useRef(emit);

  useEffect(() => {
    emitRef.current = emit;
  });

  useEffect(() => {
    void form.trigger();
    const subscription = form.watch((values) => {
      emitRef.current(values as T);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [form]);
}
