"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Flag } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Dialog } from "radix-ui";
import { useId, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { useReportsCreate } from "@/gen/hooks";
import type { LocaleKey } from "@/gen/types";
import { useApiErrorMessage } from "@/lib/api/use-api-error-message";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { applyServerErrors, FieldErrorText } from "@/shared/ui/form-field";
import { fieldClass } from "@/shared/ui/input";

const MAX = 2000;
const schema = z.object({ message: z.string().trim().min(1).max(MAX) });

/** For signed-in students: a message about the lesson or one of its exercises. */
export function ReportProblem({
  lessonId,
  exerciseId,
}: {
  lessonId: string;
  exerciseId?: string;
}) {
  const t = useTranslations("reports");
  const te = useTranslations("exercise");
  const locale = useLocale() as LocaleKey;
  const errorMessage = useApiErrorMessage();
  const id = useId();
  const [open, setOpen] = useState(false);
  const create = useReportsCreate();
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: { message: "" },
  });
  const submit = form.handleSubmit(async ({ message }) => {
    try {
      await create.mutateAsync({
        body: { lessonId, exerciseId, message, locale },
      });
      toast.success(t("sent"));
      form.reset();
      setOpen(false);
    } catch (error) {
      if (!applyServerErrors(form, error)) toast.error(errorMessage(error));
    }
  });

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <Button
          variant="ghost"
          className="text-muted-foreground min-h-11 px-3 text-sm"
        >
          <Flag aria-hidden />
          {t(exerciseId ? "openExercise" : "openLesson")}
        </Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50" />
        <Dialog.Content
          aria-describedby={undefined}
          className="bg-background border-border fixed top-1/2 left-1/2 z-50 w-[calc(100vw-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border p-5 shadow-lg outline-none"
        >
          <form onSubmit={submit} noValidate className="space-y-4">
            <Dialog.Title className="text-lg font-semibold">
              {t("title")}
            </Dialog.Title>
            <div className="space-y-1.5">
              <label htmlFor={id} className="text-sm font-medium">
                {t("message")}
              </label>
              <textarea
                id={id}
                rows={5}
                aria-invalid={Boolean(form.formState.errors.message)}
                className={cn(fieldClass, "py-2")}
                {...form.register("message")}
              />
              <FieldErrorText
                error={form.formState.errors.message}
                value={form.getValues("message").trim()}
                max={MAX}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Dialog.Close asChild>
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-11 px-4"
                >
                  {te("cancel")}
                </Button>
              </Dialog.Close>
              <Button
                type="submit"
                className="min-h-11 px-4"
                disabled={create.isPending}
              >
                {t("send")}
              </Button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
