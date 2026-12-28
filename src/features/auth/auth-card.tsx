import type { ReactNode } from "react";

export function AuthCard({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto w-full max-w-sm space-y-6 px-4 py-10 md:py-16">
      <h1 className="text-3xl font-extrabold tracking-tight text-balance md:text-4xl">
        {title}
      </h1>
      {children}
    </div>
  );
}

export function FormError({ children }: { children: ReactNode }) {
  return (
    <p
      role="alert"
      className="bg-destructive/10 text-destructive rounded-lg px-3 py-2 text-sm"
    >
      {children}
    </p>
  );
}

export function FormNotice({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="bg-muted rounded-lg px-3 py-2 text-sm">
      {children}
    </p>
  );
}
