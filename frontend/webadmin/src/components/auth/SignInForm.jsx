"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function SignInForm() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [showID, setShowID] = useState(false);
  const [notice, setNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;
    setNotice("");
    setSubmitting(true);

    const formData = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/auth/sign-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          adminId: formData.get("adminId"),
          password: formData.get("password"),
        }),
      });
      const payload = await response.json();
      if (!response.ok) {
        setNotice(payload.error || "Unable to sign in. Check your credentials and try again.");
        return;
      }
      router.replace("/dashboard");
      router.refresh();
    } catch {
      setNotice("Unable to connect. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <label htmlFor="admin-id" className="text-xs font-semibold tracking-wide text-foreground">
          ADMIN ID
        </label>

        <div className="relative">
        <Input
          id="admin-id"
          name="adminId"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="Admin ID"
          className="h-10 bg-background"
          type={showID ? "text": "password"}
          required
          disabled={submitting}
        />
           <button
            type="button"
            onClick={() => setShowID((visible) => !visible)}
            aria-label={showID ? "Hide ID" : "Show ID"}
            aria-pressed={showID}
            disabled={submitting}
            className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-md text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {showID ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>

          </div>
      </div>

      <div className="space-y-2">
        <label htmlFor="admin-password" className="text-xs font-semibold tracking-wide text-foreground">
          Password
        </label>
        <div className="relative">
          <Input
            id="admin-password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Password"
            className="h-10 bg-background pr-11"
            required
            disabled={submitting}
          />
          <button
            type="button"
            onClick={() => setShowPassword((visible) => !visible)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            disabled={submitting}
            className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-md text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {notice && (
        <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2.5 text-sm leading-5 text-destructive">
          {notice}
        </p>
      )}

      <Button type="submit" disabled={submitting} className="h-10 w-full justify-between px-4 text-sm font-semibold">
        <span className="flex-1">{submitting ? "Signing in..." : "Sign in"}</span>
        {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
      </Button>
    </form>
  );
}
