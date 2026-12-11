import { Suspense } from "react";
import AdminLoading from "@/app/(admin)/admin/(protected)/loading";
import { TestimonialsManager } from "@/components/admin/testimonials-manager";
import { getAdminTestimonials } from "@/lib/supabase/admin-queries";

async function TestimonialsContent() {
  const result = await getAdminTestimonials();

  return (
    <TestimonialsManager
      initialTestimonials={result.data.testimonials}
      extendedSchemaMissing={result.data.extendedSchemaMissing}
      initialError={result.error}
      schemaMissing={result.schemaMissing}
      unconfigured={result.unconfigured}
    />
  );
}

export default function AdminTestimonialsPage() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <TestimonialsContent />
    </Suspense>
  );
}
