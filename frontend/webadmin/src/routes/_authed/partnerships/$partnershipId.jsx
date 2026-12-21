"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useParams } from "next/navigation";
import { useAsyncData, useDataInvalidator } from "@/hooks/use-async-data";
import { Loader2, Mail, Pencil, Plus } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/ui-extras/PageHeader";
import StatusBadge from "@/components/ui-extras/StatusBadge";
import DetailRow from "@/components/ui-extras/DetailRow";
import EmptyState from "@/components/ui-extras/EmptyState";
import PartnershipForm from "@/components/partnerships/PartnershipForm";
import ParticipantForm from "@/components/partnerships/ParticipantForm";
import EmailComposer from "@/components/email/EmailComposer";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { getPartnership, updatePartnership, listParticipantsByPartnership, createParticipant, updateParticipant } from "@/services/partnerships";
import { listEmailsByRelated } from "@/services/emails";
import { recordAudit } from "@/services/administration";
import { useAdminSession } from "@/lib/useAdminSession";
import { formatDate, formatDateTime } from "@/lib/format";


export default function PartnershipDetailPage() {
  const { partnershipId } = useParams();
  const router = useRouter();
  const queryClient = useDataInvalidator();
  const session = useAdminSession();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [addingParticipant, setAddingParticipant] = useState(false);
  const [editingParticipant, setEditingParticipant] = useState(null);
  const [savingParticipant, setSavingParticipant] = useState(false);
  const [composing, setComposing] = useState(false);

  const partnershipQuery = useAsyncData({ queryKey: ["partnership", partnershipId], queryFn: () => getPartnership(partnershipId) });
  const participantsQuery = useAsyncData({
    queryKey: ["participants", partnershipId],
    queryFn: () => listParticipantsByPartnership(partnershipId),
  });
  const emailsQuery = useAsyncData({ queryKey: ["emails", "partnership", partnershipId], queryFn: () => listEmailsByRelated(partnershipId) });

  const partnership = partnershipQuery.data;
  const participants = participantsQuery.data || [];

  const handleSave = async (values) => {
    setSaving(true);
    try {
      await updatePartnership(partnership.id, values);
      await recordAudit({
        adminName: session.displayName,
        adminEmail: session.adminEmail,
        action: "Updated business partnership",
        module: "Business Partnerships",
        recordRef: partnership.partnership_name,
      });
      await queryClient.invalidateQueries({ queryKey: ["partnership", partnershipId] });
      await queryClient.invalidateQueries({ queryKey: ["partnerships"] });
      setEditing(false);
      toast.success("Partnership updated.");
    } catch (error) {
      toast.error(error?.message || "The partnership could not be updated.");
    } finally {
      setSaving(false);
    }
  };

  const handleParticipant = async (values) => {
    setSavingParticipant(true);
    try {
      if (editingParticipant) {
        await updateParticipant(editingParticipant.id, values);
        toast.success("Participant updated.");
      } else {
        await createParticipant({ ...values, partnership_id: partnershipId });
        toast.success("Participant added.");
      }
      await recordAudit({
        adminName: session.displayName,
        adminEmail: session.adminEmail,
        action: editingParticipant ? "Updated partnership participant" : "Added partnership participant",
        module: "Business Partnerships",
        recordRef: partnership.partnership_name,
      });
      await queryClient.invalidateQueries({ queryKey: ["participants", partnershipId] });
      await queryClient.invalidateQueries({ queryKey: ["participants"] });
      setAddingParticipant(false);
      setEditingParticipant(null);
    } catch (error) {
      toast.error(error?.message || "The participant could not be saved.");
    } finally {
      setSavingParticipant(false);
    }
  };

  if (partnershipQuery.isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (partnershipQuery.isError || !partnership) {
    return (
      <EmptyState
        title="Partnership not available"
        description="The record may have been removed, or you may not have access to it."
        action={<Button size="sm" onClick={() => router.push("/partnerships")}>Back to partnerships</Button>}
      />
    );
  }

  return (
    <>
      <PageHeader
        title={partnership.partnership_name}
        description={`${partnership.organisation || "Partner organisation"}${partnership.partnership_type ? ` · ${partnership.partnership_type}` : ""}`}
        meta={<div className="mt-2"><StatusBadge value={partnership.status} /></div>}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
              <Pencil className="mr-2 h-4 w-4" /> Edit
            </Button>
            <Button variant="outline" size="sm" onClick={() => setComposing(true)} disabled={!partnership.contact_email}>
              <Mail className="mr-2 h-4 w-4" /> Email partner
            </Button>
            <Button size="sm" onClick={() => setAddingParticipant(true)}>
              <Plus className="mr-2 h-4 w-4" /> Add participant
            </Button>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <div className="rounded-xl border border-border bg-card p-5">
            <h3 className="mb-3 font-heading text-sm font-semibold">Partnership details</h3>
            <dl className="grid grid-cols-2 gap-4">
              <DetailRow label="Partner / organisation">{partnership.organisation}</DetailRow>
              <DetailRow label="Partnership type">{partnership.partnership_type}</DetailRow>
              <DetailRow label="Contact name">{partnership.contact_name}</DetailRow>
              <DetailRow label="Contact email">{partnership.contact_email}</DetailRow>
              <DetailRow label="Start date">{partnership.start_date ? formatDate(partnership.start_date) : null}</DetailRow>
              <DetailRow label="End date">{partnership.end_date ? formatDate(partnership.end_date) : null}</DetailRow>
              <DetailRow label="Objectives" className="col-span-2">{partnership.objectives}</DetailRow>
            </dl>
            {partnership.description && (
              <p className="mt-3 whitespace-pre-wrap rounded-md bg-muted/50 p-3 text-[13px] text-foreground">{partnership.description}</p>
            )}
          </div>

          <div className="rounded-xl border border-border bg-card p-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-heading text-sm font-semibold">Partnership participants</h3>
              <Button size="sm" variant="outline" onClick={() => setAddingParticipant(true)}>
                <Plus className="mr-2 h-3.5 w-3.5" /> Add
              </Button>
            </div>
            {participants.length === 0 ? (
              <p className="text-[13px] text-muted-foreground">No participants have been recorded for this partnership.</p>
            ) : (
              <div className="w-full overflow-x-auto rounded-lg border border-border">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/40 hover:bg-muted/40">
                      {["Participant", "Programme", "Role", "Status", "Joined", ""].map((label) => (
                        <TableHead key={label} className="whitespace-nowrap text-[11px] uppercase tracking-wide">{label}</TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {participants.map((participant) => (
                      <TableRow key={participant.id}>
                        <TableCell className="text-[13px]">
                          <p className="font-medium">{participant.student_name}</p>
                          <p className="text-[11px] text-muted-foreground">{participant.student_email || participant.student_phone || "No contact"}</p>
                        </TableCell>
                        <TableCell className="text-[13px]">{participant.programme || "—"}</TableCell>
                        <TableCell className="text-[13px]">{participant.participation_role || "—"}</TableCell>
                        <TableCell><StatusBadge value={participant.status} /></TableCell>
                        <TableCell className="text-[13px]">{participant.joined_date ? formatDate(participant.joined_date) : "—"}</TableCell>
                        <TableCell>
                          <Button size="sm" variant="outline" className="h-7" onClick={() => setEditingParticipant(participant)}>
                            Edit
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-xl border border-border bg-card p-5">
            <h3 className="mb-3 font-heading text-sm font-semibold">Communication history</h3>
            {(emailsQuery.data || []).length === 0 ? (
              <p className="text-[13px] text-muted-foreground">No emails have been sent for this partnership.</p>
            ) : (
              <ul className="space-y-2">
                {emailsQuery.data.map((email) => (
                  <li key={email.id} className="rounded-md border border-border px-3 py-2">
                    <p className="truncate text-[12px] font-medium">{email.subject}</p>
                    <p className="text-[11px] text-muted-foreground">{formatDateTime(email.sent_at || email.created_date)}</p>
                    <div className="mt-1"><StatusBadge value={email.status} /></div>
                  </li>
                ))}
              </ul>
            )}
          </div>
          {!partnership.contact_email && (
            <p className="rounded-md border border-warning/30 bg-warning/5 px-3 py-2 text-[12px] text-warning">
              Add a partner contact email to send partnership correspondence.
            </p>
          )}
        </div>
      </div>

      <Dialog open={editing} onOpenChange={setEditing}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit partnership</DialogTitle>
          </DialogHeader>
          <PartnershipForm initial={partnership} onSubmit={handleSave} submitting={saving} />
        </DialogContent>
      </Dialog>

      <Dialog open={addingParticipant} onOpenChange={setAddingParticipant}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add participant</DialogTitle>
            <DialogDescription>Only students participating in this partnership are recorded here.</DialogDescription>
          </DialogHeader>
          <ParticipantForm onSubmit={handleParticipant} submitting={savingParticipant} />
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(editingParticipant)} onOpenChange={(open) => !open && setEditingParticipant(null)}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit participant</DialogTitle>
          </DialogHeader>
          {editingParticipant && (
            <ParticipantForm initial={editingParticipant} onSubmit={handleParticipant} submitting={savingParticipant} />
          )}
        </DialogContent>
      </Dialog>

      <EmailComposer
        open={composing}
        onOpenChange={setComposing}
        recipientName={partnership.contact_name || partnership.organisation}
        recipientEmail={partnership.contact_email || ""}
        defaultSubject={`Garikai Realty — ${partnership.partnership_name}`}
        relatedType="partnership"
        relatedId={partnership.id}
        onSent={() => queryClient.invalidateQueries({ queryKey: ["emails", "partnership", partnershipId] })}
      />
    </>
  );
}