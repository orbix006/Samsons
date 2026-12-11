export default function PublicLoading() {
  return (
    <main
      aria-busy="true"
      aria-label="Loading page content"
      className="flex-1 bg-cream py-20 sm:py-28"
    >
      <div className="container-academy space-y-12 animate-pulse">
        <div className="space-y-4">
          <div className="h-3 w-36 rounded bg-sand/75" />
          <div className="h-10 w-80 max-w-full rounded bg-sand/85" />
          <div className="h-4 w-[460px] max-w-full rounded bg-beige" />
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((slot) => (
            <div
              key={slot}
              className="overflow-hidden rounded-[14px] border border-sand bg-surface-elevated p-4 space-y-4"
            >
              <div className="aspect-[16/10] w-full rounded-[10px] bg-beige" />
              <div className="h-3 w-24 rounded bg-sand/65" />
              <div className="h-6 w-3/4 rounded bg-sand/85" />
              <div className="h-4 w-full rounded bg-beige" />
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
