"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Mail } from "lucide-react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button, FormError, Input, PasswordInput } from "@/components/ui";
import { signInAction } from "@/lib/auth/actions";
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
    const result = await signInAction(values);

    if (!result.ok) {
      setAuthError(result.error ?? "Incorrect email or password.");
      return;
    }

    toast.success(result.message ?? "Signed in successfully.");
    if (onSuccess) {
      onSuccess();
    } else {
      router.push("/");
    }
    router.refresh();
  };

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

      <PasswordInput
        label="Password"
        required
        autoComplete="current-password"
        placeholder="Enter your password"
        error={errors.password?.message}
        {...register("password")}
      />

      {authError ? (
        <div className="rounded-[10px] border border-error/30 bg-error/5 px-3.5 py-2.5">
          <FormError message={authError} className="mt-0" />
        </div>
      ) : null}

      <Button
        type="submit"
        size="lg"
        isLoading={isSubmitting}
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
            className="font-semibold text-navy underline decoration-tan/60 underline-offset-4 transition-colors hover:text-brown cursor-pointer"
          >
            Create an account
          </button>
        </p>
      ) : null}
    </form>
  );
}
