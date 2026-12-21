"use client";

import Link from "next/link";
import PageHeader from "@/components/ui-extras/PageHeader";
import DataTable from "@/components/ui-extras/DataTable";
import StatusBadge from "@/components/ui-extras/StatusBadge";
import { Button } from "@/components/ui/button";
import { listPartnerships } from "@/services/partnerships";
import { useAsyncData } from "@/hooks/use-async-data";
import { formatDate } from "@/lib/format";

export default function PartnershipRequestsPage() {
  const partnershipsQuery = useAsyncData({
    queryKey: ["partnerships"],
    queryFn: listPartnerships,
  });
  const requests = (partnershipsQuery.data || []).filter(
    (partnership) => partnership.status === "pending",
  );

  const columns = [
    {
      key: "partnership_name",
      header: "Partnership",
      render: (row) => (
        <Link
          href={`/partnerships/${row.id}`}
          className="font-medium text-primary hover:underline"
        >
          {row.partnership_name}
        </Link>
      ),
    },
    { key: "organisation", header: "Partner / organisation", render: (row) => row.organisation || "—" },
    { key: "partnership_type", header: "Type", render: (row) => row.partnership_type || "—" },
    { key: "contact_name", header: "Contact", render: (row) => row.contact_name || "—" },
    {
      key: "created_date",
      header: "Received",
      render: (row) => formatDate(row.created_date),
    },
    { key: "status", header: "Status", render: (row) => <StatusBadge value={row.status} /> },
    {
      key: "actions",
      header: "",
      sortable: false,
      render: (row) => (
        <Button asChild size="sm" variant="outline" className="h-7">
          <Link href={`/partnerships/${row.id}`}>Review</Link>
        </Button>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Partnership Requests"
        description="Review business partnership records awaiting the Admin team's review. Only records with Pending status appear here."
      />
      <DataTable
        columns={columns}
        rows={requests}
        isLoading={partnershipsQuery.isLoading}
        searchPlaceholder="Search partnership requests"
        getSearchText={(row) =>
          `${row.partnership_name} ${row.organisation} ${row.partnership_type} ${row.contact_name} ${row.contact_email}`
        }
        emptyTitle="No pending partnership requests"
        emptyDescription="Partnership records with Pending status will appear here."
        emptyAction={
          <Button asChild size="sm" variant="outline">
            <Link href="/partnerships">View partnership records</Link>
          </Button>
        }
      />
    </>
  );
}
