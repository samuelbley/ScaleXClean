import type { PropsWithChildren } from "react";

type PageShellProps = PropsWithChildren<{
  title?: string;
}>;

export function PageShell({ children, title }: PageShellProps) {
  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      {title ? <h1 className="text-2xl font-semibold">{title}</h1> : null}
      {children}
    </section>
  );
}
