"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useParams } from "next/navigation";
import { useAsyncData, useDataInvalidator } from "@/hooks/use-async-data";
import { Loader2, Mail, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/ui-extras/PageHeader";
import StatusBadge from "@/components/ui-extras/StatusBadge";
import EmptyState from "@/components/ui-extras/EmptyState";
import ConfirmDialog from "@/components/ui-extras/ConfirmDialog";
import ProviderDetails from "@/components/providers/ProviderDetails";
import ProviderForm from "@/components/providers/ProviderForm";
import EmailComposer from "@/components/email/EmailComposer";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { getProvider, updateProvider, setProviderVerification, deleteProvider, providerDisplayName } from "@/services/providers";
import { listPropertiesByProvider } from "@/services/properties";
import { listMembershipRecordsByProvider, listMembershipPackages } from "@/services/memberships";
import { listMarketingRequests, listCampaignsByProvider } from "@/services/marketing";
import { listEmailsByRelated } from "@/services/emails";
import { recordAudit } from "@/services/administration";
import { useAdminSession } from "@/lib/useAdminSession";


export default function ProviderDetailPage() {
  const { providerId } = useParams();
  const router = useRouter();
  const queryClient = useDataInvalidator();
  const session = useAdminSession();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [confirmUnverify, setConfirmUnverify] = useState(false);
  const [composing, setComposing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const providerQuery = useAsyncData({ queryKey: ["provider", providerId], queryFn: () => getProvider(providerId) });
  const propertiesQuery = useAsyncData({
    queryKey: ["properties", "provider", providerId],
    queryFn: () => listPropertiesByProvider(providerId),
  });
  const recordsQuery = useAsyncData({
    queryKey: ["membership-records", "provider", providerId],
    queryFn: () => listMembershipRecordsByProvider(providerId),
  });
  const packagesQuery = useAsyncData({ queryKey: ["membership-packages"], queryFn: listMembershipPackages });
  const requestsQuery = useAsyncData({ queryKey: ["marketing-requests"], queryFn: listMarketingRequests });
  const campaignsQuery = useAsyncData({
    queryKey: ["campaigns", "provider", providerId],
    queryFn: () => listCampaignsByProvider(providerId),
  });
  const emailsQuery = useAsyncData({
    queryKey: ["emails", "provider", providerId],
    queryFn: () => listEmailsByRelated(providerId),
  });

  const provider = providerQuery.data;

  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["provider", providerId] }),
      queryClient.invalidateQueries({ queryKey: ["providers"] }),
    ]);
  };

  const handleVerify = async () => {
    const nextValue = !provider.verified;
    setVerifying(true);
    try {
      await setProviderVerification({
        id: provider.id,
        verified: nextValue,
        adminName: session.displayName,
        notes: provider.verification_notes,
      });
      await recordAudit({
        adminName: session.displayName,
        adminEmail: session.adminEmail,
        action: nextValue ? "Verified provider" : "Removed provider verification",
        module: "Provider Management",
        recordRef: providerDisplayName(provider),
      });
      await refresh();
      toast.success(nextValue ? "Provider verified." : "Provider verification removed.");
    } catch (error) {
      toast.error(error?.message || "The verification state could not be updated.");
    } finally {
      setVerifying(false);
      setConfirmUnverify(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`Permanently delete provider "${providerDisplayName(provider)}"? Linked records may also be affected.`)) return;
    setDeleting(true);
    try {
      await deleteProvider(provider.id);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["providers"] }),
        queryClient.invalidateQueries({ queryKey: ["properties"] }),
      ]);
      toast.success("Provider deleted.");
      router.push("/providers");
    } catch (error) {
      toast.error(error?.message || "The provider could not be deleted.");
    } finally {
      setDeleting(false);
    }
  };

  const handleSave = async (values) => {
    setSaving(true);
    try {
      await updateProvider(provider.id, values);
      await recordAudit({
        adminName: session.displayName,
        adminEmail: session.adminEmail,
        action: "Updated provider",
        module: "Provider Management",
        recordRef: providerDisplayName(provider),
      });
      await refresh();
      setEditing(false);
      toast.success("Provider updated.");
    } catch (error) {
      toast.error(error?.message || "The provider could not be updated.");
    } finally {
      setSaving(false);
    }
  };

  if (providerQuery.isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (providerQuery.isError || !provider) {
    return (
      <EmptyState
        title="Provider record not available"
        description="The record may have been removed, or you may not have access to it."
        action={
          <Button size="sm" onClick={() => router.push("/providers")}>
            Back to all providers
          </Button>
        }
      />
    );
  }

  return (
    <>
      <PageHeader
        title={providerDisplayName(provider)}
        description={`${provider.email || "No email saved"} · ${provider.phone_number}`}
        meta={<div className="mt-2"><StatusBadge value={provider.verified ? "verified" : "unverified"} /></div>}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
              <Pencil className="mr-2 h-4 w-4" /> Edit
            </Button>
            <Button variant="destructive" size="sm" onClick={handleDelete} disabled={deleting}>
              {deleting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />} Delete provider
            </Button>
            <Button variant="outline" size="sm" onClick={() => setComposing(true)} disabled={!provider.email}>
              <Mail className="mr-2 h-4 w-4" /> Compose email
            </Button>
            <Button
              size="sm"
              variant={provider.verified ? "outline" : "default"}
              onClick={() => (provider.verified ? setConfirmUnverify(true) : handleVerify())}
              disabled={verifying}
            >
              {verifying ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              {provider.verified ? "Remove verification" : "Verify provider"}
            </Button>
          </>
        }
      />

      <ProviderDetails
        provider={provider}
        properties={propertiesQuery.data || []}
        membershipRecords={recordsQuery.data || []}
        packages={packagesQuery.data || []}
        requests={(requestsQuery.data || []).filter((request) => request.provider_id === provider.id)}
        campaigns={campaignsQuery.data || []}
        emails={emailsQuery.data || []}
        onVerify={handleVerify}
        verifying={verifying}
        onEmail={() => setComposing(true)}
      />

      <Dialog open={editing} onOpenChange={setEditing}>
        <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit provider</DialogTitle>
          </DialogHeader>
          <ProviderForm
            initial={provider}
            onSubmit={handleSave}
            submitting={saving}
            submitLabel="Save changes"
          />
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirmUnverify}
        onOpenChange={setConfirmUnverify}
        title="Remove provider verification?"
        description="The provider will return to the Unverified state until the Admin team reviews the record again."
        confirmLabel="Remove verification"
        destructive
        onConfirm={handleVerify}
      />

      <EmailComposer
        open={composing}
        onOpenChange={setComposing}
        recipientName={providerDisplayName(provider)}
        recipientEmail={provider.email}
        defaultSubject="Garikai Realty — Provider correspondence"
        relatedType="provider"
        relatedId={provider.id}
        onSent={() => queryClient.invalidateQueries({ queryKey: ["emails", "provider", providerId] })}
      />
    </>
  );
}