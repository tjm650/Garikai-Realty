"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useDataInvalidator } from "@/hooks/use-async-data";
import { toast } from "sonner";
import PageHeader from "@/components/ui-extras/PageHeader";
import ProviderForm from "@/components/providers/ProviderForm";
import { createProvider, providerDisplayName } from "@/services/providers";
import { recordAudit } from "@/services/administration";
import { useAdminSession } from "@/lib/useAdminSession";


export default function AddProviderPage() {
  const router = useRouter();
  const queryClient = useDataInvalidator();
  const session = useAdminSession();
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (values) => {
    setSubmitting(true);
    try {
      const created = await createProvider(values);
      await recordAudit({
        adminName: session.displayName,
        adminEmail: session.adminEmail,
        action: "Created provider",
        module: "Provider Management",
        recordRef: providerDisplayName(created),
        details: `Provider record created as Unverified (${values.phone_number}).`,
      });
      await queryClient.invalidateQueries({ queryKey: ["providers"] });
      toast.success("Provider created as Unverified.");
      router.push(`/providers/${created.id}`);
    } catch (error) {
      toast.error(error?.message || "The provider could not be created.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Add Provider"
        description="Create a provider account. New providers default to Unverified until the Admin team completes the manual review."
      />
      <div className="max-w-3xl rounded-xl border border-border bg-card p-5 shadow-sm">
        <ProviderForm onSubmit={handleSubmit} submitting={submitting} submitLabel="Create provider" />
      </div>
    </>
  );
}