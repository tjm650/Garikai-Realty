"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAsyncData, useDataInvalidator } from "@/hooks/use-async-data";
import { toast } from "sonner";
import PageHeader from "@/components/ui-extras/PageHeader";
import PropertyForm from "@/components/properties/PropertyForm";
import { Button } from "@/components/ui/button";
import { createProperty, listProperties } from "@/services/properties";
import { listProviders } from "@/services/providers";
import { recordAudit } from "@/services/administration";
import { useAdminSession } from "@/lib/useAdminSession";


export default function AddPropertyPage() {
  const router = useRouter();
  const queryClient = useDataInvalidator();
  const session = useAdminSession();
  const [submitting, setSubmitting] = useState(false);

  const providersQuery = useAsyncData({ queryKey: ["providers"], queryFn: listProviders });
  const providers = providersQuery.data || [];

  const handleSubmit = async (values) => {
    setSubmitting(true);
    try {
      const created = await createProperty(values);
      await recordAudit({
        adminName: session.displayName,
        adminEmail: session.adminEmail,
        action: "Created property",
        module: "Property Management",
        recordRef: values.name,
      });
      await queryClient.invalidateQueries({ queryKey: ["properties"] });
      toast.success("Property created as unverified.");
      router.push(`/properties/${created.id}`);
    } catch (error) {
      toast.error(error?.message || "The property could not be created.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Add Property"
        description="Create a property record for a provider. New properties are unverified until the Admin team reviews them."
      />

      {providersQuery.isLoading ? (
        <div className="h-32" />
      ) : providers.length === 0 ? (
        <div className="max-w-xl rounded-xl border border-border bg-card p-6">
          <p className="font-heading text-sm font-semibold">A provider is required first</p>
          <p className="mt-1 text-[13px] text-muted-foreground">
            Properties belong to a provider record. Create the provider before adding their property.
          </p>
          <Button asChild className="mt-4" size="sm">
            <Link href="/providers/new">Add Provider</Link>
          </Button>
        </div>
      ) : (
        <div className="max-w-3xl rounded-xl border border-border bg-card p-5 shadow-sm">
          <PropertyForm providers={providers} onSubmit={handleSubmit} submitting={submitting} submitLabel="Create property" />
        </div>
      )}
    </>
  );
}