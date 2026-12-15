import { Quote, Star } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import type { Testimonial } from "@/lib/types";

export function Testimonials({
  testimonials,
}: {
  testimonials: Testimonial[];
}) {
  if (!testimonials.length) return null;

  return (
    <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {testimonials.map((testimonial) => (
        <figure
          key={testimonial.id}
          className="flex flex-col rounded-card border border-line bg-surface p-6 shadow-card transition-shadow hover:shadow-panel"
        >
          <Quote className="size-6 text-brand/40" aria-hidden />

          <blockquote className="mt-3 flex-1 text-[13.5px] leading-relaxed text-body">
            {testimonial.content}
          </blockquote>

          <div className="mt-5 flex items-center gap-1" aria-label={`${testimonial.rating} out of 5`}>
            {Array.from({ length: testimonial.rating }).map((_, index) => (
              <Star
                key={index}
                className="size-3.5 fill-brand text-brand"
                aria-hidden
              />
            ))}
          </div>

          <figcaption className="mt-3.5 flex items-center gap-3 border-t border-line pt-4">
            <Avatar
              name={testimonial.author_name}
              src={testimonial.author_avatar}
              size="sm"
            />
            <div className="min-w-0">
              <p className="truncate text-[13px] font-semibold text-body">
                {testimonial.author_name}
              </p>
              <p className="truncate text-[11.5px] text-muted">
                {[
                  testimonial.author_role,
                  testimonial.company,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
