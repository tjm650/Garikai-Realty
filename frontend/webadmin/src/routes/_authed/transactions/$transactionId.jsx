"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useParams } from "next/navigation";
import { useAsyncData } from "@/hooks/use-async-data";
import { Loader2, Printer } from "lucide-react";
import PageHeader from "@/components/ui-extras/PageHeader";
import StatusBadge from "@/components/ui-extras/StatusBadge";
import EmptyState from "@/components/ui-extras/EmptyState";
import ReceiptView from "@/components/transactions/ReceiptView";
import { Button } from "@/components/ui/button";
import { getTransaction } from "@/services/transactions";
import { listProviders, providerDisplayName } from "@/services/providers";
import { formatDateTime } from "@/lib/format";


export default function TransactionDetailPage() {
  const { transactionId } = useParams();
  const router = useRouter();

  const transactionQuery = useAsyncData({ queryKey: ["transaction", transactionId], queryFn: () => getTransaction(transactionId) });
  const providersQuery = useAsyncData({ queryKey: ["providers"], queryFn: listProviders });

  const transaction = transactionQuery.data;
  const provider = (providersQuery.data || []).find((p) => p.id === transaction?.provider_id);

  if (transactionQuery.isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (transactionQuery.isError || !transaction) {
    return (
      <EmptyState
        title="Transaction not available"
        description="The transaction may have been removed, or you may not have access to it."
        action={<Button size="sm" onClick={() => router.push("/transactions")}>Back to transactions</Button>}
      />
    );
  }

  return (
    <>
      <PageHeader
        title={transaction.transaction_number || `Transaction ${transaction.id.slice(0, 8).toUpperCase()}`}
        description={`${transaction.provider_reference ? `Paynow ${transaction.provider_reference} · ` : ""}${formatDateTime(transaction.paid_at || transaction.created_date)}`}
        meta={<div className="mt-2"><StatusBadge value={transaction.status} /></div>}
        actions={
          <>
            {provider && (
              <Button asChild variant="outline" size="sm">
                <Link href={`/providers/${provider.id}`}>
                  {providerDisplayName(provider)}
                </Link>
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="mr-2 h-4 w-4" /> Print receipt
            </Button>
          </>
        }
      />

      <ReceiptView transaction={transaction} />
    </>
  );
}