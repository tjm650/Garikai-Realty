import Link from "next/link";
import { ExternalLink, Mail, ShieldCheck, ShieldOff } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import DetailRow from "@/components/ui-extras/DetailRow";
import StatusBadge from "@/components/ui-extras/StatusBadge";
import EmptyState from "@/components/ui-extras/EmptyState";
import { formatDate, formatDateTime, formatMoney } from "@/lib/format";

function MiniTable({ head, rows, empty }) {
  if (rows.length === 0) return <EmptyState title={empty} />;
  return (
    <div className="w-full overflow-x-auto rounded-lg border border-border">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/40 hover:bg-muted/40">
            {head.map((label) => (
              <TableHead key={label} className="whitespace-nowrap text-[11px] uppercase tracking-wide">
                {label}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>{rows}</TableBody>
      </Table>
    </div>
  );
}

export default function ProviderDetails({
  provider,
  properties,
  membershipRecords,
  packages,
  requests,
  campaigns,
  emails,
  onVerify,
  verifying,
  onEmail,
}) {
  const packageName = (id) => packages.find((p) => p.id === id)?.package_name || "—";

  return (
    <Tabs defaultValue="overview" className="w-full">
      <TabsList className="mb-4 flex h-auto w-full flex-wrap justify-start gap-1 bg-muted/60 p-1">
        {[
          ["overview", "Overview"],
          ["properties", "Properties"],
          ["membership", "Membership Records"],
          ["marketing", "Marketing"],
          ["verification", "Verification"],
          ["communications", "Communications"],
        ].map(([value, label]) => (
          <TabsTrigger key={value} value={value} className="text-[12px]">
            {label}
          </TabsTrigger>
        ))}
      </TabsList>

      <TabsContent value="overview">
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-border bg-card p-5">
            <h3 className="mb-4 font-heading text-sm font-semibold">Personal and business information</h3>
            <dl className="grid grid-cols-2 gap-4">
              <DetailRow label="First name">{provider.first_name}</DetailRow>
              <DetailRow label="Surname">{provider.surname}</DetailRow>
              <DetailRow label="Business name">{provider.business_name}</DetailRow>
              <DetailRow label="Contact name">{provider.contact_name}</DetailRow>
              <DetailRow label="Gender">{provider.gender}</DetailRow>
              <DetailRow label="Business address">{provider.business_address}</DetailRow>
              <DetailRow label="Email">
                {provider.email ? <a className="text-primary hover:underline" href={`mailto:${provider.email}`}>{provider.email}</a> : null}
              </DetailRow>
              <DetailRow label="Phone number">{provider.phone_number}</DetailRow>
              <DetailRow label="Account status">
                <StatusBadge value={provider.is_active ? "active" : "inactive"} label={provider.is_active ? "Active" : "Inactive"} />
              </DetailRow>
              <DetailRow label="Date created">{formatDate(provider.created_date)}</DetailRow>
            </dl>
            {provider.notes && (
              <div className="mt-4 rounded-md bg-muted/50 p-3 text-[13px] text-foreground">{provider.notes}</div>
            )}
          </div>

          <div className="space-y-4">
            <div className="rounded-xl border border-border bg-card p-5">
              <h3 className="mb-3 font-heading text-sm font-semibold">Record summary</h3>
              <div className="grid grid-cols-2 gap-3 text-[13px]">
                <div className="rounded-lg bg-muted/50 p-3">
                  <p className="font-heading text-lg font-bold">{properties.length}</p>
                  <p className="text-[11px] text-muted-foreground">Properties</p>
                </div>
                <div className="rounded-lg bg-muted/50 p-3">
                  <p className="font-heading text-lg font-bold">{membershipRecords.length}</p>
                  <p className="text-[11px] text-muted-foreground">Membership records</p>
                </div>
                <div className="rounded-lg bg-muted/50 p-3">
                  <p className="font-heading text-lg font-bold">{requests.length}</p>
                  <p className="text-[11px] text-muted-foreground">Marketing requests</p>
                </div>
                <div className="rounded-lg bg-muted/50 p-3">
                  <p className="font-heading text-lg font-bold">{campaigns.length}</p>
                  <p className="text-[11px] text-muted-foreground">Campaigns</p>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-center justify-between">
                <h3 className="font-heading text-sm font-semibold">Verification</h3>
                <StatusBadge value={provider.verified ? "verified" : "unverified"} />
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-3">
                <DetailRow label="Verified on">{provider.verified_at ? formatDate(provider.verified_at) : null}</DetailRow>
                <DetailRow label="Verified by">{provider.verified_by}</DetailRow>
              </dl>
              <Button className="mt-4 w-full" size="sm" variant={provider.verified ? "outline" : "default"} onClick={onVerify} disabled={verifying}>
                {provider.verified ? <ShieldOff className="mr-2 h-4 w-4" /> : <ShieldCheck className="mr-2 h-4 w-4" />}
                {provider.verified ? "Remove verification" : "Verify provider"}
              </Button>
            </div>
          </div>
        </div>
      </TabsContent>

      <TabsContent value="properties">
        <MiniTable
          head={["Property", "Type", "Price", "Verification", ""]}
          empty="No properties are linked to this provider yet."
          rows={properties.map((property) => (
            <TableRow key={property.id}>
              <TableCell className="text-[13px] font-medium">{property.name}</TableCell>
              <TableCell className="text-[13px]">{property.property_type || "—"}</TableCell>
              <TableCell className="text-[13px]">{formatMoney(property.price, property.currency)}</TableCell>
              <TableCell><StatusBadge value={property.verified ? "verified" : "unverified"} /></TableCell>
              <TableCell>
                <Button asChild size="sm" variant="outline" className="h-7">
                  <Link href={`/properties/${property.id}`}>View</Link>
                </Button>
              </TableCell>
            </TableRow>
          ))}
        />
      </TabsContent>

      <TabsContent value="membership">
        <MiniTable
          head={["Package", "Period", "Status", "Total", "Expires"]}
          empty="No membership records for this provider."
          rows={membershipRecords.map((record) => (
            <TableRow key={record.id}>
              <TableCell className="text-[13px] font-medium">{packageName(record.package_id)}</TableCell>
              <TableCell className="text-[13px] capitalize">{record.package_period || "—"}</TableCell>
              <TableCell><StatusBadge value={record.status} /></TableCell>
              <TableCell className="text-[13px]">{formatMoney(record.total_price, record.currency_type)}</TableCell>
              <TableCell className="text-[13px]">{record.expires_at ? formatDate(record.expires_at) : "—"}</TableCell>
            </TableRow>
          ))}
        />
      </TabsContent>

      <TabsContent value="marketing" className="space-y-4">
        <div>
          <h3 className="mb-2 font-heading text-sm font-semibold">Marketing requests</h3>
          <MiniTable
            head={["Requested", "Property", "Status"]}
            empty="No marketing requests for this provider."
            rows={requests.map((request) => (
              <TableRow key={request.id}>
                <TableCell className="text-[13px]">{formatDate(request.request_date || request.created_date)}</TableCell>
                <TableCell className="text-[13px]">
                  {properties.find((p) => p.id === request.property_id)?.name || "—"}
                </TableCell>
                <TableCell><StatusBadge value={request.status} /></TableCell>
              </TableRow>
            ))}
          />
        </div>
        <div>
          <h3 className="mb-2 font-heading text-sm font-semibold">Campaigns</h3>
          <MiniTable
            head={["Campaign", "Status", "Progress", ""]}
            empty="No campaigns for this provider."
            rows={campaigns.map((campaign) => (
              <TableRow key={campaign.id}>
                <TableCell className="text-[13px] font-medium">{campaign.campaign_name}</TableCell>
                <TableCell><StatusBadge value={campaign.status} /></TableCell>
                <TableCell className="text-[13px]">{campaign.progress || 0}%</TableCell>
                <TableCell>
                  <Button asChild size="sm" variant="outline" className="h-7">
                    <Link href={`/marketing/campaigns/${campaign.id}`}>Open</Link>
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          />
        </div>
      </TabsContent>

      <TabsContent value="verification">
        <div className="max-w-2xl rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between">
            <h3 className="font-heading text-sm font-semibold">Manual verification</h3>
            <StatusBadge value={provider.verified ? "verified" : "unverified"} />
          </div>
          <p className="mt-2 text-[13px] text-muted-foreground">
            Provider verification is free and completed by the Admin team. Review the provider's details, then set the
            verification state. No payment or subscription is involved.
          </p>
          <dl className="mt-4 grid grid-cols-2 gap-4">
            <DetailRow label="Verification status">{provider.verified ? "Verified" : "Unverified"}</DetailRow>
            <DetailRow label="Verification date">{provider.verified_at ? formatDateTime(provider.verified_at) : null}</DetailRow>
            <DetailRow label="Admin responsible">{provider.verified_by}</DetailRow>
            <DetailRow label="Review notes">{provider.verification_notes}</DetailRow>
          </dl>
          <Button
            className="mt-5"
            variant={provider.verified ? "outline" : "default"}
            onClick={onVerify}
            disabled={verifying}
          >
            {provider.verified ? "Remove verification" : "Verify provider"}
          </Button>
        </div>
      </TabsContent>

      <TabsContent value="communications">
        <div className="mb-3 flex items-center justify-between">
          <p className="text-[13px] text-muted-foreground">Emails sent to this provider from the administration console.</p>
          <Button size="sm" onClick={onEmail} disabled={!provider.email}>
            <Mail className="mr-2 h-4 w-4" /> Compose email
          </Button>
        </div>
        <MiniTable
          head={["Subject", "Recipient", "Sent", "Status"]}
          empty="No emails have been sent to this provider yet."
          rows={emails.map((email) => (
            <TableRow key={email.id}>
              <TableCell className="text-[13px] font-medium">{email.subject}</TableCell>
              <TableCell className="text-[13px]">{email.recipient_email}</TableCell>
              <TableCell className="text-[13px]">{formatDateTime(email.sent_at || email.created_date)}</TableCell>
              <TableCell><StatusBadge value={email.status} /></TableCell>
            </TableRow>
          ))}
        />
        {!provider.email && (
          <p className="mt-3 flex items-center gap-1.5 text-[12px] text-warning">
            <ExternalLink className="h-3.5 w-3.5" /> Add a saved email address to this provider before composing an email.
          </p>
        )}
      </TabsContent>
    </Tabs>
  );
}