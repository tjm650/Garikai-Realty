"use client";

import { useState } from "react";
import Link from "next/link";
import { useAsyncData, useDataInvalidator } from "@/hooks/use-async-data";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/ui-extras/PageHeader";
import DataTable from "@/components/ui-extras/DataTable";
import StatusBadge from "@/components/ui-extras/StatusBadge";
import PartnershipForm from "@/components/partnerships/PartnershipForm";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { listPartnerships, listParticipants, createPartnership } from "@/services/partnerships";
import { recordAudit } from "@/services/administration";
import { useAdminSession } from "@/lib/useAdminSession";
import { formatDate } from "@/lib/format";


export default function PartnershipsPage() {
  const queryClient = useDataInvalidator();
  const session = useAdminSession();
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);

  const partnershipsQuery = useAsyncData({ queryKey: ["partnerships"], queryFn: listPartnerships });
  const participantsQuery = useAsyncData({ queryKey: ["participants"], queryFn: listParticipants });

  const participants = participantsQuery.data || [];
  const participantCount = (id) => participants.filter((p) => p.partnership_id === id).length;

  const handleCreate = async (values) => {
    setSaving(true);
    try {
      await createPartnership(values);
      await recordAudit({
        adminName: session.displayName,
        adminEmail: session.adminEmail,
        action: "Created business partnership",
        module: "Business Partnerships",
        recordRef: values.partnership_name,
      });
      await queryClient.invalidateQueries({ queryKey: ["partnerships"] });
      setCreating(false);
      toast.success("Partnership created.");
    } catch (error) {
      toast.error(error?.message || "The partnership could not be created.");
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      key: "partnership_name",
      header: "Partnership",
      render: (row) => (
        <Link href={`/partnerships/${row.id}`} className="font-medium text-primary hover:underline">
          {row.partnership_name}
        </Link>
      ),
    },
    { key: "organisation", header: "Partner / organisation", render: (row) => row.organisation || "—" },
    { key: "partnership_type", header: "Type", render: (row) => row.partnership_type || "—" },
    { key: "status", header: "Status", render: (row) => <StatusBadge value={row.status} /> },
    { key: "start_date", header: "Start", render: (row) => (row.start_date ? formatDate(row.start_date) : "—") },
    { key: "end_date", header: "End", render: (row) => (row.end_date ? formatDate(row.end_date) : "—") },
    {
      key: "participants",
      header: "Participants",
      sortValue: (row) => participantCount(row.id),
      render: (row) => <span className="tabular-nums">{participantCount(row.id)}</span>,
    },
    {
      key: "actions",
      header: "",
      sortable: false,
      render: (row) => (
        <Button asChild size="sm" variant="outline" className="h-7">
          <Link href={`/partnerships/${row.id}`}>View</Link>
        </Button>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Partnership Records"
        description="Business Partnerships managed by the Admin team. Participants are recorded only within their partnership."
        actions={
          <Button onClick={() => setCreating(true)}>
            <Plus className="mr-2 h-4 w-4" /> Add Partnership
          </Button>
        }
      />

      <DataTable
        columns={columns}
        rows={partnershipsQuery.data || []}
        isLoading={partnershipsQuery.isLoading || participantsQuery.isLoading}
        searchPlaceholder="Search partnerships"
        getSearchText={(row) => `${row.partnership_name} ${row.organisation} ${row.partnership_type}`}
        emptyTitle="No partnership records yet"
        emptyDescription="Create a Business Partnership to record its participants and activity."
        emptyAction={<Button size="sm" onClick={() => setCreating(true)}>Add Partnership</Button>}
      />

      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>New business partnership</DialogTitle>
            <DialogDescription>Record the partnership details. Participants are added on the partnership record.</DialogDescription>
          </DialogHeader>
          <PartnershipForm onSubmit={handleCreate} submitting={saving} />
        </DialogContent>
      </Dialog>
    </>
  );
}