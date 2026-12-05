"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AnimatePresence,
  motion,
  useAnimationControls,
  useReducedMotion,
} from "framer-motion";
import { Check, ChevronDown, MapPin, Mail, Phone, User } from "lucide-react";
import Script from "next/script";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { Button, FormError, Input } from "@/components/ui";
import {
  buildAllowedInstruments,
  createContactFormSchema,
  PREFERRED_MODES,
  type ContactFormInput,
  type ContactFormValues,
} from "@/lib/schemas/contact";
import { cn } from "@/lib/utils/cn";

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: {
          sitekey: string;
          size?: "normal" | "compact" | "invisible";
          execution?: "render" | "execute";
          appearance?: "always" | "execute" | "interaction-only";
          callback?: (token: string) => void;
          "error-callback"?: () => void;
          "expired-callback"?: () => void;
        },
      ) => string;
      execute: (widgetId: string) => void;
      reset: (widgetId: string) => void;
      remove: (widgetId: string) => void;
    };
  }
}

export type LeadEnquirySource = "contact_section" | "popup";

export interface ContactEnquiryFormProps {
  instrumentOptions: readonly string[];
  source?: LeadEnquirySource;
  variant?: "card" | "embedded";
  isLoadingOptions?: boolean;
  onSuccess?: () => void;
}

const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";

export function ContactEnquiryForm({
  instrumentOptions,
  source = "contact_section",
  variant = "card",
  isLoadingOptions = false,
  onSuccess,
}: ContactEnquiryFormProps) {
  const prefersReducedMotion = useReducedMotion();
  const honeypotId = useId();
  const instrumentSelectId = useId();
  const instrumentErrorId = `${instrumentSelectId}-error`;
  const preferredGroupId = useId();
  const preferredErrorId = `${preferredGroupId}-error`;

  const resolvedOptions = useMemo(
    () => buildAllowedInstruments(instrumentOptions),
    [instrumentOptions],
  );
  const schema = useMemo(
    () => createContactFormSchema(resolvedOptions),
    [resolvedOptions],
  );

  const [submitState, setSubmitState] = useState<"idle" | "success">("idle");
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [turnstileStatus, setTurnstileStatus] = useState<
    "idle" | "expired" | "error"
  >("idle");
  const formShakeControls = useAnimationControls();
  const [honeypotValue, setHoneypotValue] = useState("");
  const formLoadedAtRef = useRef<number | null>(null);
  const isSubmittingRef = useRef(false);

  const turnstileContainerRef = useRef<HTMLDivElement>(null);
  const turnstileWidgetIdRef = useRef<string | null>(null);
  const turnstileResolverRef = useRef<((token: string | null) => void) | null>(
    null,
  );
  const [turnstileScriptReady, setTurnstileScriptReady] = useState(false);

  useEffect(() => {
    formLoadedAtRef.current = Date.now();
  }, []);

  useEffect(() => {
    if (TURNSTILE_SITE_KEY && window.turnstile && !turnstileScriptReady) {
      const frameId = window.requestAnimationFrame(() => {
        setTurnstileScriptReady(true);
      });
      return () => window.cancelAnimationFrame(frameId);
    }
  }, [turnstileScriptReady]);

  // Mount invisible Cloudflare Turnstile widget when site key is configured
  useEffect(() => {
    if (
      !TURNSTILE_SITE_KEY ||
      !turnstileScriptReady ||
      !turnstileContainerRef.current ||
      !window.turnstile ||
      turnstileWidgetIdRef.current
    ) {
      return;
    }

    const widgetId = window.turnstile.render(turnstileContainerRef.current, {
      sitekey: TURNSTILE_SITE_KEY,
      size: "invisible",
      execution: "execute",
      appearance: "execute",
      callback: (token) => {
        setTurnstileStatus("idle");
        turnstileResolverRef.current?.(token);
        turnstileResolverRef.current = null;
      },
      "error-callback": () => {
        setTurnstileStatus("error");
        turnstileResolverRef.current?.(null);
        turnstileResolverRef.current = null;
      },
      "expired-callback": () => {
        setTurnstileStatus("expired");
        turnstileResolverRef.current?.(null);
        turnstileResolverRef.current = null;
        if (turnstileWidgetIdRef.current && window.turnstile) {
          window.turnstile.reset(turnstileWidgetIdRef.current);
        }
      },
    });

    turnstileWidgetIdRef.current = widgetId;

    return () => {
      if (turnstileWidgetIdRef.current && window.turnstile) {
        window.turnstile.remove(turnstileWidgetIdRef.current);
        turnstileWidgetIdRef.current = null;
      }
    };
  }, [turnstileScriptReady]);

  const executeInvisibleTurnstile = async (): Promise<{
    ok: boolean;
    token: string | null;
  }> => {
    if (!TURNSTILE_SITE_KEY) {
      return { ok: true, token: null };
    }

    if (!turnstileWidgetIdRef.current || !window.turnstile) {
      return { ok: false, token: null };
    }

    const widgetId = turnstileWidgetIdRef.current;

    return new Promise((resolve) => {
      const timeoutId = window.setTimeout(() => {
        turnstileResolverRef.current = null;
        resolve({ ok: false, token: null });
      }, 4500);

      turnstileResolverRef.current = (token) => {
        window.clearTimeout(timeoutId);
        resolve({ ok: Boolean(token), token });
      };

      window.turnstile?.reset(widgetId);
      window.turnstile?.execute(widgetId);
    });
  };

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormInput, unknown, ContactFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      phone: "",
      email: "",
      instrument: "",
      preferred: "offline",
      location: "",
      message: "",
    },
  });

  const watchedValues = useWatch({ control });
  const selectedPreferred = watchedValues.preferred ?? "offline";
  const draftStorageKey = `samson_enquiry_draft_${source}`;
  const hasRestoredDraftRef = useRef(false);

  // Restore draft on mount so accidental refreshes/errors never lose typed details
  useEffect(() => {
    try {
      const saved = window.sessionStorage.getItem(draftStorageKey);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<ContactFormInput>;
        if (parsed && typeof parsed === "object") {
          reset({
            name: parsed.name ?? "",
            phone: parsed.phone ?? "",
            email: parsed.email ?? "",
            instrument: parsed.instrument ?? "",
            preferred: parsed.preferred === "online" ? "online" : "offline",
            location: parsed.location ?? "",
            message: parsed.message ?? "",
          });
        }
      }
    } catch {
      // Ignore storage failures.
    } finally {
      hasRestoredDraftRef.current = true;
    }
  }, [draftStorageKey, reset]);

  useEffect(() => {
    if (!hasRestoredDraftRef.current || submitState === "success") {
      return;
    }
    try {
      window.sessionStorage.setItem(draftStorageKey, JSON.stringify(watchedValues));
    } catch {
      // Ignore storage failures.
    }
  }, [watchedValues, draftStorageKey, submitState]);

  const onInvalid = () => {
    if (!prefersReducedMotion) {
      void formShakeControls.start({
        x: [0, -6, 6, -4, 4, 0],
        transition: { duration: 0.34, ease: "easeInOut" },
      });
    }
  };

  const isPopup = source === "popup";
  const successMessage = isPopup
    ? "Thank you! Your enquiry has been received. Our team will contact you shortly."
    : "Thank you. We will contact you shortly.";

  const onSubmit = async (values: ContactFormValues) => {
    if (isSubmittingRef.current) {
      return;
    }
    isSubmittingRef.current = true;
    setSubmitError(null);

    try {
      const turnstile = await executeInvisibleTurnstile();
      if (!turnstile.ok) {
        const msg =
          turnstileStatus === "expired"
            ? "Security check expired. Please submit again."
            : "Security verification failed. Please try again.";
        setSubmitError(msg);
        toast.error(msg);
        return;
      }

      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values,
          source,
          website: honeypotValue,
          formStartedAt: formLoadedAtRef.current,
          turnstileToken: turnstile.token,
        }),
      });

      const payload = (await response.json().catch(() => null)) as {
        error?: string;
        message?: string;
      } | null;

      if (!response.ok) {
        const message =
          payload?.error ??
          "We could not submit your enquiry right now. Please try again.";
        setSubmitError(message);
        toast.error(message);
        return;
      }

      try {
        window.sessionStorage.removeItem(draftStorageKey);
      } catch {
        // Ignore storage failures.
      }

      setSubmitState("success");
      toast.success(successMessage);
      onSuccess?.();
    } catch {
      const fallback =
        "Unable to reach the server. Your details are preserved—please try again.";
      setSubmitError(fallback);
      toast.error(fallback);
    } finally {
      isSubmittingRef.current = false;
    }
  };

  const popupInputClasses = isPopup
    ? "h-10 bg-beige font-sans text-[0.8125rem] border-tan/45 text-deep-navy placeholder:text-muted/85 transition-[border-color,box-shadow,background-color] duration-200 ease-out motion-reduce:transition-none focus:bg-surface-elevated focus:border-tan focus:ring-2 focus:ring-tan/25"
    : undefined;
  const popupLabelClasses = isPopup
    ? "mb-1 font-sans text-xs font-medium text-deep-navy"
    : undefined;
  const popupIconClasses = isPopup ? "text-tan" : undefined;

  return (
    <>
      {TURNSTILE_SITE_KEY ? (
        <Script
          src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
          strategy="afterInteractive"
          onLoad={() => setTurnstileScriptReady(true)}
        />
      ) : null}

      <div
        className={cn(
          "text-deep-navy",
          variant === "card"
            ? "rounded-[14px] border border-sand bg-cream p-6 shadow-elevated sm:p-8 lg:p-10"
            : null,
        )}
      >
        <AnimatePresence mode="wait" initial={false}>
          {submitState === "success" ? (
            <motion.div
              key="enquiry-success"
              role="status"
              aria-live="polite"
              initial={
                prefersReducedMotion ? false : { opacity: 0, scale: 0.96 }
              }
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className={cn(
                "flex flex-col items-center justify-center px-3 text-center",
                isPopup ? "min-h-[240px] py-8" : "min-h-[420px] px-4 py-12",
              )}
            >
              <motion.div
                initial={prefersReducedMotion ? false : { scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{
                  type: "spring",
                  stiffness: 280,
                  damping: 20,
                  delay: prefersReducedMotion ? 0 : 0.08,
                }}
                className={cn(
                  "flex items-center justify-center rounded-full border border-success/30 bg-success/10 text-success",
                  isPopup ? "mb-4 h-12 w-12" : "mb-6 h-16 w-16",
                )}
              >
                <Check
                  aria-hidden="true"
                  className={isPopup ? "h-6 w-6" : "h-8 w-8"}
                  strokeWidth={2.2}
                />
              </motion.div>

              <p
                className={cn(
                  "font-serif font-semibold tracking-tight text-deep-navy",
                  isPopup ? "text-xl sm:text-2xl" : "text-2xl sm:text-3xl",
                )}
              >
                {successMessage}
              </p>
            </motion.div>
          ) : (
            <motion.form
              key="enquiry-form"
              onSubmit={(event) => {
                void handleSubmit(onSubmit, onInvalid)(event);
              }}
              noValidate
              aria-busy={isSubmitting || undefined}
              exit={prefersReducedMotion ? undefined : { opacity: 0 }}
              animate={formShakeControls}
              className={isPopup ? "space-y-3" : "space-y-5"}
            >
              {/* Hidden Honeypot Field (invisible to genuine visitors & screen readers) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -left-[9999px] h-0 w-0 overflow-hidden opacity-0"
              >
                <label htmlFor={honeypotId}>Website</label>
                <input
                  id={honeypotId}
                  name="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypotValue}
                  onChange={(event) => setHoneypotValue(event.target.value)}
                />
              </div>

              {/* Invisible Turnstile Mount */}
              <div
                ref={turnstileContainerRef}
                aria-hidden="true"
                className="hidden"
              />

              {/* Fields arranged per section vs. popup specification */}
              {isPopup ? (
                <>
                  {/* 1. Full Name (Full width) */}
                  <Input
                    label="Full Name"
                    type="text"
                    required
                    autoComplete="name"
                    placeholder="Your full name"
                    leftIcon={<User className="h-3.5 w-3.5" />}
                    labelClassName={popupLabelClasses}
                    iconClassName={popupIconClasses}
                    className={popupInputClasses}
                    error={errors.name?.message}
                    {...register("name")}
                  />

                  {/* 2. Email Address & 3. Phone Number (2 columns on desktop) */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Input
                      label="Email Address"
                      type="email"
                      required
                      autoComplete="email"
                      placeholder="you@example.com"
                      leftIcon={<Mail className="h-3.5 w-3.5" />}
                      labelClassName={popupLabelClasses}
                      iconClassName={popupIconClasses}
                      containerClassName="min-w-0"
                      className={popupInputClasses}
                      error={errors.email?.message}
                      {...register("email")}
                    />

                    <Input
                      label="Phone Number"
                      type="tel"
                      required
                      autoComplete="tel"
                      inputMode="tel"
                      placeholder="+91 98765 43210"
                      leftIcon={<Phone className="h-3.5 w-3.5" />}
                      labelClassName={popupLabelClasses}
                      iconClassName={popupIconClasses}
                      containerClassName="min-w-0"
                      className={popupInputClasses}
                      error={errors.phone?.message}
                      {...register("phone")}
                    />
                  </div>

                  {/* 4. Instrument & 5. Preferred Learning Mode (2 columns on desktop) */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="w-full min-w-0">
                      <label
                        htmlFor={instrumentSelectId}
                        className="mb-1 block font-sans text-xs font-medium text-deep-navy"
                      >
                        Instrument
                      </label>

                      <div className="relative flex items-center">
                        <select
                          id={instrumentSelectId}
                          required
                          disabled={isLoadingOptions || isSubmitting}
                          aria-invalid={Boolean(errors.instrument)}
                          aria-describedby={
                            errors.instrument ? instrumentErrorId : undefined
                          }
                          className={cn(
                            "h-10 w-full appearance-none rounded-[10px] border bg-beige px-3 pr-9 font-sans text-[0.8125rem] text-deep-navy transition-[border-color,box-shadow,background-color] duration-200 ease-out motion-reduce:transition-none",
                            "border-tan/45 focus:border-tan focus:bg-cream focus:outline-none focus:ring-2 focus:ring-tan/25",
                            "disabled:cursor-not-allowed disabled:bg-beige/60 disabled:opacity-65",
                            errors.instrument
                              ? "border-error focus:border-error focus:ring-error/15"
                              : null,
                          )}
                          {...register("instrument")}
                        >
                          <option value="">
                            {isLoadingOptions
                              ? "Loading instruments..."
                              : "Select instrument"}
                          </option>
                          {resolvedOptions.map((option) => (
                            <option key={option} value={option}>
                              {option}
                            </option>
                          ))}
                        </select>

                        <ChevronDown
                          aria-hidden="true"
                          className="pointer-events-none absolute right-3 h-3.5 w-3.5 text-tan"
                        />
                      </div>

                      {!isLoadingOptions && resolvedOptions.length === 1 ? (
                        <p className="mt-1 font-sans text-[11px] text-muted">
                          Select &ldquo;Other&rdquo; while classes update.
                        </p>
                      ) : null}

                      <FormError
                        id={instrumentErrorId}
                        message={errors.instrument?.message}
                      />
                    </div>

                    <fieldset
                      aria-required="true"
                      aria-invalid={Boolean(errors.preferred)}
                      aria-describedby={
                        errors.preferred ? preferredErrorId : undefined
                      }
                      className="w-full min-w-0"
                    >
                      <legend className="mb-1 block font-sans text-xs font-medium text-deep-navy">
                        Preferred Learning Mode
                      </legend>

                      <div className="grid grid-cols-2 gap-2">
                        {PREFERRED_MODES.map((mode) => {
                          const isChecked = selectedPreferred === mode;
                          const labelText =
                            mode === "offline" ? "Offline" : "Online";

                          return (
                            <label
                              key={mode}
                              className={cn(
                                "relative flex h-10 cursor-pointer items-center justify-center rounded-[10px] border px-2.5 font-sans text-[0.8125rem] font-medium transition-[background-color,border-color,box-shadow] duration-200 ease-out motion-reduce:transition-none select-none",
                                "focus-within:ring-2 focus-within:ring-tan/30",
                                isChecked
                                  ? "border-tan bg-tan text-[#0C1629] font-semibold shadow-xs"
                                  : "border-tan/45 bg-beige text-deep-navy hover:border-tan hover:bg-sand/55",
                              )}
                            >
                              <input
                                type="radio"
                                value={mode}
                                className="sr-only"
                                {...register("preferred")}
                              />
                              <span>{labelText}</span>
                            </label>
                          );
                        })}
                      </div>

                      <FormError
                        id={preferredErrorId}
                        message={errors.preferred?.message}
                      />
                    </fieldset>
                  </div>

                  {/* 6. Your Location (Full width) */}
                  <Input
                    label="Your Location"
                    type="text"
                    required
                    autoComplete="address-level2"
                    placeholder="City or area"
                    leftIcon={<MapPin className="h-3.5 w-3.5" />}
                    labelClassName={popupLabelClasses}
                    iconClassName={popupIconClasses}
                    className={popupInputClasses}
                    error={errors.location?.message}
                    {...register("location")}
                  />

                  {/* 7. Additional Message (Optional) */}
                  <div className="w-full">
                    <label
                      htmlFor={`${instrumentSelectId}-popup-msg`}
                      className={popupLabelClasses}
                    >
                      Additional Message (Optional)
                    </label>
                    <textarea
                      id={`${instrumentSelectId}-popup-msg`}
                      rows={2}
                      placeholder="Preferred timings, experience level, or questions..."
                      className={cn(
                        "w-full rounded-[10px] border bg-beige px-3 py-2 font-sans text-[0.8125rem] border-tan/45 text-deep-navy placeholder:text-muted/85 focus:bg-surface-elevated focus:border-tan focus:outline-none focus:ring-2 focus:ring-tan/25",
                        errors.message ? "border-error focus:border-error" : null,
                      )}
                      {...register("message")}
                    />
                    <FormError message={errors.message?.message} />
                  </div>
                </>
              ) : (
                <>
                  {/* 1. Name */}
                  <Input
                    label="Name"
                    type="text"
                    required
                    autoComplete="name"
                    placeholder="Your full name"
                    leftIcon={<User className="h-4 w-4" />}
                    error={errors.name?.message}
                    {...register("name")}
                  />

                  {/* 2. Phone & 3. Email */}
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <Input
                      label="Phone"
                      type="tel"
                      required
                      autoComplete="tel"
                      inputMode="tel"
                      placeholder="+91 98765 43210"
                      leftIcon={<Phone className="h-4 w-4" />}
                      error={errors.phone?.message}
                      {...register("phone")}
                    />

                    <Input
                      label="Email"
                      type="email"
                      required
                      autoComplete="email"
                      placeholder="you@example.com"
                      leftIcon={<Mail className="h-4 w-4" />}
                      error={errors.email?.message}
                      {...register("email")}
                    />
                  </div>

                  {/* 4. Instrument you want to learn */}
                  <div className="w-full">
                    <label
                      htmlFor={instrumentSelectId}
                      className="mb-1.5 block text-sm font-medium text-deep-navy"
                    >
                      Instrument you want to learn
                    </label>

                    <div className="relative flex items-center">
                      <select
                        id={instrumentSelectId}
                        required
                        disabled={isLoadingOptions || isSubmitting}
                        aria-invalid={Boolean(errors.instrument)}
                        aria-describedby={
                          errors.instrument ? instrumentErrorId : undefined
                        }
                        className={cn(
                          "w-full appearance-none rounded-[10px] border bg-surface-elevated px-3.5 py-2.5 pr-10 text-sm text-deep-navy transition-colors duration-200",
                          "border-sand focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/15",
                          "disabled:cursor-not-allowed disabled:bg-beige/60 disabled:opacity-65",
                          errors.instrument
                            ? "border-error focus:border-error focus:ring-error/15"
                            : null,
                        )}
                        {...register("instrument")}
                      >
                        <option value="">
                          {isLoadingOptions
                            ? "Loading instruments..."
                            : "Select an instrument"}
                        </option>
                        {resolvedOptions.map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>

                      <ChevronDown
                        aria-hidden="true"
                        className="pointer-events-none absolute right-3.5 h-4 w-4 text-brown"
                      />
                    </div>

                    {!isLoadingOptions && resolvedOptions.length === 1 ? (
                      <p className="mt-1.5 text-xs text-muted">
                        Select &ldquo;Other&rdquo; while class listings are
                        being updated.
                      </p>
                    ) : null}

                    <FormError
                      id={instrumentErrorId}
                      message={errors.instrument?.message}
                    />
                  </div>

                  {/* 5. Preferred (Offline / Online) */}
                  <fieldset
                    aria-required="true"
                    aria-invalid={Boolean(errors.preferred)}
                    aria-describedby={
                      errors.preferred ? preferredErrorId : undefined
                    }
                    className="w-full"
                  >
                    <legend className="mb-1.5 block text-sm font-medium text-deep-navy">
                      Preferred
                    </legend>

                    <div className="grid grid-cols-2 gap-3">
                      {PREFERRED_MODES.map((mode) => {
                        const isChecked = selectedPreferred === mode;
                        const labelText =
                          mode === "offline" ? "Offline" : "Online";

                        return (
                          <label
                            key={mode}
                            className={cn(
                              "relative flex cursor-pointer items-center justify-center rounded-[10px] border px-4 py-2.5 text-sm font-medium transition-all duration-200 select-none",
                              "focus-within:ring-2 focus-within:ring-navy/20",
                              isChecked
                                ? "border-navy bg-navy text-cream shadow-soft"
                                : "border-sand bg-surface-elevated text-deep-navy hover:border-brown/50 hover:bg-beige/50",
                            )}
                          >
                            <input
                              type="radio"
                              value={mode}
                              className="sr-only"
                              {...register("preferred")}
                            />
                            <span>{labelText}</span>
                          </label>
                        );
                      })}
                    </div>

                    <FormError
                      id={preferredErrorId}
                      message={errors.preferred?.message}
                    />
                  </fieldset>

                  {/* 6. Location */}
                  <Input
                    label="Location"
                    type="text"
                    required
                    autoComplete="address-level2"
                    placeholder="City or area"
                    leftIcon={<MapPin className="h-4 w-4" />}
                    error={errors.location?.message}
                    {...register("location")}
                  />

                  {/* 7. Additional Message (Optional) */}
                  <div className="w-full">
                    <label
                      htmlFor={`${instrumentSelectId}-section-msg`}
                      className="mb-1.5 block text-sm font-medium text-deep-navy"
                    >
                      Additional Message{" "}
                      <span className="font-normal text-muted">(Optional)</span>
                    </label>
                    <textarea
                      id={`${instrumentSelectId}-section-msg`}
                      rows={3}
                      placeholder="Share your skill level, preferred timings, or any questions for our instructors..."
                      className={cn(
                        "w-full rounded-[10px] border bg-surface-elevated px-3.5 py-2.5 text-sm text-deep-navy placeholder:text-muted/85 transition-colors duration-200",
                        "border-sand focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/15",
                        errors.message
                          ? "border-error focus:border-error focus:ring-error/15"
                          : null,
                      )}
                      {...register("message")}
                    />
                    <FormError message={errors.message?.message} />
                  </div>
                </>
              )}

              {submitError ? (
                <div className="rounded-[10px] border border-error/30 bg-error/5 px-3.5 py-2.5">
                  <FormError message={submitError} className="mt-0" />
                </div>
              ) : null}

              <Button
                type="submit"
                variant="primary"
                size={isPopup ? "md" : "lg"}
                isLoading={isSubmitting}
                disabled={isSubmitting}
                className={cn(
                  "w-full",
                  isPopup
                    ? "mt-1 h-11 text-xs font-semibold uppercase tracking-[0.14em]"
                    : null,
                )}
              >
                {isPopup ? "Book Your Free Demo Class" : "Send Enquiry"}
              </Button>
            </motion.form>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}
