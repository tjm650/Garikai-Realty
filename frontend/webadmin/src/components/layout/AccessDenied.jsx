import { ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AccessDenied({ email, onSignOut }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-8 text-center shadow-sm">
        <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-warning/10">
          <ShieldAlert className="h-6 w-6 text-warning" />
        </span>
        <h1 className="font-heading text-lg font-bold text-foreground">Administration access required</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {email ? `${email} is` : "This account is"} signed in but is not part of the Garikai Realty Admin team.
          Ask the platform owner to grant administration access, or sign in with an administrator account.
        </p>
        <Button className="mt-6 w-full" onClick={onSignOut}>
          Sign out
        </Button>
      </div>
    </div>
  );
}