"use client";

import { useId, useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Calendar,
  ExternalLink,
  Mail,
  Phone,
  ShieldCheck,
  User,
  X,
} from "lucide-react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button, FormError, Input } from "@/components/ui";
import { useAccessibleModal } from "@/hooks";
import { siteConfig } from "@/lib/config/site";
import {
  linkLeadSchema,
  type LinkLeadInput,
  type LinkLeadValues,
} from "@/lib/schemas/contact";
import { sanitizeHttpUrl } from "@/lib/utils/format";

export interface LinkLeadCaptureModalProps {
  isOpen: boolean;
  destinationUrl: string | null;
  eventName?: string | null;
  onClose: () => void;
}

function LinkLeadCaptureInner({
  safeDestination,
  eventName,
  onClose,
}: {
  safeDestination: string;
  eventName?: string | null;
  onClose: () => void;
}) {
  const modalRef = useRef<HTMLDivElement>(null);
  const headingId = useId();
  const consentId = useId();
  const isSubmittingRef = useRef(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [redirectUrl, setRedirectUrl] = useState<string | null>(null);

  useAccessibleModal({
    isOpen: true,
    onClose,
    dialogRef: modalRef,
  });

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LinkLeadInput, unknown, LinkLeadValues>({
    resolver: zodResolver(linkLeadSchema),
    defaultValues: {
      email: "",
      name: "",
      phone: "",
      eventName: eventName ?? "",
      destinationUrl: safeDestination,
      consent: false as unknown as true,
    },
  });

  const onSubmit = async (values: LinkLeadValues) => {
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    setSubmitError(null);

    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lead_source: "link",
          source: "link_capture",
          email: values.email,
          name: values.name || undefined,
          phone: values.phone || undefined,
          eventName: values.eventName || eventName || undefined,
          destinationUrl: safeDestination,
          consent: values.consent,
        }),
      });

      const payload = (await response.json().catch(() => null)) as {
        ok?: boolean;
        destinationUrl?: string;
        error?: string;
      } | null;

      if (!response.ok || !payload?.ok) {
        const msg =
          payload?.error ??
          "Could not save your contact details. Please try again.";
        setSubmitError(msg);
        toast.error(msg);
        return;
      }

      const target = sanitizeHttpUrl(payload.destinationUrl ?? safeDestination);
      if (!target) {
        setSubmitError("Unable to verify the booking destination link.");
        return;
      }

      setRedirectUrl(target);
      toast.success("Thank you! Redirecting to the booking link...");
      window.location.assign(target);
    } catch {
      const fallback =
        "Unable to connect. Please check your internet connection and try again.";
      setSubmitError(fallback);
      toast.error(fallback);
    } finally {
      isSubmittingRef.current = false;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C1629]/75 p-4 backdrop-blur-[3px]"
      onClick={() => !isSubmitting && onClose()}
    >
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={headingId}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md overflow-hidden rounded-[16px] border border-tan/60 bg-cream text-deep-navy shadow-elevated focus:outline-none"
      >
        <div className="flex items-start justify-between gap-3 border-b border-sand bg-surface-elevated px-5 py-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-brown">
              Event Booking Redirect
            </p>
            <h3
              id={headingId}
              className="mt-0.5 font-serif text-xl font-semibold text-deep-navy"
            >
              Quick Details Before You Continue
            </h3>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="Close booking capture dialog"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-sand bg-beige/70 text-deep-navy hover:bg-beige disabled:opacity-45"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>

        {redirectUrl ? (
          <div className="space-y-4 p-6 text-center">
            <p className="font-serif text-xl font-semibold text-deep-navy">
              Redirecting you now&hellip;
            </p>
            <p className="text-xs text-muted">
              Your details were saved. If your browser does not redirect
              automatically, click below.
            </p>
            <a
              href={redirectUrl}
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-navy px-5 py-2.5 text-xs font-semibold text-cream shadow-soft hover:bg-deep-navy"
            >
              <span>Open Booking Link</span>
              <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
            </a>
          </div>
        ) : (
          <form
            onSubmit={(event) => {
              void handleSubmit(onSubmit)(event);
            }}
            noValidate
            className="space-y-4 p-5"
          >
            <div className="flex items-start gap-2.5 rounded-[10px] border border-tan/40 bg-beige/65 px-3.5 py-2.5 text-xs leading-relaxed text-deep-navy">
              <ShieldCheck
                aria-hidden="true"
                className="mt-0.5 h-4 w-4 shrink-0 text-brown"
              />
              <p>
                Your contact details are collected solely for{" "}
                <strong>event inquiry and follow-up purposes</strong> by{" "}
                {siteConfig.name} before redirecting you to the destination
                link.
              </p>
            </div>

            {eventName ? (
              <Input
                label="Event Name"
                type="text"
                readOnly
                leftIcon={<Calendar className="h-3.5 w-3.5" />}
                className="bg-beige/55 text-deep-navy"
                {...register("eventName")}
              />
            ) : null}

            <Input
              label="Email Address"
              type="email"
              required
              autoComplete="email"
              placeholder="Enter your email address"
              leftIcon={<Mail className="h-3.5 w-3.5" />}
              error={errors.email?.message}
              {...register("email")}
            />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                label="Name (Optional)"
                type="text"
                autoComplete="name"
                placeholder="Your name"
                leftIcon={<User className="h-3.5 w-3.5" />}
                error={errors.name?.message}
                {...register("name")}
              />
              <Input
                label="Phone Number (Optional)"
                type="tel"
                autoComplete="tel"
                placeholder="10-digit mobile number"
                leftIcon={<Phone className="h-3.5 w-3.5" />}
                error={errors.phone?.message}
                {...register("phone")}
              />
            </div>

            <div>
              <label
                htmlFor={consentId}
                className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-deep-navy"
              >
                <input
                  id={consentId}
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 shrink-0 accent-navy"
                  {...register("consent")}
                />
                <span>
                  I agree to allow {siteConfig.name} to store my email and
                  optional contact details for event inquiry follow-up (see{" "}
                  <Link
                    href={siteConfig.routes.privacy}
                    target="_blank"
                    className="font-medium text-brown underline"
                  >
                    Privacy Policy
                  </Link>
                  ).
                </span>
              </label>
              <FormError message={errors.consent?.message} />
            </div>

            {submitError ? (
              <div className="rounded-[10px] border border-error/30 bg-error/5 px-3 py-2">
                <FormError message={submitError} className="mt-0" />
              </div>
            ) : null}

            <div className="flex flex-col-reverse gap-2 border-t border-sand pt-3 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={isSubmitting}
                onClick={onClose}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                isLoading={isSubmitting}
                disabled={isSubmitting}
                rightIcon={<ExternalLink className="h-3.5 w-3.5" />}
              >
                Continue to Booking Link
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export function LinkLeadCaptureModal({
  isOpen,
  destinationUrl,
  eventName,
  onClose,
}: LinkLeadCaptureModalProps) {
  const safeDestination = destinationUrl
    ? sanitizeHttpUrl(destinationUrl)
    : null;

  if (!isOpen || !safeDestination) {
    return null;
  }

  return (
    <LinkLeadCaptureInner
      key={`${safeDestination}-${eventName ?? ""}`}
      safeDestination={safeDestination}
      eventName={eventName}
      onClose={onClose}
    />
  );
}
