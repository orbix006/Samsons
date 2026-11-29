"use client";

import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Mail, User } from "lucide-react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { Button, FormError, Input, PasswordInput } from "@/components/ui";
import { signUpAction } from "@/lib/auth/actions";
import {
  evaluatePasswordStrength,
  signupSchema,
  type SignupFormValues,
} from "@/lib/schemas/auth";
import { cn } from "@/lib/utils/cn";

const STRENGTH_BAR_COLORS: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: "bg-sand",
  1: "bg-error",
  2: "bg-tan",
  3: "bg-brown",
  4: "bg-success",
};

const STRENGTH_TEXT_COLORS: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: "text-muted",
  1: "text-error",
  2: "text-brown",
  3: "text-navy",
  4: "text-success",
};

export interface SignupFormProps {
  onSuccessSwitchToLogin?: () => void;
  onSuccess?: () => void;
}

export function SignupForm({
  onSuccessSwitchToLogin,
  onSuccess,
}: SignupFormProps) {
  const router = useRouter();
  const [authError, setAuthError] = useState<string | undefined>();

  const {
    register,
    handleSubmit,
    control,
    trigger,
    reset,
    formState: { errors, isSubmitting, dirtyFields },
  } = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    mode: "onChange",
    reValidateMode: "onChange",
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  const passwordValue = useWatch({ control, name: "password" }) ?? "";
  const confirmPasswordValue =
    useWatch({ control, name: "confirmPassword" }) ?? "";

  useEffect(() => {
    if (dirtyFields.confirmPassword || confirmPasswordValue.length > 0) {
      void trigger("confirmPassword");
    }
  }, [passwordValue, confirmPasswordValue, dirtyFields.confirmPassword, trigger]);

  const strength = evaluatePasswordStrength(passwordValue);
  const liveMismatchError =
    confirmPasswordValue.length > 0 && passwordValue !== confirmPasswordValue
      ? "Passwords do not match."
      : errors.confirmPassword?.message;

  const onSubmit = async (values: SignupFormValues) => {
    setAuthError(undefined);
    const result = await signUpAction(values);

    if (!result.ok) {
      setAuthError(
        result.error ?? "Unable to create account. Please try again.",
      );
      return;
    }

    toast.success(result.message ?? "Account created successfully.");
    reset();

    if (result.requiresEmailConfirmation) {
      onSuccessSwitchToLogin?.();
    } else {
      if (onSuccess) {
        onSuccess();
      } else {
        router.push("/");
      }
      router.refresh();
    }
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      aria-busy={isSubmitting || undefined}
      className="space-y-4"
    >
      <Input
        label="Name"
        type="text"
        required
        autoComplete="name"
        placeholder="Clara Schumann"
        leftIcon={<User className="h-4 w-4" />}
        error={errors.name?.message}
        {...register("name")}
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

      <div className="space-y-2.5">
        <PasswordInput
          label="Password"
          required
          autoComplete="new-password"
          placeholder="Minimum 8 characters"
          error={errors.password?.message}
          {...register("password")}
        />

        {/* Live Password Strength Indicator */}
        <div
          aria-live="polite"
          className="rounded-[10px] border border-sand/80 bg-beige/40 px-3.5 py-2.5"
        >
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-dark-brown">
              Password strength
            </span>
            <span
              className={cn(
                "font-medium",
                STRENGTH_TEXT_COLORS[strength.score],
              )}
            >
              {strength.label}
            </span>
          </div>

          <div className="mt-2 grid grid-cols-4 gap-1.5">
            {[1, 2, 3, 4].map((segment) => (
              <span
                key={segment}
                className={cn(
                  "h-1.5 rounded-full transition-colors duration-200",
                  strength.score >= segment
                    ? STRENGTH_BAR_COLORS[strength.score]
                    : "bg-sand/80",
                )}
              />
            ))}
          </div>

          <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted">
            <li
              className={cn(
                "inline-flex items-center gap-1 transition-colors",
                strength.checks.minLength ? "text-success font-medium" : null,
              )}
            >
              <Check aria-hidden="true" className="h-3 w-3" />
              <span>8+ characters</span>
            </li>
            <li
              className={cn(
                "inline-flex items-center gap-1 transition-colors",
                strength.checks.hasLetter ? "text-success font-medium" : null,
              )}
            >
              <Check aria-hidden="true" className="h-3 w-3" />
              <span>One letter</span>
            </li>
            <li
              className={cn(
                "inline-flex items-center gap-1 transition-colors",
                strength.checks.hasNumber ? "text-success font-medium" : null,
              )}
            >
              <Check aria-hidden="true" className="h-3 w-3" />
              <span>One number</span>
            </li>
          </ul>
        </div>
      </div>

      <PasswordInput
        label="Confirm Password"
        required
        autoComplete="new-password"
        placeholder="Re-enter your password"
        error={liveMismatchError}
        {...register("confirmPassword")}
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
        Create Account
      </Button>
    </form>
  );
}
