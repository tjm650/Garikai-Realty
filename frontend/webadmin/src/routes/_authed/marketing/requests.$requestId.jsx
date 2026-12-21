"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useParams, useSearchParams } from "next/navigation";
import { useAsyncData, useDataInvalidator } from "@/hooks/use-async-data";
import { ExternalLink, Loader2, MapPin, Megaphone } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/ui-extras/PageHeader";
import StatusBadge, { humanize } from "@/components/ui-extras/StatusBadge";
import DetailRow from "@/components/ui-extras/DetailRow";
import EmptyState from "@/components/ui-extras/EmptyState";
import Field from "@/components/ui-extras/Field";
import CampaignForm from "@/components/marketing/CampaignForm";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Image } from "@/components/ui/image";
import {
  getMarketingRequest,
  updateMarketingRequest,
  listMarketingPackages,
  listCampaigns,
  createCampaign,
} from "@/services/marketing";
import { listProviders, providerDisplayName } from "@/services/providers";
import { listMembershipPackages } from "@/services/memberships";
import { listProperties } from "@/services/properties";
import { recordAudit } from "@/services/administration";
import { useAdminSession } from "@/lib/useAdminSession";
import { formatDate, isHttpUrl } from "@/lib/format";

const REQUEST_STATUSES = ["pending", "in_progress", "completed", "cancelled"];


export default function MarketingRequestDetailPage() {
  const { requestId } = useParams();
  const searchParams = useSearchParams();
  const requestSource = searchParams.get("source") === "membership" ? "membership" : "service";
  const router = useRouter();
  const queryClient = useDataInvalidator();
  const session = useAdminSession();
  const [status, setStatus] = useState(null);
  const [notes, setNotes] = useState(null);
  const [saving, setSaving] = useState(false);
  const [creatingCampaign, setCreatingCampaign] = useState(false);
  const [savingCampaign, setSavingCampaign] = useState(false);

  const requestQuery = useAsyncData({ queryKey: ["marketing-request", requestId], queryFn: () => getMarketingRequest(requestId, requestSource) });
  const providersQuery = useAsyncData({ queryKey: ["providers"], queryFn: listProviders });
  const propertiesQuery = useAsyncData({ queryKey: ["properties"], queryFn: listProperties });
  const packagesQuery = useAsyncData({ queryKey: ["marketing-packages"], queryFn: listMarketingPackages });
  const membershipPackagesQuery = useAsyncData({ queryKey: ["membership-packages"], queryFn: listMembershipPackages });
  const campaignsQuery = useAsyncData({ queryKey: ["campaigns"], queryFn: listCampaigns });

  const request = requestQuery.data;
  const providers = providersQuery.data || [];
  const properties = propertiesQuery.data || [];
  const packages = packagesQuery.data || [];
  const membershipPackages = membershipPackagesQuery.data || [];
  const provider = providers.find((p) => p.id === request?.provider_id);
  const property = properties.find((p) => p.id === request?.property_id);
  const packageRecord = request?.request_source === "membership"
    ? membershipPackages.find((p) => p.id === request?.package_id)
    : packages.find((p) => p.id === request?.package_id);
  const campaigns = request?.request_source === "service"
    ? (campaignsQuery.data || []).filter((campaign) => campaign.request_id === requestId || campaign.property_id === request?.property_id)
    : [];

  const currentStatus = status ?? request?.status ?? "pending";
  const currentNotes = notes ?? request?.notes ?? "";

  const saveRequest = async () => {
    setSaving(true);
    try {
      await updateMarketingRequest(request.id, { status: currentStatus }, request.request_source);
      await recordAudit({
        adminName: session.displayName,
        adminEmail: session.adminEmail,
        action: "Updated marketing request",
        module: "Marketing",
        recordRef: property?.name || request.id,
        details: `Status: ${currentStatus}`,
      });
      await queryClient.invalidateQueries({ queryKey: ["marketing-request", requestId] });
      await queryClient.invalidateQueries({ queryKey: ["marketing-requests"] });
      toast.success("Marketing request updated.");
    } catch (error) {
      toast.error(error?.message || "The request could not be updated.");
    } finally {
      setSaving(false);
    }
  };

  const handleCreateCampaign = async (values) => {
    setSavingCampaign(true);
    try {
      const created = await createCampaign({ ...values, request_id: requestId });
      await queryClient.invalidateQueries({ queryKey: ["campaigns"] });
      toast.success("Campaign created.");
      setCreatingCampaign(false);
      router.push(`/marketing/campaigns/${created.id}`);
    } catch (error) {
      toast.error(error?.message || "The campaign could not be created.");
    } finally {
      setSavingCampaign(false);
    }
  };

  if (requestQuery.isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (requestQuery.isError || !request) {
    return (
      <EmptyState
        title="Marketing request not available"
        description="The request may have been removed, or you may not have access to it."
        action={<Button size="sm" onClick={() => router.push("/marketing/requests")}>Back to requests</Button>}
      />
    );
  }

  const images = Array.isArray(property?.images) ? property.images.filter(Boolean) : [];

  return (
    <>
      <PageHeader
        title={`Marketing request ${request.id.slice(0, 6).toUpperCase()}`}
        description={`Received ${formatDate(request.request_date || request.created_date)}${request.source ? ` via ${request.source}` : ""}`}
        meta={<div className="mt-2"><StatusBadge value={request.status} /></div>}
        actions={request.request_source === "service" && request.property_id ? (
          <Button onClick={() => setCreatingCampaign(true)}>
            <Megaphone className="mr-2 h-4 w-4" /> Create campaign
          </Button>
        ) : null}
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <div className="rounded-xl border border-border bg-card p-5">
            <h3 className="mb-3 font-heading text-sm font-semibold">Provider information</h3>
            <dl className="grid grid-cols-2 gap-4">
              <DetailRow label="Provider name">
                {provider ? (
                  <Link href={`/providers/${provider.id}`} className="text-primary hover:underline">
                    {providerDisplayName(provider)}
                  </Link>
                ) : null}
              </DetailRow>
              <DetailRow label="Business name">{provider?.business_name}</DetailRow>
              <DetailRow label="Saved email address">{provider?.email}</DetailRow>
              <DetailRow label="Phone number">{provider?.phone_number}</DetailRow>
            </dl>
          </div>

          {request.request_source === "service" && <div className="rounded-xl border border-border bg-card p-5">
            <h3 className="mb-3 font-heading text-sm font-semibold">Intended property</h3>
            <dl className="grid grid-cols-2 gap-4">
              <DetailRow label="Property name">
                {property ? (
                  <Link href={`/properties/${property.id}`} className="text-primary hover:underline">
                    {property.name}
                  </Link>
                ) : null}
              </DetailRow>
              <DetailRow label="Property type">{property?.property_type}</DetailRow>
              <DetailRow label="Address">{[property?.house_number, property?.street, property?.suburb_name].filter(Boolean).join(", ")}</DetailRow>
              <DetailRow label="Verification">
                {property ? <StatusBadge value={property.verified ? "verified" : "unverified"} /> : null}
              </DetailRow>
            </dl>
            {property?.description && (
              <p className="mt-3 rounded-md bg-muted/50 p-3 text-[13px] text-foreground">{property.description}</p>
            )}
            {images.length > 0 && (
              <div className="mt-3 grid grid-cols-3 gap-2">
                {images.slice(0, 6).map((url) => (
                  <div key={url} className="relative aspect-[4/3] overflow-hidden rounded-md border border-border">
                    <Image src={url} alt={`${property.name} image`} className="h-full w-full object-cover" fittingType="fill" />
                  </div>
                ))}
              </div>
            )}
            {isHttpUrl(property?.location) && (
              <a
                href={property.location}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-medium text-primary hover:underline"
              >
                <MapPin className="h-4 w-4" /> Google Maps location <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>}

          <div className="rounded-xl border border-border bg-card p-5">
            <h3 className="mb-3 font-heading text-sm font-semibold">{request.request_source === "membership" ? "Membership request details" : "Marketing package information"}</h3>
            <dl className="grid grid-cols-2 gap-4">
              <DetailRow label="Requested package">{packageRecord?.package_name || "No package linked to this request"}</DetailRow>
              <DetailRow label="Package period">{packageRecord?.period || packageRecord?.membership_type}</DetailRow>
              <DetailRow label="Package description" className="col-span-2">{packageRecord?.package_description}</DetailRow>
            </dl>
            {(packageRecord?.benefits || packageRecord?.what_you_are_paying_for || packageRecord?.deliverables)?.length > 0 && (
              <ul className="mt-3 space-y-1">
                {(packageRecord.benefits || packageRecord.what_you_are_paying_for || packageRecord.deliverables).map((benefit) => (
                  <li key={benefit} className="flex items-start gap-2 text-[13px] text-foreground">
                    <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-brand-navy" /> {benefit}
                  </li>
                ))}
              </ul>
            )}
            {request.details && (
              <p className="mt-3 rounded-md bg-muted/50 p-3 text-[13px] text-foreground">{request.details}</p>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-xl border border-border bg-card p-5">
            <h3 className="mb-3 font-heading text-sm font-semibold">Request handling</h3>
            <div className="space-y-3">
              <Field label="Request status">
                <Select value={currentStatus} onValueChange={setStatus}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {REQUEST_STATUSES.map((option) => (
                      <SelectItem key={option} value={option}>{humanize(option)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Button className="w-full" onClick={saveRequest} disabled={saving}>
                {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save request
              </Button>
            </div>
          </div>

          {request.request_source === "service" && <div className="rounded-xl border border-border bg-card p-5">
            <h3 className="mb-3 font-heading text-sm font-semibold">Campaigns for this property</h3>
            {campaigns.length === 0 ? (
              <p className="text-[13px] text-muted-foreground">No campaigns have been created yet.</p>
            ) : (
              <ul className="space-y-2">
                {campaigns.map((campaign) => (
                  <li key={campaign.id} className="rounded-md border border-border px-3 py-2">
                    <Link
                      href={`/marketing/campaigns/${campaign.id}`}
                      className="text-[13px] font-medium text-primary hover:underline"
                    >
                      {campaign.campaign_name}
                    </Link>
                    <div className="mt-1 flex items-center gap-2">
                      <StatusBadge value={campaign.status} />
                      <span className="text-[11px] text-muted-foreground">{campaign.progress || 0}% complete</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>}
        </div>
      </div>

      {request.request_source === "service" && request.property_id && <Dialog open={creatingCampaign} onOpenChange={setCreatingCampaign}>
        <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create campaign for this request</DialogTitle>
            <DialogDescription>The provider, intended property and request are pre-filled.</DialogDescription>
          </DialogHeader>
          <CampaignForm
            initial={{
              provider_id: request.provider_id,
              property_id: request.property_id,
              request_id: request.id,
              package_id: request.package_id || "",
              campaign_name: `${property?.name || "Property"} marketing campaign`,
            }}
            providers={providers}
            properties={properties}
            requests={[request]}
            packages={packages}
            onSubmit={handleCreateCampaign}
            submitting={savingCampaign}
          />
        </DialogContent>
      </Dialog>}
    </>
  );
}