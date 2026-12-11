"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Mail } from "lucide-react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button, FormError, Input, PasswordInput } from "@/components/ui";
import {
  requestPasswordResetAction,
  signInAction,
} from "@/lib/auth/actions";
import { siteConfig } from "@/lib/config/site";
import { loginSchema, type LoginFormValues } from "@/lib/schemas/auth";

export interface LoginFormProps {
  onSuccess?: () => void;
  onSwitchToSignup?: () => void;
}

export function LoginForm({
  onSuccess,
  onSwitchToSignup,
}: LoginFormProps = {}) {
  const router = useRouter();
  const [authError, setAuthError] = useState<string | undefined>();
  const [resetMode, setResetMode] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetSubmitting, setResetSubmitting] = useState(false);
  const [resetFeedback, setResetFeedback] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setAuthError(undefined);
    try {
      const result = await signInAction(values);

      if (!result.ok) {
        setAuthError(
          result.error ??
            "Unable to complete sign-in. Please check your credentials and try again.",
        );
        return;
      }

      toast.success(result.message ?? "Signed in successfully.");
      if (onSuccess) {
        onSuccess();
      } else {
        router.push(
          result.isAdmin ? siteConfig.routes.admin : siteConfig.routes.home,
        );
      }
      router.refresh();
    } catch {
      setAuthError(
        "Unable to connect. Please check your internet connection and try again.",
      );
    }
  };

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(undefined);
    setResetFeedback(null);
    setResetSubmitting(true);
    try {
      const res = await requestPasswordResetAction(resetEmail);
      if (!res.ok) {
        setAuthError(res.error ?? "Unable to send password reset email.");
        return;
      }
      const msg =
        res.message ??
        "If an account matches that email, a password reset link has been sent.";
      setResetFeedback(msg);
      toast.success(msg);
    } catch {
      setAuthError(
        "Unable to connect. Please check your internet connection and try again.",
      );
    } finally {
      setResetSubmitting(false);
    }
  };

  if (resetMode) {
    return (
      <form onSubmit={handlePasswordReset} noValidate className="space-y-4">
        <Input
          label="Account Email"
          type="email"
          required
          autoComplete="email"
          value={resetEmail}
          onChange={(e) => setResetEmail(e.target.value)}
          placeholder="you@example.com"
          leftIcon={<Mail className="h-4 w-4" />}
        />

        {authError ? (
          <div className="rounded-[10px] border border-error/30 bg-error/5 px-3.5 py-2.5">
            <FormError message={authError} className="mt-0" />
          </div>
        ) : null}

        {resetFeedback ? (
          <div
            role="status"
            className="rounded-[10px] border border-success/35 bg-success/10 px-3.5 py-2.5 text-xs text-deep-navy"
          >
            {resetFeedback}
          </div>
        ) : null}

        <Button
          type="submit"
          size="lg"
          isLoading={resetSubmitting}
          disabled={resetSubmitting}
          className="w-full"
        >
          Send Reset Link
        </Button>

        <p className="text-center text-xs text-muted">
          Remembered your password?{" "}
          <button
            type="button"
            onClick={() => {
              setResetMode(false);
              setAuthError(undefined);
              setResetFeedback(null);
            }}
            className="cursor-pointer font-semibold text-navy underline-offset-4 hover:underline"
          >
            Back to Log In
          </button>
        </p>
      </form>
    );
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      aria-busy={isSubmitting || undefined}
      className="space-y-5"
    >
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

      <div className="space-y-1.5">
        <PasswordInput
          label="Password"
          required
          autoComplete="current-password"
          placeholder="Enter your password"
          error={errors.password?.message}
          {...register("password")}
        />
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => {
              setAuthError(undefined);
              setResetMode(true);
            }}
            className="cursor-pointer text-xs font-medium text-brown underline-offset-4 hover:text-deep-navy hover:underline"
          >
            Forgot password?
          </button>
        </div>
      </div>

      {authError ? (
        <div className="rounded-[10px] border border-error/30 bg-error/5 px-3.5 py-2.5">
          <FormError message={authError} className="mt-0" />
        </div>
      ) : null}

      <Button
        type="submit"
        size="lg"
        isLoading={isSubmitting}
        disabled={isSubmitting}
        className="w-full"
      >
        Log In
      </Button>

      {onSwitchToSignup ? (
        <p className="text-center text-xs text-muted">
          New to Samson Music Academy?{" "}
          <button
            type="button"
            onClick={onSwitchToSignup}
            className="cursor-pointer font-semibold text-navy underline-offset-4 hover:underline"
          >
            Create an account
          </button>
        </p>
      ) : null}
    </form>
  );
}
