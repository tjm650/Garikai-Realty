import {createFileRoute} from "@tanstack/react-router";import {AdminPage} from "@/components/AdminPage";
export const Route=createFileRoute("/marketing/campaigns")({component:Page});
function Page(){return <AdminPage eyebrow="MARKETING" title="Active Campaigns" description="Manage campaign records, schedules, status and recorded activities."/>}
