import {createFileRoute} from "@tanstack/react-router";import {AdminPage} from "@/components/AdminPage";
export const Route=createFileRoute("/administration/activity")({component:Page});
function Page(){return <AdminPage eyebrow="ADMINISTRATION" title="Admin Activity / Audit Records" description="Review administrative actions recorded in the audit log."/>}
