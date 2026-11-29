"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "framer-motion";
import { ArrowRight, Mail, Music, Sparkles, User } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import {
  Button,
  Checkbox,
  Eyebrow,
  FormError,
  Input,
  LoadingSpinner,
  PasswordInput,
  SectionHeading,
} from "@/components/ui";

const demoSchema = z.object({
  fullName: z.string().min(2, "Please enter at least 2 characters."),
  email: z.string().email("Please enter a valid email address."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters long."),
  termsAccepted: z.boolean().refine((val) => val, {
    message: "Please accept the academy terms to continue.",
  }),
});

type DemoFormValues = z.infer<typeof demoSchema>;

export function DevKitShowcase() {
  const [isSimulatingSubmit, setIsSimulatingSubmit] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<DemoFormValues>({
    resolver: zodResolver(demoSchema),
    defaultValues: {
      fullName: "",
      email: "",
      password: "",
      termsAccepted: false,
    },
  });

  const onSubmit = async (values: DemoFormValues) => {
    setIsSimulatingSubmit(true);
    await new Promise((resolve) => setTimeout(resolve, 650));
    setIsSimulatingSubmit(false);
    toast.success(`Validated form for ${values.fullName}`, {
      description: "React Hook Form + Zod + Sonner are wired correctly.",
    });
  };

  return (
    <div className="space-y-14">
      {/* Buttons */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: "easeOut" }}
        className="surface-card p-6 sm:p-8"
      >
        <SectionHeading
          eyebrow="Interactive Controls"
          title="Buttons & Loading States"
          description="Pill-radius (999px) buttons with Framer Motion micro-interactions, accessible focus rings, and integrated spinners."
          as="h3"
        />

        <div className="mt-8 space-y-6">
          <div>
            <p className="mb-3 text-xs font-medium uppercase tracking-wider text-brown">
              Variants
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="primary">Primary Action</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="outline">Outline</Button>
              <Button variant="ghost">Ghost</Button>
            </div>
          </div>

          <div>
            <p className="mb-3 text-xs font-medium uppercase tracking-wider text-brown">
              Sizes, Icons & States
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Button size="sm" leftIcon={<Music className="h-3.5 w-3.5" />}>
                Small
              </Button>
              <Button size="md" rightIcon={<ArrowRight className="h-4 w-4" />}>
                Medium
              </Button>
              <Button size="lg" leftIcon={<Sparkles className="h-4 w-4" />}>
                Large CTA
              </Button>
              <Button isLoading>Saving...</Button>
              <Button disabled>Disabled</Button>
            </div>
          </div>

          <div>
            <p className="mb-3 text-xs font-medium uppercase tracking-wider text-brown">
              Standalone Loading Spinners
            </p>
            <div className="flex items-center gap-6 text-navy">
              <div className="flex items-center gap-2 text-xs text-muted">
                <LoadingSpinner size="sm" />
                <span>sm</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-muted">
                <LoadingSpinner size="md" />
                <span>md</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-muted">
                <LoadingSpinner size="lg" />
                <span>lg</span>
              </div>
            </div>
          </div>
        </div>
      </motion.section>

      {/* Form Controls with RHF + Zod */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.05, ease: "easeOut" }}
        className="surface-card p-6 sm:p-8"
      >
        <SectionHeading
          eyebrow="Form System"
          title="Inputs, Validation & Toasts"
          description="10px-radius inputs backed by React Hook Form, Zod validation, accessible FormError messages, and Sonner notifications."
          as="h3"
        />

        <div className="mt-8 grid gap-10 lg:grid-cols-2">
          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="space-y-5"
          >
            <Input
              label="Student Full Name"
              placeholder="Clara Schumann"
              leftIcon={<User className="h-4 w-4" />}
              error={errors.fullName?.message}
              {...register("fullName")}
            />

            <Input
              label="Email Address"
              type="email"
              placeholder="clara@academy.example"
              hint="Used for audition schedules and lesson reminders."
              leftIcon={<Mail className="h-4 w-4" />}
              error={errors.email?.message}
              {...register("email")}
            />

            <PasswordInput
              label="Passphrase"
              placeholder="Enter at least 8 characters"
              error={errors.password?.message}
              {...register("password")}
            />

            <Checkbox
              label="Agree to studio guidelines"
              description="Confirms receipt of rehearsal room etiquette and cancellation policy."
              error={errors.termsAccepted?.message}
              {...register("termsAccepted")}
            />

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button type="submit" isLoading={isSimulatingSubmit}>
                Validate & Submit
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => reset()}
              >
                Reset Form
              </Button>
            </div>
          </form>

          <div className="flex flex-col justify-between gap-6 rounded-[14px] border border-sand bg-beige/45 p-6">
            <div className="space-y-4">
              <Eyebrow>Static Field States</Eyebrow>
              <Input
                label="Disabled Input"
                value="Steinway Studio B"
                disabled
                readOnly
              />
              <div>
                <p className="text-sm font-medium text-deep-navy">
                  Standalone FormError
                </p>
                <FormError message="Selected time slot is no longer available." />
              </div>
            </div>

            <div className="space-y-3 border-t border-sand pt-5">
              <Eyebrow>ToastProvider Triggers</Eyebrow>
              <div className="flex flex-wrap gap-2.5">
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() =>
                    toast.success("Lesson request received", {
                      description: "Our faculty advisor will reply within 24 hours.",
                    })
                  }
                >
                  Success Toast
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    toast.error("Unable to save changes", {
                      description: "Please verify your details and try again.",
                    })
                  }
                >
                  Error Toast
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    toast("Rehearsal room updated", {
                      description: "Grand Studio A is reserved at 5:00 PM.",
                    })
                  }
                >
                  Neutral Toast
                </Button>
              </div>
            </div>
          </div>
        </div>
      </motion.section>
    </div>
  );
}
