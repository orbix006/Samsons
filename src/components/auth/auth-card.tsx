"use client";

import { useId, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { AcademyLogo } from "@/components/auth/academy-logo";
import { LoginForm } from "@/components/auth/login-form";
import { SignupForm } from "@/components/auth/signup-form";
import { Eyebrow } from "@/components/ui";
import { cn } from "@/lib/utils/cn";

export type AuthTab = "login" | "signup";

const TABS: Array<{ id: AuthTab; label: string }> = [
  { id: "login", label: "Log In" },
  { id: "signup", label: "Sign Up" },
];

export interface AuthCardProps {
  variant?: "standalone" | "modal";
  initialTab?: AuthTab;
  headingAs?: "h1" | "h2";
  headingId?: string;
  descriptionId?: string;
  onAuthSuccess?: () => void;
}

export function AuthCard({
  variant = "standalone",
  initialTab = "login",
  headingAs,
  headingId,
  descriptionId,
  onAuthSuccess,
}: AuthCardProps = {}) {
  const [activeTab, setActiveTab] = useState<AuthTab>(initialTab);
  const prefersReducedMotion = useReducedMotion();
  const tabGroupId = useId();

  const isLogin = activeTab === "login";
  const isModal = variant === "modal";
  const HeadingTag = headingAs ?? (isModal ? "h2" : "h1");

  const cardBody = (
    <div className={cn(isModal ? null : "surface-card p-6 sm:p-8")}>
      <div
        className={cn(
          "mb-6",
          isModal ? "px-6 pt-1 text-center sm:px-8" : null,
        )}
      >
        {isModal ? (
          <div className="mb-3.5 flex justify-center">
            <AcademyLogo
              tone="auto"
              variant="compact"
              asLink={false}
              imageClassName="h-[22px] w-auto sm:h-6"
            />
          </div>
        ) : null}
        <div className={cn(isModal ? "flex justify-center" : null)}>
          <Eyebrow>{isLogin ? "Member Access" : "Begin Your Study"}</Eyebrow>
        </div>
        <HeadingTag
          id={headingId}
          className="mt-2 font-serif text-3xl font-semibold tracking-tight text-deep-navy"
        >
          {isLogin ? "Welcome Back" : "Create Your Account"}
        </HeadingTag>
        <p id={descriptionId} className="mt-1.5 text-sm text-muted">
          {isLogin
            ? "Sign in to access your lessons, studio schedule, and academy updates."
            : "Join our music academy to manage classes and studio sessions."}
        </p>
      </div>

      {/* Login / Sign Up Tabs */}
      <div
        role="tablist"
        aria-label="Authentication mode"
        className="mb-6 grid grid-cols-2 rounded-[999px] border border-sand bg-beige/70 p-1"
      >
        {TABS.map((tab) => {
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={`auth-panel-${tabGroupId}-${tab.id}`}
              id={`auth-tab-${tabGroupId}-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "relative z-10 rounded-[999px] px-4 py-2 text-sm font-medium transition-colors duration-200 cursor-pointer",
                isSelected
                  ? "text-cream"
                  : "text-dark-brown hover:text-deep-navy",
              )}
            >
              {isSelected ? (
                <motion.span
                  layoutId={`auth-tab-pill-${tabGroupId}`}
                  transition={
                    prefersReducedMotion
                      ? { duration: 0 }
                      : { type: "spring", stiffness: 380, damping: 32 }
                  }
                  className="absolute inset-0 -z-10 rounded-[999px] bg-navy shadow-soft"
                />
              ) : null}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Form Panel */}
      <AnimatePresence mode="wait" initial={false}>
        {isLogin ? (
          <motion.div
            key="login"
            role="tabpanel"
            id={`auth-panel-${tabGroupId}-login`}
            aria-labelledby={`auth-tab-${tabGroupId}-login`}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
            transition={{
              duration: prefersReducedMotion ? 0 : 0.2,
              ease: "easeOut",
            }}
          >
            <LoginForm
              onSuccess={onAuthSuccess}
              onSwitchToSignup={() => setActiveTab("signup")}
            />
          </motion.div>
        ) : (
          <motion.div
            key="signup"
            role="tabpanel"
            id={`auth-panel-${tabGroupId}-signup`}
            aria-labelledby={`auth-tab-${tabGroupId}-signup`}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
            transition={{
              duration: prefersReducedMotion ? 0 : 0.2,
              ease: "easeOut",
            }}
          >
            <SignupForm
              onSuccessSwitchToLogin={() => setActiveTab("login")}
              onSuccess={onAuthSuccess}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  if (isModal) {
    return cardBody;
  }

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: prefersReducedMotion ? 0 : 0.4,
        ease: "easeOut",
      }}
      className="w-full max-w-md"
    >
      {cardBody}
    </motion.div>
  );
}
