import { useEffect, useState } from "react";
import { Loader2, Mail, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export default function EmailComposer({
  open,
  onOpenChange,
  recipientName,
  recipientEmail,
  defaultSubject = "",
  defaultBody = "",
  relatedType,
  relatedId,
  onSent,
}) {
  const [to, setTo] = useState(recipientEmail || "");
  const [subject, setSubject] = useState(defaultSubject);
  const [body, setBody] = useState(defaultBody);
  const [preview, setPreview] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (open) {
      setTo(recipientEmail || "");
      setSubject(defaultSubject);
      setBody(defaultBody);
      setPreview(false);
    }
  }, [open, recipientEmail, defaultSubject, defaultBody]);

  const handleSend = async () => {
    if (!to || !subject.trim() || !body.trim()) {
      toast.error("Recipient, subject and message are all required.");
      return;
    }
    setSending(true);
    try {
      const params = new URLSearchParams({ subject, body });
      window.location.href = `mailto:${encodeURIComponent(to)}?${params.toString()}`;
      toast.success("Email draft opened. Send it from your email app to deliver it.");
      onSent?.();
      onOpenChange(false);
    } catch (error) {
      toast.error(error?.message || "The email draft could not be opened.");
    } finally {
      setSending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Mail className="h-4 w-4 text-primary" /> Compose email
          </DialogTitle>
          <DialogDescription>
            {recipientName ? `To ${recipientName}. ` : ""}This opens a draft in your email app; it does not send automatically.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="email-to">Recipient email address</Label>
            <Input id="email-to" type="email" value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="email-subject">Subject</Label>
            <Input id="email-subject" value={subject} onChange={(e) => setSubject(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="email-body">Message</Label>
              <button
                type="button"
                onClick={() => setPreview((v) => !v)}
                className="text-[12px] font-medium text-primary hover:underline"
              >
                {preview ? "Edit message" : "Preview"}
              </button>
            </div>
            {preview ? (
              <div className="max-h-64 overflow-y-auto whitespace-pre-wrap rounded-md border border-border bg-muted/40 p-3 text-[13px] text-foreground">
                {body || "Nothing to preview yet."}
              </div>
            ) : (
              <Textarea id="email-body" rows={9} value={body} onChange={(e) => setBody(e.target.value)} />
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSend} disabled={sending}>
            {sending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
            Open email draft
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}