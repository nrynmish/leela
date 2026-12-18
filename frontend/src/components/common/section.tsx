
export function Section({
  title,
  action,
  children,
  className,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  const id = `section-${title.toLowerCase().replace(/\W+/g, "-")}`;

  return (
    <section aria-labelledby={id} className={className}>
      <div className="mb-3 flex items-baseline justify-between gap-4 border-b pb-2">
        <h2 id={id} className="font-display text-lg">
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}
