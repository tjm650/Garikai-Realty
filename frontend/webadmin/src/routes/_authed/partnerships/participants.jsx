"use client";

import { useState } from "react";
import Link from "next/link";
import { useAsyncData } from "@/hooks/use-async-data";
import PageHeader from "@/components/ui-extras/PageHeader";
import DataTable from "@/components/ui-extras/DataTable";
import StatusBadge from "@/components/ui-extras/StatusBadge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { listParticipants, listPartnerships } from "@/services/partnerships";
import { formatDate } from "@/lib/format";


export default function ParticipantsPage() {
  const [partnershipId, setPartnershipId] = useState("all");

  const participantsQuery = useAsyncData({ queryKey: ["participants"], queryFn: listParticipants });
  const partnershipsQuery = useAsyncData({ queryKey: ["partnerships"], queryFn: listPartnerships });

  const partnerships = partnershipsQuery.data || [];
  const partnershipName = (id) => partnerships.find((p) => p.id === id)?.partnership_name || "—";

  const rows = (participantsQuery.data || []).filter(
    (participant) => partnershipId === "all" || participant.partnership_id === partnershipId
  );

  const columns = [
    {
      key: "student_name",
      header: "Participant",
      render: (row) => (
        <div>
          <p className="font-medium text-foreground">{row.student_name}</p>
          <p className="text-[11px] text-muted-foreground">{row.student_email || row.student_phone || "No contact recorded"}</p>
        </div>
      ),
    },
    {
      key: "partnership_id",
      header: "Partnership",
      sortValue: (row) => partnershipName(row.partnership_id),
      render: (row) => (
        <Link href={`/partnerships/${row.partnership_id}`} className="text-primary hover:underline">
          {partnershipName(row.partnership_id)}
        </Link>
      ),
    },
    { key: "programme", header: "Programme", render: (row) => row.programme || "—" },
    { key: "participation_role", header: "Role", render: (row) => row.participation_role || "—" },
    { key: "status", header: "Status", render: (row) => <StatusBadge value={row.status} /> },
    { key: "joined_date", header: "Joined", render: (row) => (row.joined_date ? formatDate(row.joined_date) : "—") },
  ];

  return (
    <>
      <PageHeader
        title="Partnership Participants"
        description="Students recorded as participants in a Business Partnership. This is not a student directory — only partnership participants are listed."
      />

      <DataTable
        columns={columns}
        rows={rows}
        isLoading={participantsQuery.isLoading || partnershipsQuery.isLoading}
        searchPlaceholder="Search participants"
        getSearchText={(row) => `${row.student_name} ${row.student_email} ${partnershipName(row.partnership_id)} ${row.programme}`}
        filters={
          <Select value={partnershipId} onValueChange={setPartnershipId}>
            <SelectTrigger className="h-9 w-[240px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All partnerships</SelectItem>
              {partnerships.map((partnership) => (
                <SelectItem key={partnership.id} value={partnership.id}>{partnership.partnership_name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
        emptyTitle="No partnership participants found"
        emptyDescription="Participants are added on each Business Partnership record."
      />
    </>
  );
}