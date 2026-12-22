"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useParams } from "next/navigation";
import { useAsyncData, useDataInvalidator } from "@/hooks/use-async-data";
import { ExternalLink, Loader2, MapPin, Pencil, ShieldCheck, ShieldOff, Trash2 } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/ui-extras/PageHeader";
import StatusBadge from "@/components/ui-extras/StatusBadge";
import DetailRow from "@/components/ui-extras/DetailRow";
import EmptyState from "@/components/ui-extras/EmptyState";
import ConfirmDialog from "@/components/ui-extras/ConfirmDialog";
import PropertyForm from "@/components/properties/PropertyForm";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { getProperty, updateProperty, setPropertyVerification, deleteProperty } from "@/services/properties";
import { listProviders, providerDisplayName } from "@/services/providers";
import { listMarketingRequests, listCampaigns } from "@/services/marketing";
import { recordAudit } from "@/services/administration";
import { useAdminSession } from "@/lib/useAdminSession";
import { formatDate, formatDateTime, formatMoney, isHttpUrl } from "@/lib/format";


export default function PropertyDetailPage() {
  const { propertyId } = useParams();
  const router = useRouter();
  const queryClient = useDataInvalidator();
  const session = useAdminSession();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [confirmUnverify, setConfirmUnverify] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const propertyQuery = useAsyncData({ queryKey: ["property", propertyId], queryFn: () => getProperty(propertyId) });
  const providersQuery = useAsyncData({ queryKey: ["providers"], queryFn: listProviders });
  const requestsQuery = useAsyncData({ queryKey: ["marketing-requests"], queryFn: listMarketingRequests });
  const campaignsQuery = useAsyncData({ queryKey: ["campaigns"], queryFn: listCampaigns });

  const property = propertyQuery.data;
  const providers = providersQuery.data || [];
  const provider = providers.find((p) => p.id === property?.provider_id);
  const requests = (requestsQuery.data || []).filter((request) => request.property_id === propertyId);
  const campaigns = (campaignsQuery.data || []).filter((campaign) => campaign.property_id === propertyId);

  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["property", propertyId] }),
      queryClient.invalidateQueries({ queryKey: ["properties"] }),
    ]);
  };

  const handleVerify = async () => {
    const nextValue = !property.verified;
    setVerifying(true);
    try {
      await setPropertyVerification({ id: property.id, verified: nextValue, adminName: session.displayName });
      await recordAudit({
        adminName: session.displayName,
        adminEmail: session.adminEmail,
        action: nextValue ? "Verified property" : "Removed property verification",
        module: "Property Management",
        recordRef: property.name,
      });
      await refresh();
      toast.success(nextValue ? "Property verified." : "Property verification removed.");
    } catch (error) {
      toast.error(error?.message || "The verification state could not be updated.");
    } finally {
      setVerifying(false);
      setConfirmUnverify(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`Permanently delete property "${property.name}"?`)) return;
    setDeleting(true);
    try {
      await deleteProperty(property.id);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["properties"] }),
        queryClient.invalidateQueries({ queryKey: ["property", propertyId] }),
      ]);
      toast.success("Property deleted.");
      router.push("/properties");
    } catch (error) {
      toast.error(error?.message || "The property could not be deleted.");
    } finally {
      setDeleting(false);
    }
  };

  const handleSave = async (values) => {
    setSaving(true);
    try {
      await updateProperty(property.id, values);
      await recordAudit({
        adminName: session.displayName,
        adminEmail: session.adminEmail,
        action: "Updated property",
        module: "Property Management",
        recordRef: property.name,
      });
      await refresh();
      setEditing(false);
      toast.success("Property updated.");
    } catch (error) {
      toast.error(error?.message || "The property could not be updated.");
    } finally {
      setSaving(false);
    }
  };

  if (propertyQuery.isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (propertyQuery.isError || !property) {
    return (
      <EmptyState
        title="Property record not available"
        description="The record may have been removed, or you may not have access to it."
        action={<Button size="sm" onClick={() => router.push("/properties")}>Back to all properties</Button>}
      />
    );
  }

  const amenities = Array.isArray(property.amenities) ? property.amenities.filter(Boolean) : [];

  return (
    <>
      <PageHeader
        title={property.name}
        description={`${property.property_no ? `${property.property_no} · ` : ""}${property.suburb_name || property.address || "No address recorded"}`}
        meta={<div className="mt-2"><StatusBadge value={property.verified ? "verified" : "unverified"} /></div>}
        actions={
          <>
            <Button variant="destructive" size="sm" onClick={handleDelete} disabled={deleting}>
              {deleting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />} Delete property
            </Button>
            <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
              <Pencil className="mr-2 h-4 w-4" /> Edit
            </Button>
            <Button
              size="sm"
              variant={property.verified ? "outline" : "default"}
              onClick={() => (property.verified ? setConfirmUnverify(true) : handleVerify())}
              disabled={verifying}
            >
              {verifying ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : property.verified ? <ShieldOff className="mr-2 h-4 w-4" /> : <ShieldCheck className="mr-2 h-4 w-4" />}
              {property.verified ? "Remove verification" : "Verify property"}
            </Button>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <div className="rounded-xl border border-border bg-card p-5">
            <h3 className="mb-4 font-heading text-sm font-semibold">Property information</h3>
            <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              <DetailRow label="Property classification">{property.property_type}</DetailRow>
              <DetailRow label="Provider">
                {provider ? (
                  <Link href={`/providers/${provider.id}`} className="text-primary hover:underline">
                    {providerDisplayName(provider)}
                  </Link>
                ) : null}
              </DetailRow>
              <DetailRow label="Availability">
                <StatusBadge value={property.is_available ? "active" : "inactive"} label={property.is_available ? "Available" : "Not available"} />
              </DetailRow>
              <DetailRow label="Bedrooms">{property.bedrooms}</DetailRow>
              <DetailRow label="Bathrooms">{property.bathrooms}</DetailRow>
              <DetailRow label="Total rooms">{property.total_rooms}</DetailRow>
              <DetailRow label="Available rooms">{property.available_rooms}</DetailRow>
              <DetailRow label="1H/R available">{property.available_1h_rooms ?? 0}</DetailRow>
              <DetailRow label="2H/R available">{property.available_2h_rooms ?? 0}</DetailRow>
              <DetailRow label="3H/R available">{property.available_3h_rooms ?? 0}</DetailRow>
              <DetailRow label="4H/R available">{property.available_4h_rooms ?? 0}</DetailRow>
              <DetailRow label="Gender preference"><span className="capitalize">{property.gender_preference || "any"}</span></DetailRow>
              <DetailRow label="Campus">{property.campus_name}</DetailRow>
              <DetailRow label="Distance from campus">{property.distance_from_campus ? `${property.distance_from_campus} km` : null}</DetailRow>
              <DetailRow label="Date added">{formatDate(property.created_date)}</DetailRow>
              <DetailRow label="Verification date">{property.verified_at ? formatDate(property.verified_at) : null}</DetailRow>
            </dl>
            {property.description && (
              <div className="mt-4 rounded-md bg-muted/50 p-3 text-[13px] leading-relaxed text-foreground">{property.description}</div>
            )}
            {amenities.length > 0 && (
              <div className="mt-4">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Amenities</p>
                <div className="flex flex-wrap gap-1.5">
                  {amenities.map((amenity) => (
                    <span key={amenity} className="rounded-full border border-border bg-muted/60 px-2.5 py-0.5 text-[11px] text-foreground">
                      {amenity}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-border bg-card p-5">
            <h3 className="mb-3 font-heading text-sm font-semibold">Related marketing</h3>
            <div className="space-y-3">
              <div>
                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Marketing requests</p>
                {requests.length === 0 ? (
                  <p className="text-[13px] text-muted-foreground">No marketing requests for this property.</p>
                ) : (
                  <ul className="space-y-1.5">
                    {requests.map((request) => (
                      <li key={request.id} className="flex items-center justify-between rounded-md border border-border px-3 py-2 text-[13px]">
                        <span>Requested {formatDate(request.request_date || request.created_date)}</span>
                        <div className="flex items-center gap-2">
                          <StatusBadge value={request.status} />
                          <Button asChild size="sm" variant="outline" className="h-7">
                            <Link href={`/marketing/requests/${request.id}`}>Open</Link>
                          </Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div>
                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Campaigns</p>
                {campaigns.length === 0 ? (
                  <p className="text-[13px] text-muted-foreground">No campaigns for this property.</p>
                ) : (
                  <ul className="space-y-1.5">
                    {campaigns.map((campaign) => (
                      <li key={campaign.id} className="flex items-center justify-between rounded-md border border-border px-3 py-2 text-[13px]">
                        <span>{campaign.campaign_name}</span>
                        <div className="flex items-center gap-2">
                          <StatusBadge value={campaign.status} />
                          <Button asChild size="sm" variant="outline" className="h-7">
                            <Link href={`/marketing/campaigns/${campaign.id}`}>Open</Link>
                          </Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-xl border border-border bg-card p-5">
            <h3 className="mb-3 font-heading text-sm font-semibold">Pricing</h3>
            <dl className="space-y-3">
              <DetailRow label="Listing price">{formatMoney(property.price, property.currency)}</DetailRow>
              <DetailRow label="Per semester">{formatMoney(property.price_per_semester, property.currency)}</DetailRow>
              <DetailRow label="Per month">{formatMoney(property.price_per_month, property.currency)}</DetailRow>
              <DetailRow label="Per week">{formatMoney(property.price_per_week, property.currency)}</DetailRow>
              <DetailRow label="Per day">{formatMoney(property.price_per_day, property.currency)}</DetailRow>
            </dl>
          </div>

          <div className="rounded-xl border border-border bg-card p-5">
            <h3 className="mb-3 font-heading text-sm font-semibold">Location</h3>
            <dl className="space-y-3">
              <DetailRow label="Address">{[property.house_number, property.street, property.address].filter(Boolean).join(", ") || null}</DetailRow>
              <DetailRow label="Suburb">{property.suburb_name}</DetailRow>
              <DetailRow label="City">{property.city}</DetailRow>
            </dl>
            {isHttpUrl(property.location) ? (
              <a
                href={property.location}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-md bg-primary px-3 py-2 text-[13px] font-medium text-primary-foreground hover:bg-primary/90"
              >
                <MapPin className="h-4 w-4" /> Open in Google Maps <ExternalLink className="h-3.5 w-3.5" />
              </a>
            ) : (
              <p className="mt-4 rounded-md bg-muted/60 px-3 py-2 text-[12px] text-muted-foreground">
                No Google Maps location link has been saved for this property.
              </p>
            )}
            {property.location && !isHttpUrl(property.location) && (
              <p className="mt-2 break-all text-[11px] text-muted-foreground">Saved value: {property.location}</p>
            )}
          </div>

          <div className="rounded-xl border border-border bg-card p-5">
            <h3 className="mb-2 font-heading text-sm font-semibold">Verification</h3>
            <div className="flex items-center justify-between">
              <StatusBadge value={property.verified ? "verified" : "unverified"} />
              <span className="text-[11px] text-muted-foreground">{property.verified_by || "Not reviewed"}</span>
            </div>
            <p className="mt-3 text-[12px] text-muted-foreground">
              {property.verified_at ? `Verified ${formatDateTime(property.verified_at)}` : "This property has not been verified by the Admin team."}
            </p>
          </div>
        </div>
      </div>

      <Dialog open={editing} onOpenChange={setEditing}>
        <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit property</DialogTitle>
          </DialogHeader>
          <PropertyForm
            initial={property}
            providers={providers}
            onSubmit={handleSave}
            submitting={saving}
            submitLabel="Save changes"
          />
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirmUnverify}
        onOpenChange={setConfirmUnverify}
        title="Remove property verification?"
        description="The property will return to the unverified state until the Admin team reviews it again."
        confirmLabel="Remove verification"
        destructive
        onConfirm={handleVerify}
      />
    </>
  );
}