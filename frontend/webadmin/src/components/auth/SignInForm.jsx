"use client";

import { useState } from "react";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function SignInForm() {
  const [showPassword, setShowPassword] = useState(false);
  const [notice, setNotice] = useState("");

  const handleSubmit = (event) => {
    event.preventDefault();
    setNotice(
      "Sign-in is not connected.",
    );
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <label htmlFor="admin-id" className="text-xs font-semibold tracking-wide text-foreground">
          ADMIN ID
        </label>
        <Input
          id="admin-id"
          name="adminId"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="Enter your Admin ID"
          className="h-10 bg-background"
          required
        />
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
            placeholder="Enter your password"
            className="h-10 bg-background pr-11"
            required
          />
          <button
            type="button"
            onClick={() => setShowPassword((visible) => !visible)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-md text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {notice && (
        <p
          role="status"
          className="rounded-md border border-warning/30 bg-warning/5 px-3 py-2.5 text-sm leading-5 text-warning"
        >
          {notice}
        </p>
      )}

      <Button type="submit" className="h-10 w-full justify-between px-4 text-sm font-semibold">
        <span className="flex-1">Sign in</span>
        <ArrowRight className="h-4 w-4" />
      </Button>
    </form>
  );
}
